package com.hostal.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.http.HttpMethod.PUT;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Locale;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import org.springframework.http.MediaType;

import jakarta.servlet.RequestDispatcher;
import jakarta.servlet.http.Cookie;

class PaginasPublicasTest extends IntegracionTest {

    @ParameterizedTest
    @ValueSource(strings = {"/", "/en", "/fr", "/reserva", "/sobre-nosotros", "/en/reserva", "/fr/reserva", "/en/sobre-nosotros", "/fr/sobre-nosotros"})
    void cadaPaginaTieneSuDireccionCanonicaYNingunPendienteDeDominio(String ruta) throws Exception {
        mvc.perform(get(ruta)).andExpect(status().isOk())
                .andExpect(content().string(allOf(
                        containsString("<link rel=\"canonical\" href=\"https://casita.test" + ruta + "\">"),
                        not(containsString("PENDIENTE: dominio")),
                        not(containsString("PENDIENTE: número de WhatsApp")))));
    }

    @Test
    void laPortadaMuestraLosPreciosQueFijoElDueno() throws Exception {
        bd.sql("update ajustes set precio_2 = 120, precio_3 = 180, porcentaje_deposito = 40").update();
        mvc.perform(get("/")).andExpect(content().string(allOf(
                containsString("120 USD"), containsString("180 USD"), containsString("Anticipo del 40 %"),
                containsString("\"priceRange\": \"120–180 USD por 24 horas\""),
                not(containsString("100 USD")), not(containsString("1 habitación")))));
        // La regulación 10 cita el mismo anticipo, no el 50 % del papel.
        mvc.perform(get("/reserva")).andExpect(content().string(containsString("deposita antes de la fecha el 40 % del precio")));
    }

    @Test
    void elWhatsappSoloApareceCuandoElDuenoLoPone() throws Exception {
        mvc.perform(get("/sobre-nosotros")).andExpect(content().string(not(containsString("wa.me"))));
        bd.sql("update ajustes set whatsapp = '5350000009'").update();
        mvc.perform(get("/sobre-nosotros")).andExpect(content().string(containsString("https://wa.me/5350000009")));
        mvc.perform(get("/reserva")).andExpect(content().string(containsString("https://wa.me/5350000009")));
    }

    @Test
    void laReservaLlevaLaDisponibilidadYNoPermiteEscaparDelScript() throws Exception {
        bd.sql("update ajustes set pasadia_horario = '</script><script>alert(1)'").update();
        mvc.perform(get("/reserva")).andExpect(content().string(allOf(
                containsString("window.DISPONIBILIDAD = {"), not(containsString("</script><script>alert(1)")))));
    }

