package com.hostal.web;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.ResultActions;

class SeguridadTest extends IntegracionTest {

    private ResultActions entrar(String usuario, String clave) throws Exception {
        return mvc.perform(post("/admin/entrar").with(desdeMiIp()).with(csrf()).param("usuario", usuario).param("clave", clave));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/admin/inicio.html", "/admin/reservas.html", "/admin/reservas.js"})
    void sinEntrarElPanelLlevaAlAcceso(String ruta) throws Exception {
        mvc.perform(get(ruta)).andExpect(status().isFound()).andExpect(redirectedUrl("/admin/acceso.html"));
    }

    @Test
    void sinEntrarLaApiDelPanelResponde401() throws Exception {
        publico(GET, "/api/admin/datos", "").andExpect(status().isUnauthorized());
        publico(POST, "/api/admin/movimientos", "{}").andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/admin/acceso.html", "/admin/acceso.js", "/admin/comun.js", "/admin/admin.css", "/actuator/health"})
    void loNecesarioParaEntrarEsPublico(String ruta) throws Exception {
        mvc.perform(get(ruta)).andExpect(status().isOk());
    }

    @Test
    void entrarConLaClaveAbreElPanelYSalirLoCierra() throws Exception {
        var sesion = (MockHttpSession) entrar("dueno", "clave-de-prueba").andExpect(status().isNoContent())
                .andReturn().getRequest().getSession(false);
        mvc.perform(get("/admin/inicio.html").session(sesion)).andExpect(status().isOk());
        mvc.perform(get("/admin").session(sesion)).andExpect(redirectedUrl("/admin/inicio.html"));
        mvc.perform(get("/api/admin/datos").session(sesion)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", containsString("no-store")));
        mvc.perform(post("/admin/salir").with(csrf()).session(sesion)).andExpect(status().isNoContent());
        org.assertj.core.api.Assertions.assertThat(sesion.isInvalid()).isTrue();
    }

    @Test
    void laClaveSeGuardaCifrada() {
        String hash = bd.sql("select clave_hash from admins where usuario = 'dueno'").query(String.class).single();
        org.assertj.core.api.Assertions.assertThat(hash).startsWith("$2").doesNotContain("clave-de-prueba");
    }

    @Test
    void trasOchoFallosHayQueEsperar() throws Exception {
        for (int i = 0; i < 8; i++) {
            entrar("dueno", "mala").andExpect(status().isUnauthorized());
        }
        entrar("dueno", "clave-de-prueba").andExpect(status().isTooManyRequests());
        reloj.ahora = AHORA.plusSeconds(15 * 60 + 1);
        entrar("dueno", "clave-de-prueba").andExpect(status().isNoContent());
    }

    @Test
    void sinFichaCsrfNoSeCambiaNada() throws Exception {
        mvc.perform(post("/api/admin/movimientos").with(user("dueno")).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/contacto").contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().isForbidden());
        mvc.perform(get("/api/csrf")).andExpect(status().isNoContent());
    }

    @Test
    void losDatosInternosDelServidorNoSeVen() throws Exception {
        mvc.perform(get("/actuator/env").with(user("dueno"))).andExpect(status().isForbidden());
        mvc.perform(get("/")).andExpect(header().string("Content-Security-Policy", containsString("default-src 'self'")))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"));
    }
}
