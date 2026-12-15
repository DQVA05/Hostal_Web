package com.hostal.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

class PanelCalendarioTest extends IntegracionTest {

    private static final String DIA_27 = "[{\"fecha\":\"2026-12-27\",\"motivo\":\"uso-propio\",\"nota\":\"Familia\"}]";

    @Test
    void desactivarYActivarUnDia() throws Exception {
        panel(POST, "/api/admin/dias/desactivar", DIA_27).andExpect(status().isNoContent());
        assertThat(this.<String>delPanel("$.bloqueos[0].fecha")).isEqualTo("2026-12-27");
        assertThat(this.<String>delPanel("$.bloqueos[0].motivo")).isEqualTo("uso-propio");
        assertThat(this.<String>delPanel("$.bloqueos[0].nota")).isEqualTo("Familia");

        panel(POST, "/api/admin/dias/desactivar", DIA_27).andExpect(status().isConflict());   // ya lo estaba
        panel(POST, "/api/admin/dias/activar", "[\"2026-12-27\"]").andExpect(status().isNoContent());
        panel(POST, "/api/admin/dias/activar", "[\"2026-12-27\"]").andExpect(status().isConflict());
        assertThat(this.<List<?>>delPanel("$.bloqueos")).isEmpty();
    }

    @Test
    void niLosDiasPasadosNiLosReservadosSeTocanYNoSeGuardaNadaAMedias() throws Exception {
        reservaManual("2026-12-28", "2026-12-29", false);
        panel(POST, "/api/admin/dias/desactivar", """
                [{"fecha":"2026-12-27","motivo":"otro","nota":"x"},{"fecha":"2026-12-28","motivo":"otro","nota":"x"}]""")
                .andExpect(status().isConflict());
        panel(POST, "/api/admin/dias/desactivar", """
                [{"fecha":"2026-12-14","motivo":"otro","nota":"x"}]""").andExpect(status().isConflict());
        panel(PUT, "/api/admin/dias/habitaciones", "{\"2026-12-28\":1}").andExpect(status().isConflict());
        panel(PUT, "/api/admin/dias/pasadia", "{\"dias\":[\"2026-12-28\"],\"acepta\":true}").andExpect(status().isConflict());
        assertThat(this.<List<?>>delPanel("$.bloqueos")).isEmpty();
    }

    @Test
    void elMotivoEsObligatorioYConocido() throws Exception {
        panel(POST, "/api/admin/dias/desactivar", DIA_27.replace("uso-propio", "porque-si")).andExpect(status().isUnprocessableContent());
        panel(POST, "/api/admin/dias/desactivar", DIA_27.replace("uso-propio", "otro").replace("Familia", " ")).andExpect(status().isUnprocessableContent());
    }

    @Test
    void lasHabitacionesPorDiaVuelvenATodasConTres() throws Exception {
        panel(PUT, "/api/admin/dias/habitaciones", "{\"2026-12-27\":1,\"2026-12-28\":2}").andExpect(status().isNoContent());
        assertThat(this.<Map<String, Integer>>delPanel("$.habitaciones")).containsOnly(Map.entry("2026-12-27", 1), Map.entry("2026-12-28", 2));
        panel(PUT, "/api/admin/dias/habitaciones", "{\"2026-12-27\":3}").andExpect(status().isNoContent());
        assertThat(this.<Map<String, Integer>>delPanel("$.habitaciones")).containsOnlyKeys("2026-12-28");
        panel(PUT, "/api/admin/dias/habitaciones", "{\"2026-12-27\":4}").andExpect(status().isUnprocessableContent());
    }

