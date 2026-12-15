package com.hostal.web.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Disponibilidad.EstadoServicio;
import com.hostal.web.dto.Peticiones.CambioServicio;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Servicio;
import com.hostal.web.repository.ServicioRepository;

/** Servicios que el dueño ofrece o deja de ofrecer: pasadía y transporte. */
@Service
@Transactional
public class ServicioService {

    private final ServicioRepository servicios;
    private final Clock reloj;

    public ServicioService(ServicioRepository servicios, Clock reloj) {
        this.servicios = servicios;
        this.reloj = reloj;
    }

    /** Estado de los dos servicios. Al leerlo, el que ya cumplió su «hasta» vuelve a ofrecerse. */
    public Map<String, EstadoServicio> estado() {
        LocalDate hoy = LocalDate.now(reloj);
        Map<String, EstadoServicio> estado = new TreeMap<>();
        servicios.findAll().forEach(s -> {
            s.revisar(hoy);
            estado.put(s.getNombre(), EstadoServicio.de(s));
        });
        return estado;
    }

    public boolean disponible(String nombre, LocalDate entrada, LocalDate salida) {
        return buscar(nombre).disponible(entrada, salida);
    }

    public Map<String, EstadoServicio> cambiar(String nombre, CambioServicio cambio) {
        LocalDate hoy = LocalDate.now(reloj);
        Servicio s = buscar(nombre);
        if (cambio.activo()) {
            s.ofrecer(hoy);
        } else {
            if (cambio.hasta() != null && cambio.hasta().isBefore(hoy)) {
                throw ReglaException.datos("Elija hoy o un día posterior.");
            }
            // «desde» solo llega al deshacer un cambio; lo normal es que empiece hoy.
            LocalDate desde = cambio.desde() == null || cambio.desde().isAfter(hoy) ? hoy : cambio.desde();
            s.dejarDeOfrecer(desde, cambio.hasta(), hoy);
        }
        return estado();
    }

    public void avisosVistos() {
        servicios.findAll().forEach(Servicio::avisoVisto);
    }

    private Servicio buscar(String nombre) {
        return servicios.findById(nombre).orElseThrow(() -> ReglaException.noEncontrado("No existe ese servicio."));
    }
}
