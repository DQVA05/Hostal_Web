package com.hostal.web.model;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

@Entity
@Table(name = "clientes")
public class Cliente {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String nombre;
    private String correo;
    private String telefono;
    private boolean ofertas;
    private String notas = "";
    private LocalDate alta;

    @ElementCollection
    @CollectionTable(name = "cliente_incidencias", joinColumns = @JoinColumn(name = "cliente_id"))
    @OrderBy("fecha")
    private List<Incidencia> incidencias = new ArrayList<>();

    protected Cliente() { }

    public Cliente(String nombre, String correo, String telefono, boolean ofertas, LocalDate alta) {
        this.nombre = nombre;
        this.correo = correo;
        this.telefono = telefono;
        this.ofertas = ofertas;
        this.alta = alta;
    }

    public void aceptarOfertas() { this.ofertas = true; }
    public void setNotas(String notas) { this.notas = notas; }
    public void anotarIncidencia(Incidencia incidencia) { incidencias.add(incidencia); }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public String getCorreo() { return correo; }
    public String getTelefono() { return telefono; }
    public boolean isOfertas() { return ofertas; }
    public String getNotas() { return notas; }
    public LocalDate getAlta() { return alta; }
    public List<Incidencia> getIncidencias() { return incidencias; }
}
