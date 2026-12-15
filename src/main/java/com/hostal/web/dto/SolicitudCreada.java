package com.hostal.web.dto;

import java.math.BigDecimal;

/** total y anticipo: solo alojamiento o pasadía, en USD. Un importe null está por confirmar. */
public record SolicitudCreada(String codigo, BigDecimal total, BigDecimal anticipo, BigDecimal transportePrecio) { }
