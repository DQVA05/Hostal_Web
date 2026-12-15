package com.hostal.web.model;

import java.math.BigDecimal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "provincias")
public class Provincia {

    @Id
    private String nombre;
    private int orden;
    private BigDecimal precio;   // USD por trayecto; null = sin fijar

    public void setPrecio(BigDecimal precio) { this.precio = precio; }
    public String getNombre() { return nombre; }
    public BigDecimal getPrecio() { return precio; }
}
