package com.hostal.web.exception;

import org.springframework.http.HttpStatus;

/** Una petición que no cumple las reglas del negocio. El mensaje se muestra tal cual a la persona. */
public class ReglaException extends RuntimeException {

    private final HttpStatus estado;

    public ReglaException(HttpStatus estado, String mensaje) {
        super(mensaje);
        this.estado = estado;
    }

    /** Los datos no son válidos. */
    public static ReglaException datos(String mensaje) {
        return new ReglaException(HttpStatus.UNPROCESSABLE_CONTENT, mensaje);
    }

    /** Los datos son válidos, pero algo cambió: fechas ya ocupadas, día ya desactivado… */
    public static ReglaException conflicto(String mensaje) {
        return new ReglaException(HttpStatus.CONFLICT, mensaje);
    }

    public static ReglaException noEncontrado(String mensaje) {
        return new ReglaException(HttpStatus.NOT_FOUND, mensaje);
    }

    public HttpStatus getEstado() {
        return estado;
    }
}
