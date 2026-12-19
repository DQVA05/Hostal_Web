package com.hostal.web.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

import com.hostal.web.dto.Disponibilidad;
import com.hostal.web.service.DisponibilidadService;

import tools.jackson.databind.json.JsonMapper;

/** Páginas públicas. Llevan dentro los datos que necesitan: con conexiones lentas, un viaje menos. */
@Controller
public class HomeController {

    public record Tarifa(int habitaciones, String precio) { }

    private final DisponibilidadService disponibilidad;
    private final JsonMapper json;

    public HomeController(DisponibilidadService disponibilidad, JsonMapper json) {
        this.disponibilidad = disponibilidad;
        this.json = json;
    }

    @GetMapping({"/", "/public/index", "/en", "/fr"})
    public String inicio(Model model) {
        Disponibilidad d = comunes(model);
        Map<Integer, BigDecimal> precios = d.config().precioPorBloque();
        model.addAttribute("rangoPrecios", rangoPrecios(precios));
        model.addAttribute("tarifas", precios.entrySet().stream().filter(p -> p.getValue() != null)
                .map(p -> new Tarifa(p.getKey(), texto(p.getValue()).replace('.', ','))).toList());
        return "public/index";
    }

    @GetMapping({"/reserva", "/en/reserva", "/fr/reserva"})
    public String reserva(Model model) {
        model.addAttribute("disponibilidadJson", paraScript(comunes(model)));
        return "reserva";
    }

    @GetMapping({"/sobre-nosotros", "/en/sobre-nosotros", "/fr/sobre-nosotros"})
    public String sobreNosotros(Model model) {
        comunes(model);
        return "sobre-nosotros";
    }

    private Disponibilidad comunes(Model model) {
        Disponibilidad d = disponibilidad.publica();
        model.addAttribute("config", d.config());
        model.addAttribute("serviciosJson", paraScript(d.servicios()));
        return d;
    }

    /** JSON que se puede escribir dentro de una etiqueta script: un «<» podría cerrarla. */
    private String paraScript(Object datos) {
        return json.writeValueAsString(datos).replace("<", "\\u003c");
    }

    /** «100–150 USD por 24 horas» para los datos estructurados; null si no hay ningún precio fijado. */
    private static String rangoPrecios(Map<Integer, BigDecimal> precios) {
        List<String> fijados = precios.values().stream().filter(Objects::nonNull).sorted()
                .map(HomeController::texto).toList();
        if (fijados.isEmpty()) {
            return null;
        }
        String rango = fijados.getFirst().equals(fijados.getLast()) ? fijados.getFirst() : fijados.getFirst() + "–" + fijados.getLast();
        return rango + " USD por 24 horas";
    }

    private static String texto(BigDecimal precio) {
        return precio.stripTrailingZeros().toPlainString();
    }
}
