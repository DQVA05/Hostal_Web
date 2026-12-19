package com.hostal.web.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.hostal.web.model.Lugar;
import com.hostal.web.model.TipoReserva;
import com.hostal.web.model.Tramo;
import com.hostal.web.model.Trayecto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Lo que envía el cliente desde la página de reserva. No trae precios: los pone siempre el servidor. */
public record Solicitud(
        @NotNull TipoReserva tipo,
        @NotNull LocalDate entrada,
        LocalDate salida,
        @NotNull @Min(1) Integer personas,
        Integer habitaciones,
        @Valid Transporte transporte,
        @NotNull @Valid DatosCliente cliente,
        @AssertTrue(message = "para reservar hay que aceptar las regulaciones de la casa") boolean aceptaRegulaciones,
        UUID clave) {

    public record DatosCliente(
            @NotNull @Size(min = 2, max = 80) @Pattern(regexp = Formatos.NOMBRE, message = "use solo letras, espacios, guiones o apóstrofos") String nombre,
            @NotNull @Size(max = 254) @Pattern(regexp = Formatos.CORREO, message = "debe tener la forma usuario@dominio.com") String correo,
            @NotNull @Pattern(regexp = Formatos.TELEFONO, message = "debe tener entre 8 y 15 cifras") String telefono,
            boolean ofertas) { }

    public record Transporte(
            @NotNull Trayecto trayecto,
            @NotNull @Min(1) @Max(7) Integer pasajeros,
            @NotNull @Size(min = 1, max = 2) List<@NotNull @Valid DatosTramo> tramos) { }

    public record DatosTramo(
            @NotNull Trayecto tramo,
            @NotNull Lugar lugar,
            @Size(max = 12) String vuelo,
            @Size(max = 40) String provincia,
            @Size(max = 60) String municipio,
            @Size(max = 120) String direccion,
            @Size(max = 80) String entreCalles,
            @Size(max = 120) String referencia,
            @Size(max = 300) @Pattern(regexp = Formatos.WEB, message = "el enlace del mapa debe empezar por http:// o https://") String mapa,
            @NotNull LocalDate fecha,
            @NotNull LocalTime hora) {

        /** Solo guarda lo que corresponde al lugar elegido. */
        public Tramo aTramo() {
            boolean exacta = lugar == Lugar.DIRECCION;
            boolean conProvincia = lugar != Lugar.AEROPUERTO;
            return new Tramo(tramo, lugar, lugar == Lugar.AEROPUERTO ? vuelo : null, conProvincia ? provincia : null,
                    conProvincia ? municipio : null, exacta ? direccion : null, exacta ? entreCalles : null,
                    exacta ? referencia : null, exacta ? mapa : null, fecha, hora);
        }
    }
}