    @Test
    void unServicioApagadoVuelveSoloAlPasarSuFechaYSeAvisaUnaVez() throws Exception {
        panel(PUT, "/api/admin/servicios/pasadia", "{\"activo\":false,\"desde\":null,\"hasta\":\"2026-12-18\"}")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pasadia.activo").value(false))
                .andExpect(jsonPath("$.pasadia.desde").value("2026-12-15"));
        publico(GET, "/api/disponibilidad", "").andExpect(jsonPath("$.servicios.pasadia.hasta").value("2026-12-18"));

        reloj.irA(LocalDate.of(2026, 12, 20));
        publico(GET, "/api/disponibilidad", "").andExpect(jsonPath("$.servicios.pasadia.activo").value(true));
        assertThat(this.<String>delPanel("$.ofrece.pasadia.reactivado")).isEqualTo("2026-12-19");
        panel(POST, "/api/admin/servicios/avisos-vistos", "").andExpect(status().isNoContent());
        assertThat(this.<Object>delPanel("$.ofrece.pasadia.reactivado")).isNull();
    }

    @Test
    void noSeApagaUnServicioHastaUnaFechaPasadaNiUnoQueNoExiste() throws Exception {
        panel(PUT, "/api/admin/servicios/pasadia", "{\"activo\":false,\"hasta\":\"2026-12-14\"}").andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/servicios/masajes", "{\"activo\":false}").andExpect(status().isNotFound());
    }

    private static final String PRECIOS = """
            {"precioPorBloque":{"1":70,"2":110.5,"3":null},
             "pasadia":{"precio":60,"horario":"de 9:00 a 18:00","maxPersonas":10},
             "transporte":{"precioAeropuerto":25,"preciosPorProvincia":{"La Habana":15,"Matanzas":null}},
             "porcentajeDeposito":30,"whatsapp":"+53 5000 0009"}""";

    @Test
    void losPreciosQueFijaElDuenoLleganALaWeb() throws Exception {
        panel(PUT, "/api/admin/precios", PRECIOS).andExpect(status().isNoContent());

        publico(GET, "/api/disponibilidad", "")
                .andExpect(jsonPath("$.config.precioPorBloque.1").value(70))
                .andExpect(jsonPath("$.config.precioPorBloque.2").value(110.5))
                .andExpect(jsonPath("$.config.precioPorBloque.3").isEmpty())
                .andExpect(jsonPath("$.config.pasadia.horario").value("de 9:00 a 18:00"))
                .andExpect(jsonPath("$.config.transporte.preciosPorProvincia['La Habana']").value(15))
                .andExpect(jsonPath("$.config.transporte.provincias.length()").value(16))
                .andExpect(jsonPath("$.config.transporte.provincias[0]").value("Pinar del Río"))
                .andExpect(jsonPath("$.config.porcentajeDeposito").value(30))
                .andExpect(jsonPath("$.config.whatsapp").value("5350000009"));
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2))
                .andExpect(jsonPath("$.total").value(221)).andExpect(jsonPath("$.anticipo").value(66.3));
    }

    @Test
    void rechazaPreciosSinSentido() throws Exception {
        panel(PUT, "/api/admin/precios", PRECIOS.replace("110.5", "-1")).andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/precios", PRECIOS.replace("\"porcentajeDeposito\":30", "\"porcentajeDeposito\":101")).andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/precios", PRECIOS.replace("+53 5000 0009", "hola")).andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.mensaje", containsString("WhatsApp")));
        publico(GET, "/api/disponibilidad", "").andExpect(jsonPath("$.config.precioPorBloque.2").value(100));
    }

    @Test
    void losPreciosVaciosQuedanSinFijar() throws Exception {
        panel(PUT, "/api/admin/precios", PRECIOS).andExpect(status().isNoContent());
        panel(PUT, "/api/admin/precios", """
                {"precioPorBloque":{"1":null,"2":100,"3":150},"pasadia":{"precio":null,"horario":" ","maxPersonas":null},
                 "transporte":{"precioAeropuerto":null,"preciosPorProvincia":{}},"porcentajeDeposito":50,"whatsapp":""}""")
                .andExpect(status().isNoContent());
        publico(GET, "/api/disponibilidad", "")
                .andExpect(jsonPath("$.config.whatsapp").isEmpty())
                .andExpect(jsonPath("$.config.pasadia.horario").isEmpty())
                .andExpect(jsonPath("$.config.transporte.preciosPorProvincia['La Habana']").isEmpty())
                .andExpect(jsonPath("$.cerrados").isEmpty());
    }
}
