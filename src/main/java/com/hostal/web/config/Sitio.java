package com.hostal.web.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

/** Dirección pública de la web, para canonical, Open Graph, robots.txt y sitemap.xml. */
@Component("sitio")
public class Sitio {

    private final String configurada;

    public Sitio(@Value("${casita.sitio}") String configurada) {
        this.configurada = configurada.strip().replaceAll("/+$", "");
    }

    /** La configurada (SITIO_URL) o, si no hay, la del servidor que atiende la petición. Sin barra final. */
    public String url() {
        return configurada.isEmpty() ? ServletUriComponentsBuilder.fromCurrentContextPath().toUriString() : configurada;
    }
}
