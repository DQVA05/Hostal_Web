package com.hostal.web;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.view;
import static org.hamcrest.Matchers.containsString;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.web.servlet.MockMvc;

import com.hostal.web.catalog.HomeController;

/**
 * Prueba de la capa web: no necesita PostgreSQL en ejecución.
 */
@WebMvcTest(HomeController.class)
class HostalWebApplicationTests {

    @Autowired
    private MockMvc mvc;

    @Test
    void laPaginaDeInicioSeMuestra() throws Exception {
        mvc.perform(get("/"))
            .andExpect(status().isOk())
            .andExpect(view().name("public/index"))
            .andExpect(content().string(containsString("Costamar")))
            .andExpect(content().string(containsString("de 6 personas")));
    }
}
