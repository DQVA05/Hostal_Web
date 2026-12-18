package com.hostal.web.config;

import java.time.Duration;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.ViewControllerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.i18n.AbstractLocaleResolver;
import org.springframework.web.util.WebUtils;

import com.hostal.web.exception.ReglaException;
import com.hostal.web.service.LimitadorIntentos;
import com.hostal.web.service.VisitaService;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final Logger log = LoggerFactory.getLogger(WebConfig.class);

    private final LimitadorIntentos limitador;
    private final VisitaService visitas;

    public WebConfig(LimitadorIntentos limitador, VisitaService visitas) {
        this.limitador = limitador;
        this.visitas = visitas;
    }

    /** El idioma lo decide la ruta: /en y /fr (y lo que cuelga de ellas) en inglés y en francés; lo demás, en español. */
    @Bean
    LocaleResolver localeResolver() {
        return new AbstractLocaleResolver() {
            @Override
            public Locale resolveLocale(HttpServletRequest peticion) {
                // Página de error: manda la dirección que falló; sin prefijo de idioma, el del navegador.
                if (peticion.getAttribute(RequestDispatcher.ERROR_REQUEST_URI) instanceof String fallida) {
                    String ruta = fallida.substring(Math.min(peticion.getContextPath().length(), fallida.length()));
                    if (ruta.equals("/en") || ruta.equals("/fr") || ruta.startsWith("/en/") || ruta.startsWith("/fr/")) {
                        return idiomaDeLaRuta(ruta);
                    }
                    return idiomaDelNavegador(peticion);
                }
                String ruta = peticion.getRequestURI().substring(peticion.getContextPath().length());
                return idiomaDeLaRuta(ruta);
            }

            @Override
            public void setLocale(HttpServletRequest peticion, HttpServletResponse respuesta, Locale idioma) {
                throw new UnsupportedOperationException("El idioma lo decide la ruta");
            }
        };
    }

    static Locale idiomaDeLaRuta(String ruta) {
        for (Locale idioma : new Locale[] {Locale.ENGLISH, Locale.FRENCH}) {
            String prefijo = "/" + idioma.getLanguage();
            if (ruta.equals(prefijo) || ruta.startsWith(prefijo + "/")) {
                return idioma;
            }
        }
        return Locale.of("es");
    }

    /** El primer idioma de Accept-Language que tiene la web (es, en o fr); sin cabecera, español. */
    static Locale idiomaDelNavegador(HttpServletRequest peticion) {
        if (peticion.getHeader(HttpHeaders.ACCEPT_LANGUAGE) == null) {
            return Locale.of("es");
        }
        for (Locale idioma : Collections.list(peticion.getLocales())) {
            if (List.of("es", "en", "fr").contains(idioma.getLanguage())) {
                return Locale.of(idioma.getLanguage());
            }
        }
        return Locale.of("es");
    }

    @Override
    public void addViewControllers(ViewControllerRegistry registro) {
        registro.addRedirectViewController("/admin", "/admin/inicio.html");
        registro.addRedirectViewController("/admin/", "/admin/inicio.html");
    }

    @Override
    public void addInterceptors(InterceptorRegistry registro) {
        registro.addInterceptor(new FrenoEnvios()).addPathPatterns("/api/reservas", "/api/contacto");
        registro.addInterceptor(new ContadorVisitas()).addPathPatterns("/", "/en", "/fr", "/reserva", "/en/reserva", "/fr/reserva",
                "/sobre-nosotros", "/en/sobre-nosotros", "/fr/sobre-nosotros");
    }

    /** Diez envíos por hora y sitio: nadie puede llenar el calendario o el buzón con un programa. */
    private final class FrenoEnvios implements HandlerInterceptor {
        @Override
        public boolean preHandle(HttpServletRequest peticion, HttpServletResponse respuesta, Object destino) {
            String clave = peticion.getRequestURI() + ":" + peticion.getRemoteAddr();
            if (limitador.agotado(clave, 10, Duration.ofHours(1))) {
                throw new ReglaException(HttpStatus.TOO_MANY_REQUESTS,
                        "Recibimos demasiados envíos seguidos desde su conexión. Espere una hora o llámenos por teléfono.");
            }
            limitador.anotar(clave);
            return true;
        }
    }

    private final class ContadorVisitas implements HandlerInterceptor {

        private static final String COOKIE = "visita";
        private static final Pattern ROBOT = Pattern.compile("bot|crawl|spider|slurp|preview|curl|wget|python|java/", Pattern.CASE_INSENSITIVE);

        @Override
        public boolean preHandle(HttpServletRequest peticion, HttpServletResponse respuesta, Object destino) {
            String navegador = peticion.getHeader(HttpHeaders.USER_AGENT);
            // Ni robots ni el propio dueño (con la sesión del panel abierta) son visitas.
            if (navegador == null || ROBOT.matcher(navegador).find() || peticion.getUserPrincipal() != null) {
                return true;
            }
            UUID visitante = leer(WebUtils.getCookie(peticion, COOKIE));
            if (visitante == null) {
                visitante = UUID.randomUUID();
                respuesta.addHeader(HttpHeaders.SET_COOKIE, ResponseCookie.from(COOKIE, visitante.toString())
                        .path("/").maxAge(Duration.ofDays(365)).httpOnly(true).sameSite("Lax").secure(peticion.isSecure()).build().toString());
            }
            try {
                visitas.anotar(visitante);
            } catch (DataAccessException e) {
                log.warn("No se pudo contar una visita", e);   // la página se sirve igual
            }
            return true;
        }

        private static UUID leer(Cookie cookie) {
            try {
                return cookie == null ? null : UUID.fromString(cookie.getValue());
            } catch (IllegalArgumentException e) {
                return null;
            }
        }
    }
}
