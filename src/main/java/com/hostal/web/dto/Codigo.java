package com.hostal.web.dto;

import com.hostal.web.exception.ReglaException;

/** Códigos que ve el dueño: cortos, para dictarlos por teléfono. CT-0007 es la reserva 7. */
public enum Codigo {
    RESERVA("CT-", 4), CLIENTE("C", 2), MOVIMIENTO("M", 4), PAGO("P", 1);

    private final String prefijo;
    private final int cifras;

    Codigo(String prefijo, int cifras) {
        this.prefijo = prefijo;
        this.cifras = cifras;
    }

    public String de(Long id) {
        return id == null ? null : prefijo + String.format("%0" + cifras + "d", id);
    }

    public long id(String codigo) {
        if (codigo == null || !codigo.matches(prefijo + "\\d{1,15}")) {
            throw ReglaException.noEncontrado("No se encontró «" + codigo + "».");
        }
        return Long.parseLong(codigo.substring(prefijo.length()));
    }
}
