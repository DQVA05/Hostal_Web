package com.hostal.web.exception;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;

/** Respuestas de error de la API: siempre {"mensaje": "…"} en palabras, nunca detalles internos. */
@RestControllerAdvice(annotations = RestController.class)
public class ErroresApi {

    private static final Logger log = LoggerFactory.getLogger(ErroresApi.class);

    public record Problema(String mensaje) { }

    @ExceptionHandler
    ResponseEntity<Problema> regla(ReglaException e) {
        return responder(e.getEstado(), e.getMessage());
    }

    @ExceptionHandler
    ResponseEntity<Problema> noValido(MethodArgumentNotValidException e) {
        FieldError campo = e.getFieldError();
        return responder(HttpStatus.UNPROCESSABLE_CONTENT, campo == null ? "Revise los datos."
                : "Revise los datos (" + campo.getField() + "): " + campo.getDefaultMessage() + ".");
    }

    @ExceptionHandler
    ResponseEntity<Problema> noValido(HandlerMethodValidationException e) {
        return responder(HttpStatus.UNPROCESSABLE_CONTENT, "Revise los datos.");
    }

    @ExceptionHandler
    ResponseEntity<Problema> ilegible(HttpMessageNotReadableException e) {
        return responder(HttpStatus.BAD_REQUEST, "No se entendieron los datos enviados.");
    }

    /** Una restricción de la base de datos paró el cambio: no debería llegar aquí, pero nunca se guarda mal. */
    @ExceptionHandler
    ResponseEntity<Problema> integridad(DataIntegrityViolationException e) {
        log.warn("La base de datos rechazó un cambio", e);
        return responder(HttpStatus.CONFLICT, "Los datos cambiaron mientras se guardaba. Recargue la página e inténtelo de nuevo.");
    }

    private static ResponseEntity<Problema> responder(HttpStatus estado, String mensaje) {
        return ResponseEntity.status(estado).body(new Problema(mensaje));
    }
}
