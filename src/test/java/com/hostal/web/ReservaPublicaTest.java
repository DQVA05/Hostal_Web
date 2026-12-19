package com.hostal.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.HttpMethod.GET;
import static org.springframework.http.HttpMethod.POST;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ReservaPublicaTest extends IntegracionTest {

    @Test
    void unaSolicitudValidaQuedaPendienteConElPrecioCalculadoPorElServidor() throws Exception {
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-23", 3))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("CT-0001"))
                .andExpect(jsonPath("$.total").value(450))
                .andExpect(jsonPath("$.anticipo").value(225));

        assertThat(this.<String>delPanel("$.reservas[0].estado")).isEqualTo("pendiente");
        assertThat(this.<String>delPanel("$.reservas[0].origen")).isEqualTo("web");
        assertThat(this.<String>delPanel("$.reservas[0].creada")).isEqualTo("2026-12-15T12:00");
        assertThat(this.<String>delPanel("$.clientes[0].nombre")).isEqualTo("Ñandú Pérez-Gómez");
        assertThat(this.<Boolean>delPanel("$.clientes[0].ofertas")).isTrue();
    }

    @Test
    void lasFechasReservadasDejanDeEstarDisponiblesSinRevelarDeQuienSon() throws Exception {
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-23", 2));

        publico(GET, "/api/disponibilidad", "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.agenda", hasSize(1)))
                .andExpect(jsonPath("$.agenda[0].entrada").value("2026-12-20"))
                .andExpect(jsonPath("$.agenda[0].salida").value("2026-12-23"))
                .andExpect(jsonPath("$.config.precioPorBloque.2").value(100))
                .andExpect(jsonPath("$.config.precioPorBloque.1").isEmpty())
                .andExpect(content().string(not(containsString("andú"))))
                .andExpect(content().string(not(containsString("CT-"))));
    }

    @Test
    void dosReservasNoPuedenCompartirNoches() throws Exception {
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-23", 2)).andExpect(status().isCreated());
        publico(POST, "/api/reservas", solicitud("2026-12-22", "2026-12-24", 2)).andExpect(status().isConflict());
    }

    @Test
    void elDiaDeSalidaSePuedeEntrar() throws Exception {
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-23", 2)).andExpect(status().isCreated());
        publico(POST, "/api/reservas", solicitud("2026-12-23", "2026-12-24", 2)).andExpect(status().isCreated());
    }

    @Test
    void reintentarElMismoEnvioNoDuplicaLaReserva() throws Exception {
        String envio = solicitud("2026-12-20", "2026-12-21", 2);
        publico(POST, "/api/reservas", envio).andExpect(status().isCreated());
        publico(POST, "/api/reservas", envio).andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigo").value("CT-0001"));

        assertThat(this.<List<?>>delPanel("$.reservas")).hasSize(1);
        assertThat(this.<List<?>>delPanel("$.clientes")).hasSize(1);
    }

    @Test
    void diezClientesALaVezPorLasMismasFechasSoloUnoReserva() throws Exception {
        int clientes = 10;
        var salidaALaVez = new CyclicBarrier(clientes);
        try (var hilos = Executors.newFixedThreadPool(clientes)) {
            List<Callable<Integer>> envios = IntStream.range(0, clientes).<Callable<Integer>>mapToObj(i -> () -> {
                salidaALaVez.await();
                return publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2)).andReturn().getResponse().getStatus();
            }).toList();
            List<Integer> respuestas = hilos.invokeAll(envios).stream().map(f -> {
                try { return f.get(); } catch (Exception e) { throw new IllegalStateException(e); }
            }).toList();
            assertThat(respuestas).filteredOn(s -> s == 201).hasSize(1);
            assertThat(respuestas).filteredOn(s -> s == 409).hasSize(clientes - 1);
        }
        assertThat(this.<List<?>>delPanel("$.reservas")).hasSize(1);
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', textBlock = """
            entrada hoy                   | "2026-12-20" | "2026-12-15"
            salida antes de la entrada    | "2026-12-22" | "2026-12-19"
            sin salida                    | "2026-12-22" | null
            estancia exagerada            | "2026-12-22" | "2027-06-22"
            cero personas                 | "personas":4 | "personas":0
            siete personas                | "personas":4 | "personas":7
            habitación sin precio fijado  | "habitaciones":2 | "habitaciones":1
            cuatro habitaciones           | "habitaciones":2 | "habitaciones":4
            sin aceptar las regulaciones  | "aceptaRegulaciones":true | "aceptaRegulaciones":false
            nombre con HTML               | Ñandú Pérez-Gómez | <b>hola</b>
            correo mal escrito            | nandu@example.com | nandu@example
            teléfono corto                | +53 5000 0001 | 1234
            sin cliente                   | "cliente":{ | "otro":{
            """)
    void rechazaDatosNoValidos(String caso, String bueno, String malo) throws Exception {
        String envio = solicitud("2026-12-20", "2026-12-22", 2);
        assertThat(envio).as("el caso tiene que cambiar algo").contains(bueno);

        publico(POST, "/api/reservas", envio.replace(bueno, malo))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.mensaje").isNotEmpty());
        assertThat(this.<List<?>>delPanel("$.reservas")).isEmpty();
    }

    @Test
    void unJsonRotoNoEsUnErrorDelServidor() throws Exception {
        publico(POST, "/api/reservas", "{").andExpect(status().isBadRequest());
        publico(POST, "/api/reservas", solicitud("2026-02-30", "2026-12-22", 2)).andExpect(status().isBadRequest());
    }

    @Test
    void hoySeCuentaEnHoraDeLaHabana() throws Exception {
        // En La Habana son las 22:00 del 15; en UTC ya es 16. Mañana sigue siendo el 16.
        reloj.ahora = enLaHabana("2026-12-15T22:00");
        publico(POST, "/api/reservas", solicitud("2026-12-16", "2026-12-17", 2)).andExpect(status().isCreated());
    }

    @Test
    void noSeReservanDiasDesactivadosNiMasHabitacionesDeLasDisponibles() throws Exception {
        panel(POST, "/api/admin/dias/desactivar", """
                [{"fecha":"2026-12-21","motivo":"mantenimiento","nota":""}]""").andExpect(status().isNoContent());
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2)).andExpect(status().isConflict());

        panel(PUT, "/api/admin/dias/habitaciones", """
                {"2026-12-26":2}""").andExpect(status().isNoContent());
        publico(POST, "/api/reservas", solicitud("2026-12-25", "2026-12-27", 3)).andExpect(status().isConflict());
        publico(POST, "/api/reservas", solicitud("2026-12-25", "2026-12-27", 2)).andExpect(status().isCreated());
    }

    private static String pasadia(String dia) {
        return solicitud(dia, "2000-01-01", 2).replace("\"estancia\"", "\"pasadia\"")
                .replace("\"2000-01-01\"", "null").replace("\"habitaciones\":2", "\"habitaciones\":null");
    }

    @Test
    void laPasadiaSoloEnLosDiasQueElDuenoAcepta() throws Exception {
        panel(PUT, "/api/admin/dias/pasadia", """
                {"dias":["2026-12-20"],"acepta":true}""").andExpect(status().isNoContent());

        publico(POST, "/api/reservas", pasadia("2026-12-21")).andExpect(status().isConflict());
        publico(POST, "/api/reservas", pasadia("2026-12-20")).andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").isEmpty());   // sin precio fijado: a confirmar, nunca inventado
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-21", 2)).andExpect(status().isConflict());
        publico(POST, "/api/reservas", solicitud("2026-12-21", "2026-12-22", 2)).andExpect(status().isCreated());
    }

    private static final String TRANSPORTE = """
            "transporte":{"trayecto":"ambos","pasajeros":5,"tramos":[
              {"tramo":"ida","lugar":"aeropuerto","vuelo":"CU 471","fecha":"2026-12-20","hora":"14:30"},
              {"tramo":"vuelta","lugar":"direccion","provincia":"Matanzas","municipio":"Varadero","direccion":"Calle 30 n.º 5",
               "entreCalles":"1ra y 3ra","referencia":"Frente al parque","mapa":"https://maps.example.com/x","fecha":"2026-12-22","hora":"09:00"}]}""";

    @Test
    void elDuenoRecibeElTransporteCompletoYSuPrecio() throws Exception {
        bd.sql("update ajustes set transporte_aeropuerto = 25").update();
        bd.sql("update provincias set precio = 80.50 where nombre = 'Matanzas'").update();

        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2).replace("\"transporte\":null", TRANSPORTE))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.transportePrecio").value(105.5))
                .andExpect(jsonPath("$.anticipo").value(100));   // el anticipo es solo del alojamiento

        assertThat(this.<String>delPanel("$.reservas[0].transporte.ida.vuelo")).isEqualTo("CU 471");
        assertThat(this.<String>delPanel("$.reservas[0].transporte.ida.hora")).isEqualTo("14:30");
        assertThat(this.<String>delPanel("$.reservas[0].transporte.vuelta.direccion")).isEqualTo("Calle 30 n.º 5");
        assertThat(this.<String>delPanel("$.reservas[0].transporte.vuelta.entreCalles")).isEqualTo("1ra y 3ra");
        assertThat(this.<String>delPanel("$.reservas[0].transporte.vuelta.mapa")).isEqualTo("https://maps.example.com/x");
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource(delimiter = '|', textBlock = """
            mapa que no es una web   | https://maps | javascript:alert
            provincia inventada      | Matanzas | Atlantis
            fuera de la estancia     | "fecha":"2026-12-22" | "fecha":"2026-12-25"
            ocho pasajeros           | "pasajeros":5 | "pasajeros":8
            falta un tramo           | "trayecto":"ambos" | "trayecto":"ida"
            dirección sin calle      | Calle 30 n.º 5 | ' '
            """)
    void rechazaUnTransporteMalEscrito(String caso, String bueno, String malo) throws Exception {
        assertThat(TRANSPORTE).contains(bueno);
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2)
                .replace("\"transporte\":null", TRANSPORTE.replace(bueno, malo)))
                .andExpect(status().isUnprocessableContent());
    }

    @Test
    void unServicioApagadoNoSePuedePedirEnEsasFechasPeroSiDespues() throws Exception {
        panel(PUT, "/api/admin/servicios/transporte", """
                {"activo":false,"desde":null,"hasta":"2026-12-21"}""").andExpect(status().isOk());

        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-22", 2).replace("\"transporte\":null", TRANSPORTE))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.mensaje", containsString("transporte")));
        publico(POST, "/api/reservas", solicitud("2026-12-25", "2026-12-27", 2).replace("\"transporte\":null",
                TRANSPORTE.replace("2026-12-20", "2026-12-25").replace("2026-12-22", "2026-12-27")))
                .andExpect(status().isCreated());
    }

    @Test
    void elMismoClienteNoCreaOtraFicha() throws Exception {
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-21", 2));
        publico(POST, "/api/reservas", solicitud("2026-12-22", "2026-12-23", 2)
                .replace("nandu@", "NANDU@").replace("+53 5000 0001", "+5350000001").replace("\"ofertas\":true", "\"ofertas\":false"));

        assertThat(this.<List<?>>delPanel("$.clientes")).hasSize(1);
        assertThat(this.<List<String>>delPanel("$.reservas[*].clienteId")).containsExactly("C01", "C01");
    }

    @Test
    void limitaLasSolicitudesSeguidasDesdeElMismoSitio() throws Exception {
        for (int i = 0; i < 10; i++) {
            publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-10", 2)).andExpect(status().isUnprocessableContent());
        }
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-21", 2)).andExpect(status().isTooManyRequests());
        reloj.ahora = AHORA.plusSeconds(3601);
        publico(POST, "/api/reservas", solicitud("2026-12-20", "2026-12-21", 2)).andExpect(status().isCreated());
    }

    @Test
    void laDisponibilidadPublicaReflejaElCalendarioDelDueno() throws Exception {
        panel(POST, "/api/admin/dias/desactivar", """
                [{"fecha":"2026-12-28","motivo":"otro","nota":"Asunto privado"}]""");
        panel(PUT, "/api/admin/dias/habitaciones", "{\"2026-12-29\":1}");
        panel(PUT, "/api/admin/dias/pasadia", "{\"dias\":[\"2026-12-30\"],\"acepta\":true}");

        publico(GET, "/api/disponibilidad", "")
                .andExpect(jsonPath("$.cerrados", contains("2026-12-28")))
                .andExpect(jsonPath("$.habitaciones['2026-12-29']").value(1))
                .andExpect(jsonPath("$.pasadiaDias", contains("2026-12-30")))
                .andExpect(jsonPath("$.servicios.pasadia.activo").value(true))
                .andExpect(content().string(not(containsString("privado"))));
    }
}
