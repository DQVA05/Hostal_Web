package com.hostal.web.model;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Servicio que el dueño puede dejar de ofrecer: «pasadia» o «transporte». */
@Entity
@Table(name = "servicios")
public class Servicio {

    @Id
    private String nombre;
    private boolean activo;
    private LocalDate desde;
    private LocalDate hasta;        // último día sin el servicio, incluido
    private LocalDate actualizado;
    private LocalDate reactivado;

    public void ofrecer(LocalDate hoy) {
        poner(true, null, null, hoy, null);
    }

    public void dejarDeOfrecer(LocalDate desde, LocalDate hasta, LocalDate hoy) {
        poner(false, desde, hasta, hoy, null);
    }

    /** Si ya pasó el «hasta», vuelve solo desde el día siguiente. */
    public void revisar(LocalDate hoy) {
        if (!activo && hasta != null && hasta.isBefore(hoy)) {
            LocalDate vuelta = hasta.plusDays(1);
            poner(true, null, null, vuelta, vuelta);
        }
    }

    public void avisoVisto() { this.reactivado = null; }

    /** ¿Se ofrece para una estancia [entrada, salida], ambos días incluidos? */
    public boolean disponible(LocalDate entrada, LocalDate salida) {
        return activo || (hasta != null && entrada.isAfter(hasta)) || (desde != null && salida.isBefore(desde));
    }

    private void poner(boolean activo, LocalDate desde, LocalDate hasta, LocalDate actualizado, LocalDate reactivado) {
        this.activo = activo;
        this.desde = desde;
        this.hasta = hasta;
        this.actualizado = actualizado;
        this.reactivado = reactivado;
    }

    public String getNombre() { return nombre; }
    public boolean isActivo() { return activo; }
    public LocalDate getDesde() { return desde; }
    public LocalDate getHasta() { return hasta; }
    public LocalDate getActualizado() { return actualizado; }
    public LocalDate getReactivado() { return reactivado; }
}
