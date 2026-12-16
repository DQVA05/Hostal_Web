package com.hostal.web.catalog;

import java.time.LocalDate;

import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * Controlador de la página pública de inicio del hostal.
 *
 * <p>Los valores de clima y ocupación son de ejemplo; más adelante se
 * obtendrán de una API de clima y de la base de datos de reservas.</p>
 */
@Controller
public class HomeController {

    static final int CAPACIDAD_MAXIMA = 6;

    @GetMapping({"/", "/public/index"})
    public String home(Model model) {
        model.addAttribute("nombre", "invitado");
        model.addAttribute("capacidadMaxima", CAPACIDAD_MAXIMA);
        model.addAttribute("capacidadActual", 3);
        model.addAttribute("fecha", LocalDate.now());
        model.addAttribute("clima", "Soleado");
        model.addAttribute("temperatura", 25);
        return "public/index"; // templates/public/index.html
    }
}
