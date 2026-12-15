package com.hostal.web.dto;

/** Expresiones que se repiten al validar. Las mismas reglas que js/reserva.js y js/contacto.js. */
final class Formatos {

    static final String NOMBRE = "^[\\p{L}\\p{M}]+(?:[ '’.-]+[\\p{L}\\p{M}]+)*\\.?$";
    static final String CORREO = "^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]{1,64}@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$";
    /** De 8 a 15 cifras, con + inicial opcional y espacios o guiones sueltos. */
    static final String TELEFONO = "^\\+?[0-9](?:[ -]?[0-9]){7,14}$";
    static final String WEB = "^https?://\\S+$";

    private Formatos() { }
}
