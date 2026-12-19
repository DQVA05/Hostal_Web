package com.hostal.web.model;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "admins")
public class Admin {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String usuario;
    private String claveHash;

    public void ponerAcceso(String usuario, String claveHash) {
        this.usuario = usuario;
        this.claveHash = claveHash;
    }

    public String getUsuario() { return usuario; }
    public String getClaveHash() { return claveHash; }
}
