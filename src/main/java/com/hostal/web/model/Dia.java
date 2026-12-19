package com.hostal.web.model;

import java.time.LocalDate;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Un día que el dueño cambió en el calendario. Sin fila: abierto, con todas las habitaciones y sin pasadía. */
@Entity
@Table(name = "dias")
public class Dia {

    @Id
    private LocalDate fecha;
    private String motivo;          // no nulo = desactivado
    private String nota = "";
    private Integer habitaciones;   // null = todas
    private boolean pasadia;

    protected Dia() { }

    public Dia(LocalDate fecha) {
        this.fecha = fecha;
    }

    public void desactivar(String motivo, String nota) {
        this.motivo = motivo;
        this.nota = nota;
    }

    public void activar() {
        this.motivo = null;
        this.nota = "";
    }

    public void setHabitaciones(Integer habitaciones) { this.habitaciones = habitaciones; }
    public void setPasadia(boolean pasadia) { this.pasadia = pasadia; }

    public boolean isDesactivado() { return motivo != null; }
    public LocalDate getFecha() { return fecha; }
    public String getMotivo() { return motivo; }
    public String getNota() { return nota; }
    public Integer getHabitaciones() { return habitaciones; }
    public boolean isPasadia() { return pasadia; }
}
