package com.hostal.web.model;

import java.time.LocalDate;

import jakarta.persistence.Embeddable;

@Embeddable
public record Incidencia(LocalDate fecha, String texto) { }
