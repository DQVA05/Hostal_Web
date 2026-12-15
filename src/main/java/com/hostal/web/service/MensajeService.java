package com.hostal.web.service;

import java.time.Clock;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Contacto;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Mensaje;
import com.hostal.web.repository.MensajeRepository;

@Service
@Transactional
public class MensajeService {

    private final MensajeRepository mensajes;
    private final Clock reloj;

    public MensajeService(MensajeRepository mensajes, Clock reloj) {
        this.mensajes = mensajes;
        this.reloj = reloj;
    }

    public void recibir(Contacto c) {
        if (c.web() != null && !c.web().isBlank()) {
            return;   // campo trampa relleno: es un robot. Se le responde como si hubiera llegado.
        }
        mensajes.save(new Mensaje(c.nombre() == null ? "" : c.nombre().strip(), c.correo(), c.mensaje().strip(), c.ofertas(), reloj.instant()));
    }

    public void marcarLeido(Long id) {
        mensajes.findById(id).orElseThrow(() -> ReglaException.noEncontrado("No se encontró ese mensaje.")).marcarLeido();
    }
}
