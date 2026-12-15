package com.hostal.web.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Mensaje de la portada. «web» es el campo trampa: solo lo rellenan los robots. */
public record Contacto(
        @Size(max = 80) String nombre,
        @NotNull @Size(max = 254) @Pattern(regexp = Formatos.CORREO, message = "debe tener la forma usuario@dominio.com") String correo,
        @NotNull @Pattern(regexp = "(?s)\\s*\\S.{8,998}\\S\\s*", message = "escriba entre 10 y 1000 caracteres") @Size(max = 1000) String mensaje,
        boolean ofertas,
        String web) { }
