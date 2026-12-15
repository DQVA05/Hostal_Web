package com.hostal.web.model;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/** Un trayecto del transporte: dónde se recoge o se deja al grupo, y cuándo. */
@Embeddable
public record Tramo(
        @Enumerated(EnumType.STRING) Trayecto tramo,
        @Enumerated(EnumType.STRING) Lugar lugar,
        String vuelo,
        String provincia,
        String municipio,
        String direccion,
        String entreCalles,
        String referencia,
        String mapa,
        LocalDate fecha,
        @JsonFormat(pattern = "HH:mm") LocalTime hora) { }
