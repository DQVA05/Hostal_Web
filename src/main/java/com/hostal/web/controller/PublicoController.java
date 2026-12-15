package com.hostal.web.controller;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hostal.web.dto.Contacto;
import com.hostal.web.dto.Disponibilidad;
import com.hostal.web.dto.Solicitud;
import com.hostal.web.dto.SolicitudCreada;
import com.hostal.web.service.DisponibilidadService;
import com.hostal.web.service.MensajeService;
import com.hostal.web.service.ReservaService;

import jakarta.validation.Valid;

/** API de la web pública. Los envíos tienen un límite por hora (ver WebConfig). */
@RestController
@RequestMapping("/api")
public class PublicoController {

    private final DisponibilidadService disponibilidad;
    private final ReservaService reservas;
    private final MensajeService mensajes;

    public PublicoController(DisponibilidadService disponibilidad, ReservaService reservas, MensajeService mensajes) {
        this.disponibilidad = disponibilidad;
        this.reservas = reservas;
        this.mensajes = mensajes;
    }

    @GetMapping("/disponibilidad")
    public Disponibilidad disponibilidad() {
        return disponibilidad.publica();
    }

    /** 201 creada · 409 las fechas ya no están libres · 422 datos no válidos. */
    @PostMapping("/reservas")
    @ResponseStatus(HttpStatus.CREATED)
    public SolicitudCreada solicitar(@Valid @RequestBody Solicitud solicitud) {
        return reservas.solicitar(solicitud);
    }

    @PostMapping("/contacto")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void contacto(@Valid @RequestBody Contacto contacto) {
        mensajes.recibir(contacto);
    }

    /** No hace nada: la respuesta trae la cookie XSRF-TOKEN que falta si la página salió de la caché. */
    @GetMapping("/csrf")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void csrf() { }
}
