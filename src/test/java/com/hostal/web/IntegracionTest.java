package com.hostal.web;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import com.jayway.jsonpath.JsonPath;

/** Base de las pruebas: aplicación completa contra PostgreSQL (esquema «pruebas») y reloj fijo. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("pruebas")
@Import(IntegracionTest.Configuracion.class)
abstract class IntegracionTest {

    /** Martes 15 de diciembre de 2026, 12:00 en La Habana. */
    static final Instant AHORA = enLaHabana("2026-12-15T12:00");

    @Autowired MockMvc mvc;
    @Autowired JdbcClient bd;
    @Autowired RelojPruebas reloj;

    /** Cada prueba llega desde una IP distinta: los límites de una no afectan a otra. */
    private static final AtomicInteger SIGUIENTE_IP = new AtomicInteger();
    final String ip = "10.0." + SIGUIENTE_IP.incrementAndGet() / 256 + "." + SIGUIENTE_IP.get() % 256;

    @BeforeEach
    void empezarDeCero() {
        String esquema = bd.sql("select current_schema()").query(String.class).single();
        if (!"pruebas".equals(esquema)) {
            throw new IllegalStateException("Las pruebas borran tablas: solo pueden usar el esquema «pruebas», no «" + esquema + "»");
        }
        bd.sql("truncate clientes, cliente_incidencias, reservas, reserva_tramos, pagos, movimientos, dias, mensajes, visitas restart identity cascade").update();
        bd.sql("update servicios set activo = true, desde = null, hasta = null, actualizado = null, reactivado = null").update();
        bd.sql("""
                update ajustes set precio_1 = null, precio_2 = 100, precio_3 = 150, porcentaje_deposito = 50, pasadia_precio = null,
                pasadia_horario = null, pasadia_max_personas = null, transporte_aeropuerto = null, whatsapp = null""").update();
        bd.sql("update provincias set precio = null").update();
        reloj.ahora = AHORA;
    }

    /* ---------- Peticiones ---------- */

    RequestPostProcessor desdeMiIp() {
        return peticion -> {
            peticion.setRemoteAddr(ip);
            return peticion;
        };
    }

    ResultActions publico(HttpMethod metodo, String ruta, String json) throws Exception {
        return mvc.perform(request(metodo, ruta).with(desdeMiIp()).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(json));
    }

    ResultActions panel(HttpMethod metodo, String ruta, String json) throws Exception {
        return mvc.perform(request(metodo, ruta).with(desdeMiIp()).with(csrf()).with(user("dueno"))
                .contentType(MediaType.APPLICATION_JSON).content(json));
    }

    /** Lee un dato de la foto completa que recibe el panel. */
    <T> T delPanel(String rutaJson) throws Exception {
        return JsonPath.read(panel(HttpMethod.GET, "/api/admin/datos", "").andReturn().getResponse().getContentAsString(
                java.nio.charset.StandardCharsets.UTF_8), rutaJson);
    }

    /* ---------- Datos ---------- */

    static Instant enLaHabana(String momento) {
        return LocalDateTime.parse(momento).atZone(ZoneId.of("America/Havana")).toInstant();
    }

    static String solicitud(String entrada, String salida, int habitaciones) {
        return """
                {"tipo":"estancia","entrada":"%s","salida":"%s","personas":4,"habitaciones":%d,"transporte":null,
                 "cliente":{"nombre":"Ñandú Pérez-Gómez","correo":"nandu@example.com","telefono":"+53 5000 0001","ofertas":true},
                 "aceptaRegulaciones":true,"clave":"%s"}""".formatted(entrada, salida, habitaciones, java.util.UUID.randomUUID());
    }

    static String manual(String entrada, String salida, boolean pagado) {
        return """
                {"tipo":"estancia","clienteNuevo":{"nombre":"Ana Díaz","telefono":"5000 0002","correo":"","ofertas":false},
                 "entrada":"%s","salida":"%s","habitaciones":2,"personas":3,"moneda":"USD","tasa":1,"deposito":100,
                 "pagado":%s,"origen":"telefono","nota":"","clave":"%s"}""".formatted(entrada, salida, pagado, java.util.UUID.randomUUID());
    }

    /** Crea una reserva desde el panel y devuelve su código. */
    String reservaManual(String entrada, String salida, boolean pagado) throws Exception {
        return JsonPath.read(panel(HttpMethod.POST, "/api/admin/reservas", manual(entrada, salida, pagado))
                .andReturn().getResponse().getContentAsString(), "$.reserva.id");
    }

    static class RelojPruebas extends Clock {
        Instant ahora = AHORA;

        @Override public ZoneId getZone() { return ZoneId.of("America/Havana"); }
        @Override public Clock withZone(ZoneId zona) { return Clock.fixed(ahora, zona); }
        @Override public Instant instant() { return ahora; }

        void irA(LocalDate dia) { ahora = dia.atTime(12, 0).atZone(getZone()).toInstant(); }
    }

    @TestConfiguration
    static class Configuracion {
        @Bean @Primary RelojPruebas relojPruebas() { return new RelojPruebas(); }
    }
}
