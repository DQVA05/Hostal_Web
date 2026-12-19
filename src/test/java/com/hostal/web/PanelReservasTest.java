package com.hostal.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.http.HttpMethod.DELETE;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PanelReservasTest extends IntegracionTest {

    private void estado(String codigo, String nuevo, int esperado) throws Exception {
        panel(PUT, "/api/admin/reservas/" + codigo + "/estado", "{\"estado\":\"" + nuevo + "\"}").andExpect(status().is(esperado));
    }

    private static String pago(String monto, String moneda, String tasa) {
        return """
                {"fecha":"2026-12-15","monto":%s,"moneda":"%s","tasa":%s,"concepto":"deposito","clave":"%s"}"""
                .formatted(monto, moneda, tasa, java.util.UUID.randomUUID());
    }

    @Test
    void laReservaManualPagadaQuedaConfirmadaConSuDeposito() throws Exception {
        panel(POST, "/api/admin/reservas", manual("2026-12-20", "2026-12-22", true))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reserva.id").value("CT-0001"))
                .andExpect(jsonPath("$.reserva.estado").value("confirmada"))
                .andExpect(jsonPath("$.reserva.precioPorBloque").value(100))
                .andExpect(jsonPath("$.reserva.pagos[0].monto").value(100))
                .andExpect(jsonPath("$.reserva.pagos[0].moneda").value("USD"))
                .andExpect(jsonPath("$.reserva.pagos[0].concepto").value("deposito"))
                .andExpect(jsonPath("$.cliente.id").value("C01"));
    }

    @Test
    void elDepositoEnPesosSeGuardaEnPesos() throws Exception {
        panel(POST, "/api/admin/reservas", manual("2026-12-20", "2026-12-22", true)
                .replace("\"moneda\":\"USD\",\"tasa\":1", "\"moneda\":\"CUP\",\"tasa\":420"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reserva.pagos[0].monto").value(42000));
        assertThat(((Number) delPanel("$.tasasVigentes.CUP")).intValue()).isEqualTo(420);   // se propone la última usada
    }

    @Test
    void unClienteExistenteYUnaPasadiaConPrecioAcordado() throws Exception {
        reservaManual("2026-12-20", "2026-12-21", false);
        panel(POST, "/api/admin/reservas", """
                {"tipo":"pasadia","clienteId":"C01","entrada":"2026-12-23","salida":null,"habitaciones":null,"personas":6,
                 "precioPasadia":60,"moneda":"USD","tasa":1,"deposito":30,"pagado":false,"origen":"whatsapp","nota":"Cumpleaños"}""")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.reserva.salida").value("2026-12-24"))
                .andExpect(jsonPath("$.reserva.precioPorBloque").value(60));
        assertThat(this.<List<?>>delPanel("$.clientes")).hasSize(1);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', textBlock = """
            depósito mayor que el total | "deposito":100 | "deposito":201       | 422
            entrada en el pasado        | 2026-12-20     | 2026-12-14           | 422
            tasa sin sentido            | "moneda":"USD","tasa":1 | "moneda":"EUR","tasa":9 | 422
            sin teléfono                | 5000 0002      | 12                   | 422
            cliente que no existe       | "clienteNuevo" | "clienteId":"C99","x" | 404
            """)
    void rechazaUnAltaManualNoValida(String caso, String bueno, String malo, int esperado) throws Exception {
        panel(POST, "/api/admin/reservas", manual("2026-12-20", "2026-12-22", false).replace(bueno, malo))
                .andExpect(status().is(esperado));
    }

    @Test
    void elAltaManualTampocoSeSolapa() throws Exception {
        reservaManual("2026-12-20", "2026-12-22", false);
        panel(POST, "/api/admin/reservas", manual("2026-12-21", "2026-12-23", false))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.mensaje", containsString("CT-0001")));
    }

    @Test
    void cancelarLiberaLasFechasYNoSePuedeDeshacerSiYaEstanOcupadas() throws Exception {
        String primera = reservaManual("2026-12-20", "2026-12-22", false);
        estado(primera, "cancelada", 200);
        estado(primera, "pendiente", 200);      // deshacer
        estado(primera, "cancelada", 200);
        reservaManual("2026-12-21", "2026-12-23", false);
        estado(primera, "pendiente", 409);
    }

    @Test
    void completarSoloCuandoElGrupoYaLlego() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-22", true);
        estado(codigo, "completada", 422);
        reloj.irA(LocalDate.of(2026, 12, 20));
        estado(codigo, "completada", 200);
        estado(codigo, "cancelada", 422);       // una completada no se cancela
        estado(codigo, "confirmada", 200);      // deshacer
        estado("CT-9999", "confirmada", 404);
        estado("loquesea", "confirmada", 404);
    }

    @Test
    void losPagosNoSuperanLoQueFaltaPorCobrar() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-22", false);   // 200 USD
        String ruta = "/api/admin/reservas/" + codigo + "/pagos";
        panel(POST, ruta, pago("100", "EUR", "1.10")).andExpect(status().isCreated());          // 110 USD
        panel(POST, ruta, pago("90.02", "USD", "1")).andExpect(status().isUnprocessableContent());
        panel(POST, ruta, pago("-5", "USD", "1")).andExpect(status().isUnprocessableContent());
        panel(POST, ruta, pago("90", "USD", "1")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.pagos.length()").value(2));
        panel(DELETE, ruta + "/P2", "").andExpect(status().isOk())
                .andExpect(jsonPath("$.pagos.length()").value(1));
    }

    @Test
    void reintentarUnPagoNoLoCobraDosVeces() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-22", false);
        String pago = pago("50", "USD", "1");
        panel(POST, "/api/admin/reservas/" + codigo + "/pagos", pago).andExpect(status().isCreated());
        panel(POST, "/api/admin/reservas/" + codigo + "/pagos", pago).andExpect(status().isCreated())
                .andExpect(jsonPath("$.pagos.length()").value(1));
    }

    @Test
    void unaPasadiaSinPrecioNoSeConfirmaHastaAcordarlo() throws Exception {
        panel(PUT, "/api/admin/dias/pasadia", "{\"dias\":[\"2026-12-20\"],\"acepta\":true}");
        publico(POST, "/api/reservas", solicitud("2026-12-20", "x", 2).replace("\"estancia\"", "\"pasadia\"")
                .replace("\"x\"", "null").replace("\"habitaciones\":2", "\"habitaciones\":null")).andExpect(status().isCreated());

        estado("CT-0001", "confirmada", 422);
        panel(PUT, "/api/admin/reservas/CT-0001/acuerdo", "{\"precio\":60,\"deposito\":61}").andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/reservas/CT-0001/acuerdo", "{\"precio\":60,\"deposito\":20}").andExpect(status().isOk())
                .andExpect(jsonPath("$.precioPorBloque").value(60))
                .andExpect(jsonPath("$.deposito").value(20));
        estado("CT-0001", "confirmada", 200);
    }

    @Test
    void elPrecioAcordadoNoBajaDeLoYaCobrado() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-22", true);   // 100 cobrados de 200
        panel(PUT, "/api/admin/reservas/" + codigo + "/acuerdo", "{\"precio\":40,\"deposito\":10}").andExpect(status().isUnprocessableContent());
        panel(PUT, "/api/admin/reservas/" + codigo + "/acuerdo", "{\"precio\":80,\"deposito\":80}").andExpect(status().isOk());
    }

    @Test
    void cambiarLosPreciosNoTocaLasReservasHechas() throws Exception {
        reservaManual("2026-12-20", "2026-12-22", false);
        bd.sql("update ajustes set precio_2 = 500, porcentaje_deposito = 10").update();
        assertThat(((Number) delPanel("$.reservas[0].precioPorBloque")).intValue()).isEqualTo(100);
        assertThat(((Number) delPanel("$.reservas[0].deposito")).intValue()).isEqualTo(100);
    }

    @Test
    void deshacerUnAltaSoloRecienHecha() throws Exception {
        String codigo = reservaManual("2026-12-20", "2026-12-22", true);
        panel(DELETE, "/api/admin/reservas/" + codigo, "").andExpect(status().isNoContent());
        assertThat(this.<List<?>>delPanel("$.reservas")).isEmpty();
        assertThat(this.<List<?>>delPanel("$.clientes")).isEmpty();

        String vieja = reservaManual("2026-12-20", "2026-12-22", true);
        reloj.ahora = AHORA.plusSeconds(3600);
        panel(DELETE, "/api/admin/reservas/" + vieja, "").andExpect(status().isConflict());

        reloj.ahora = AHORA;
        publico(POST, "/api/reservas", solicitud("2026-12-25", "2026-12-26", 2));
        String web = this.<List<String>>delPanel("$.reservas[?(@.origen=='web')].id").getFirst();
        panel(DELETE, "/api/admin/reservas/" + web, "").andExpect(status().isConflict());   // las de la web se cancelan
    }
}