    @Test
    void lasPortadasEnInglesYFrancesTienenSuIdiomaYSeEnlazanEntreSi() throws Exception {
        mvc.perform(get("/en")).andExpect(status().isOk()).andExpect(content().string(allOf(
                containsString("<html lang=\"en\">"), containsString("Casa particular with pool in Havana"),
                containsString("hreflang=\"fr\" href=\"https://casita.test/fr\""),
                containsString("hreflang=\"x-default\" href=\"https://casita.test/\""),
                containsString("formulario-contacto"), not(containsString("??")))));
        mvc.perform(get("/fr")).andExpect(status().isOk()).andExpect(content().string(allOf(
                containsString("<html lang=\"fr\">"), containsString("Casa particular avec piscine"), containsString("formulario-contacto"))));
        sinEspanol(mvc.perform(get("/en")).andReturn().getResponse().getContentAsString());
        sinEspanol(mvc.perform(get("/fr")).andReturn().getResponse().getContentAsString());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/en", "/en/reserva", "/en/sobre-nosotros", "/fr", "/fr/reserva", "/fr/sobre-nosotros"})
    void ningunEnlaceDeUnaPaginaEnOtroIdiomaVuelveAlEspanol(String ruta) throws Exception {
        String html = mvc.perform(get(ruta)).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String prefijo = ruta.substring(0, 3);
        assertThat(html).contains("<html lang=\"" + prefijo.substring(1) + "\"")
                .contains("href=\"" + prefijo + "/reserva\"").contains("href=\"" + prefijo + "/sobre-nosotros\"")
                // Solo el selector (hreflang="es") puede llevar a una ruta española.
                .doesNotContainPattern("href=\"/(reserva|sobre-nosotros)?(#[^\"]*)?\"(?! hreflang=\"es\")");
    }

    @Test
    void elSelectorLlevaALaMismaPaginaEnCadaIdioma() throws Exception {
        mvc.perform(get("/en/reserva")).andExpect(content().string(allOf(
                containsString("href=\"/reserva\" hreflang=\"es\""), containsString("href=\"/fr/reserva\" hreflang=\"fr\""),
                containsString("hreflang=\"fr\" href=\"https://casita.test/fr/reserva\""),
                containsString("hreflang=\"x-default\" href=\"https://casita.test/reserva\""))));
    }

    /** Ninguna palabra corriente del español fuera de scripts (sus datos vienen de la base) y comentarios.
        Sin «Nombre»: también es francés («Nombre de nuits»). */
    static void sinEspanol(String html) {
        assertThat(html.replaceAll("(?s)<script.*?</script>|<!--.*?-->", ""))
                .doesNotContain("??", "Reservar", "Elija", "Escriba", "Sobre nosotros", "Volver", "Enviar",
                        "Correo", "Habitaciones", "Confirmar", "Cancelar", "Regulaciones", "Llámenos", "Página", "La Habana");
    }

    /** En francés, los dos puntos llevan espacio delante («Téléphone : …»). Solo el texto visible. */
    @ParameterizedTest
    @ValueSource(strings = {"/fr", "/fr/reserva", "/fr/sobre-nosotros"})
    void elFrancesLlevaEspacioAntesDeLosDosPuntos(String ruta) throws Exception {
        String texto = mvc.perform(get(ruta)).andReturn().getResponse().getContentAsString()
                .replaceAll("(?s)<script.*?</script>|<style.*?</style>|<!--.*?-->|<head>.*?</head>", "")
                .replaceAll("<[^>]+>", "");
        assertThat(texto).doesNotContainPattern("\\p{L}: ");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/en/reserva", "/fr/reserva"})
    void laReservaEnInglesYFrancesNoTieneTextosEnEspanol(String ruta) throws Exception {
        String html = mvc.perform(get(ruta)).andReturn().getResponse().getContentAsString();
        sinEspanol(html);
        assertThat(html).contains(ruta.startsWith("/en") ? "the Spanish text prevails" : "le texte espagnol prévaut");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/en/sobre-nosotros", "/fr/sobre-nosotros"})
    void sobreNosotrosEnInglesYFrances(String ruta) throws Exception {
        sinEspanol(mvc.perform(get(ruta)).andReturn().getResponse().getContentAsString());
    }

    private String error404(String direccion, String idiomas) throws Exception {
        var peticion = get("/error").requestAttr(RequestDispatcher.ERROR_STATUS_CODE, 404)
                .requestAttr(RequestDispatcher.ERROR_REQUEST_URI, direccion).accept(MediaType.TEXT_HTML);
        if (idiomas != null) { peticion.header("Accept-Language", idiomas); }
        return mvc.perform(peticion).andReturn().getResponse().getContentAsString();
    }

    @Test
    void lasPaginasDeErrorSalenEnElIdiomaDelCliente() throws Exception {
        assertThat(error404("/en/nada", "fr")).contains("<html lang=\"en\"", "Page not found", "href=\"/en\"");
        assertThat(error404("/nada", "fr-CA,fr;q=0.9")).contains("<html lang=\"fr\"", "Page introuvable");
        Locale previo = Locale.getDefault();
        Locale.setDefault(Locale.ENGLISH);
        try {
            assertThat(error404("/nada", null)).contains("<html lang=\"es\"", "Página no encontrada");
        } finally {
            Locale.setDefault(previo);
        }
    }

    @Test
    void laPortadaEspanolaNoCambiaDeIdiomaAunqueElServidorEsteEnIngles() throws Exception {
        Locale previo = Locale.getDefault();
        Locale.setDefault(Locale.ENGLISH);
        try {
            mvc.perform(get("/")).andExpect(content().string(allOf(
                    containsString("<html lang=\"es\">"), containsString("Hostal con piscina en La Habana"),
                    containsString("formulario-contacto"), not(containsString("??")))));
        } finally {
            Locale.setDefault(previo);
        }
    }

    @Test
    void elPieInvitaAPedirUnaWebComoEsta() throws Exception {
        mvc.perform(get("/reserva")).andExpect(content().string(containsString("¿Quiere una web como esta?")));
        mvc.perform(get("/en")).andExpect(content().string(containsString("Want a website like this?")));
    }

    @Test
    void robotsYSitemapUsanLaDireccionReal() throws Exception {
        mvc.perform(get("/robots.txt")).andExpect(status().isOk())
                .andExpect(content().string(containsString("Sitemap: https://casita.test/sitemap.xml")));
        mvc.perform(get("/sitemap.xml")).andExpect(status().isOk())
                .andExpect(content().string(allOf(containsString("<loc>https://casita.test/reserva</loc>"),
                        containsString("<loc>https://casita.test/en</loc>"), containsString("<loc>https://casita.test/fr</loc>"),
                        containsString("<loc>https://casita.test/en/reserva</loc>"), containsString("<loc>https://casita.test/fr/sobre-nosotros</loc>"),
                        not(containsString("admin")))));
    }

    @Test
    void losDatosDeEjemploYaNoSePublican() throws Exception {
        mvc.perform(get("/js/disponibilidad-ejemplo.js")).andExpect(status().isNotFound());
        mvc.perform(get("/admin/datos-ejemplo.js").with(user("dueno"))).andExpect(status().isNotFound());
    }

    private Cookie visitar(String ruta, Cookie cookie) throws Exception {
        var peticion = get(ruta).header("User-Agent", "Mozilla/5.0 (Android)");
        if (cookie != null) { peticion.cookie(cookie); }
        Cookie nueva = mvc.perform(peticion).andReturn().getResponse().getCookie("visita");
        return nueva != null ? nueva : cookie;
    }

    @Test
    void laMismaPersonaCuentaUnaVezAunqueEntreVarias() throws Exception {
        Cookie ana = visitar("/", null);
        visitar("/reserva", ana);                       // misma sesión
        reloj.ahora = AHORA.plusSeconds(31 * 60);
        visitar("/", ana);                              // sesión nueva: más de 30 min
        visitar("/", null);                             // otra persona
        mvc.perform(get("/").header("User-Agent", "Googlebot/2.1"));
        mvc.perform(get("/").with(user("dueno")).header("User-Agent", "Mozilla/5.0"));   // el dueño no cuenta

        assertThat(this.<Map<String, Integer>>delPanel("$.visitas.mensual['2026-12']"))
                .containsEntry("unicos", 2).containsEntry("sesiones", 3).containsEntry("paginas", 4);
        assertThat(this.<Integer>delPanel("$.visitas.anual['2026'].unicos")).isEqualTo(2);
    }

    @Test
    void unaCookieManipuladaNoRompeLaPagina() throws Exception {
        mvc.perform(get("/").header("User-Agent", "Mozilla/5.0").cookie(new Cookie("visita", "x' or 1=1"))).andExpect(status().isOk());
    }

    @Test
    void laWebSabeAntesDePintarQueServicioNoSeOfrece() throws Exception {
        panel(PUT, "/api/admin/servicios/transporte", "{\"activo\":false,\"hasta\":null}");
        mvc.perform(get("/")).andExpect(content().string(containsString("\"transporte\":{\"activo\":false")));
    }
}
