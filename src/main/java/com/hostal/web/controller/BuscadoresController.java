package com.hostal.web.controller;

import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.hostal.web.config.Sitio;

/** robots.txt y sitemap.xml con la dirección real de la web. */
@RestController
public class BuscadoresController {

    private final Sitio sitio;

    public BuscadoresController(Sitio sitio) {
        this.sitio = sitio;
    }

    /** El panel no se nombra a propósito: lo protege la contraseña y sus páginas llevan «noindex». */
    @GetMapping(path = "/robots.txt", produces = MediaType.TEXT_PLAIN_VALUE)
    public String robots() {
        return "User-agent: *\nAllow: /\n\nSitemap: " + sitio.url() + "/sitemap.xml\n";
    }

    @GetMapping(path = "/sitemap.xml", produces = MediaType.APPLICATION_XML_VALUE)
    public String sitemap() {
        return Stream.of("/", "/en", "/fr", "/reserva", "/en/reserva", "/fr/reserva", "/sobre-nosotros", "/en/sobre-nosotros", "/fr/sobre-nosotros")
                .map(ruta -> "  <url><loc>" + sitio.url() + ruta + "</loc></url>\n")
                .collect(Collectors.joining("", "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                        + "<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n", "</urlset>\n"));
    }
}
