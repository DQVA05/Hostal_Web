package com.hostal.web.config;

import static org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher.pathPattern;

import java.io.IOException;
import java.time.Duration;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

import com.hostal.web.repository.AdminRepository;
import com.hostal.web.service.LimitadorIntentos;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

/** La web es pública; el panel (/admin y /api/admin) exige entrar con el único usuario administrador. */
@Configuration
public class SeguridadConfig {

    private static final String ACCESO = "/admin/acceso.html";
    private static final String ENTRAR = "/admin/entrar";

    @Bean
    SecurityFilterChain seguridad(HttpSecurity http, LimitadorIntentos limitador) throws Exception {
        return http
                .authorizeHttpRequests(a -> a
                        .requestMatchers(ACCESO, "/admin/acceso.js", "/admin/comun.js", "/admin/admin.css").permitAll()
                        .requestMatchers("/admin", "/admin/**", "/api/admin/**").authenticated()
                        .requestMatchers("/actuator/health").permitAll()
                        .requestMatchers("/actuator/**").denyAll()
                        .anyRequest().permitAll())
                // Las páginas leen la cookie XSRF-TOKEN y la devuelven en la cabecera X-XSRF-TOKEN.
                .csrf(CsrfConfigurer::spa)
                .requestCache(c -> c.disable())
                .formLogin(f -> f
                        .loginPage(ACCESO).loginProcessingUrl(ENTRAR)
                        .usernameParameter("usuario").passwordParameter("clave")
                        .successHandler((peticion, respuesta, quien) -> {
                            limitador.olvidar(claveDe(peticion));
                            respuesta.setStatus(HttpStatus.NO_CONTENT.value());
                        })
                        .failureHandler((peticion, respuesta, error) -> {
                            limitador.anotar(claveDe(peticion));
                            respuesta.setStatus(HttpStatus.UNAUTHORIZED.value());
                        }))
                .logout(l -> l.logoutUrl("/admin/salir")
                        .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
                .addFilterBefore(new FrenoAcceso(limitador), UsernamePasswordAuthenticationFilter.class)
                // Sin sesión: la API responde 401 (el panel vuelve al acceso) y las páginas redirigen.
                .exceptionHandling(e -> e
                        .defaultAuthenticationEntryPointFor(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED), pathPattern("/api/**"))
                        .defaultAuthenticationEntryPointFor(new LoginUrlAuthenticationEntryPoint(ACCESO), pathPattern("/admin/**")))
                .headers(h -> h
                        .frameOptions(f -> f.deny())
                        .referrerPolicy(r -> r.policy(ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                        .contentSecurityPolicy(c -> c.policyDirectives("default-src 'self'; script-src 'self' 'unsafe-inline'; "
                                + "style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; "
                                + "form-action 'self'; frame-ancestors 'none'")))
                .build();
    }

    @Bean
    PasswordEncoder cifrador() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService administrador(AdminRepository admins) {
        return usuario -> admins.findByUsuario(usuario)
                .map(a -> User.withUsername(a.getUsuario()).password(a.getClaveHash()).roles("ADMIN").build())
                .orElseThrow(() -> new UsernameNotFoundException("No existe"));
    }

    private static String claveDe(HttpServletRequest peticion) {
        return "entrar:" + peticion.getRemoteAddr();
    }

    /** Tras 8 contraseñas equivocadas desde el mismo sitio, hay que esperar 15 minutos. */
    private static final class FrenoAcceso extends OncePerRequestFilter {

        private static final int FALLOS = 8;
        private static final Duration ESPERA = Duration.ofMinutes(15);

        private final LimitadorIntentos limitador;
        private final RequestMatcher entrar = pathPattern(HttpMethod.POST, ENTRAR);

        FrenoAcceso(LimitadorIntentos limitador) {
            this.limitador = limitador;
        }

        @Override
        protected void doFilterInternal(HttpServletRequest peticion, HttpServletResponse respuesta, FilterChain cadena)
                throws ServletException, IOException {
            if (entrar.matches(peticion) && limitador.agotado(claveDe(peticion), FALLOS, ESPERA)) {
                respuesta.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                return;
            }
            cadena.doFilter(peticion, respuesta);
        }
    }
}
