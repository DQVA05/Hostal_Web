package com.hostal.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PanelDineroYClientesTest extends IntegracionTest {

    private static final String GASTO = """
            {"fecha":"2026-12-14","tipo":"gasto","categoria":"electricidad-agua","monto":12500.50,"moneda":"CUP","tasa":420,
             "nota":"Factura","reservaId":null,"clave":"00000000-0000-0000-0000-000000000001"}""";

    @Test
    void anotarCambiarYBorrarUnMovimiento() throws Exception {
        panel(POST, "/api/admin/movimientos", GASTO).andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value("M0001"))
                .andExpect(jsonPath("$.tipo").value("gasto"))
                .andExpect(jsonPath("$.monto").value(12500.5));
        panel(POST, "/api/admin/movimientos", GASTO).andExpect(status().isCreated());       // reintento: no se duplica
        assertThat(this.<List<?>>delPanel("$.movimientos")).hasSize(1);

        panel(PUT, "/api/admin/movimientos/M0001", GASTO.replace("Factura", "Factura de diciembre")).andExpect(status().isOk());
        assertThat(this.<String>delPanel("$.movimientos[0].nota")).isEqualTo("Factura de diciembre");

        panel(DELETE, "/api/admin/movimientos/M0001", "").andExpect(status().isNoContent());
        panel(DELETE, "/api/admin/movimientos/M0001", "").andExpect(status().isNotFound());
    }

    @Test
    void unExtraSeUneASuReserva() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-21", false);
        String extra = GASTO.replace("gasto", "ingreso").replace("electricidad-agua", "transporte").replace("null", "\"" + codigo + "\"");
        panel(POST, "/api/admin/movimientos", extra).andExpect(status().isCreated()).andExpect(jsonPath("$.reservaId").value(codigo));
        panel(POST, "/api/admin/movimientos", extra.replace(codigo, "CT-0999").replace("0001\"}", "0002\"}")).andExpect(status().isNotFound());
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', textBlock = """
            fecha futura                     | 2026-12-14        | 2026-12-16
            importe cero                     | 12500.50          | 0
            un cero de más                   | 12500.50          | 60000000
            tasa imposible                   | "tasa":420        | "tasa":0.5
            categoría de otro tipo           | electricidad-agua | gastronomia
            el alquiler sale de las reservas | "gasto","categoria":"electricidad-agua" | "ingreso","categoria":"alquiler"
            """)
    void rechazaMovimientosNoValidos(String caso, String bueno, String malo) throws Exception {
        assertThat(GASTO).contains(bueno);
        panel(POST, "/api/admin/movimientos", GASTO.replace(bueno, malo)).andExpect(status().isUnprocessableContent());
    }

    @Test
    void notasEIncidenciasDeUnCliente() throws Exception {
        reservaManual("2026-12-20", "2026-12-21", false);
        panel(PUT, "/api/admin/clientes/C01/notas", "{\"texto\":\"Prefiere pagar en euros\"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.notas").value("Prefiere pagar en euros"));
        panel(POST, "/api/admin/clientes/C01/incidencias", "{\"texto\":\"Se rompió una copa\"}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.incidencias[0].fecha").value("2026-12-15"));
        panel(POST, "/api/admin/clientes/C01/incidencias", "{\"texto\":\" \"}").andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/clientes/C77/notas", "{\"texto\":\"x\"}").andExpect(status().isNotFound());
    }

    private static final String MENSAJE = """
            {"nombre":"","correo":"idea@example.com","mensaje":"Pongan una hamaca en el patio","ofertas":false,"web":""}""";

    @Test
    void losMensajesDeLaPortadaLleganAlPanel() throws Exception {
        publico(POST, "/api/contacto", MENSAJE).andExpect(status().isNoContent());
        assertThat(this.<String>delPanel("$.mensajes[0].texto")).isEqualTo("Pongan una hamaca en el patio");
        assertThat(this.<Boolean>delPanel("$.mensajes[0].leido")).isFalse();

        int id = delPanel("$.mensajes[0].id");
        panel(PUT, "/api/admin/mensajes/" + id + "/leido", "").andExpect(status().isNoContent());
        assertThat(this.<Boolean>delPanel("$.mensajes[0].leido")).isTrue();
    }

    @Test
    void unRobotCreeQueEnvioElMensajePeroNoSeGuarda() throws Exception {
        publico(POST, "/api/contacto", MENSAJE.replace("\"web\":\"\"", "\"web\":\"http://spam\"")).andExpect(status().isNoContent());
        assertThat(this.<List<?>>delPanel("$.mensajes")).isEmpty();
    }

    @Test
    void elMensajeNecesitaCorreoYTexto() throws Exception {
        publico(POST, "/api/contacto", MENSAJE.replace("idea@example.com", "idea")).andExpect(status().isUnprocessableContent());
        publico(POST, "/api/contacto", MENSAJE.replace("Pongan una hamaca en el patio", "Hola")).andExpect(status().isUnprocessableContent());
    }
}
