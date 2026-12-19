package com.hostal.web.model;

import java.time.Instant;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Mensaje del formulario «¿Tiene una idea o sugerencia?» de la portada. */
@Entity
@Table(name = "mensajes")
public class Mensaje {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nombre;
    private String correo;
    private String texto;
    private boolean ofertas;
    private Instant creado;
    private boolean leido;

    protected Mensaje() { }

    public Mensaje(String nombre, String correo, String texto, boolean ofertas, Instant creado) {
        this.nombre = nombre;
        this.correo = correo;
        this.texto = texto;
        this.ofertas = ofertas;
        this.creado = creado;
    }

    public void marcarLeido() { this.leido = true; }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public String getCorreo() { return correo; }
    public String getTexto() { return texto; }
    public boolean isOfertas() { return ofertas; }
    public Instant getCreado() { return creado; }
    public boolean isLeido() { return leido; }
}
