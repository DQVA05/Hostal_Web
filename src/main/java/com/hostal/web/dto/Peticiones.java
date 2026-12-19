package com.hostal.web.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.hostal.web.model.Concepto;
import com.hostal.web.model.EstadoReserva;
import com.hostal.web.model.Moneda;
import com.hostal.web.model.Origen;
import com.hostal.web.model.TipoMovimiento;
import com.hostal.web.model.TipoReserva;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

/** Lo que envía el panel del dueño. «clave» identifica un envío para no repetirlo si se reintenta. */
public final class Peticiones {

    private Peticiones() { }

    public record ReservaManual(
            @NotNull TipoReserva tipo,
            String clienteId,
            @Valid ClienteNuevo clienteNuevo,
            @NotNull LocalDate entrada,
            LocalDate salida,
            Integer habitaciones,
            @NotNull @Min(1) Integer personas,
            @Positive BigDecimal precioPasadia,
            @NotNull Moneda moneda,
            @NotNull @Positive BigDecimal tasa,
            @NotNull @PositiveOrZero BigDecimal deposito,
            boolean pagado,
            @NotNull Origen origen,
            @Size(max = 500) String nota,
            UUID clave) { }

    public record ClienteNuevo(
            @NotBlank @Size(max = 80) String nombre,
            @NotNull @Pattern(regexp = Formatos.TELEFONO, message = "escriba el teléfono completo, de 8 a 15 cifras") String telefono,
            @Size(max = 254) @Pattern(regexp = "|" + Formatos.CORREO, message = "el correo no parece correcto") String correo,
            boolean ofertas) { }

    public record CambioEstado(@NotNull EstadoReserva estado) { }

    public record Acuerdo(@NotNull @DecimalMin("0.01") @DecimalMax("100000") BigDecimal precio, @NotNull @PositiveOrZero BigDecimal deposito) { }

    public record PagoNuevo(@NotNull LocalDate fecha, @NotNull @DecimalMin("0.01") BigDecimal monto, @NotNull Moneda moneda,
            @NotNull @Positive BigDecimal tasa, @NotNull Concepto concepto, UUID clave) { }

    public record MovimientoNuevo(@NotNull LocalDate fecha, @NotNull TipoMovimiento tipo, @NotBlank String categoria,
            @NotNull @DecimalMin("0.01") BigDecimal monto, @NotNull Moneda moneda, @NotNull @Positive BigDecimal tasa,
            @Size(max = 300) String nota, String reservaId, UUID clave) { }

    public record DiaCerrado(
            @NotNull LocalDate fecha,
            @NotNull @Pattern(regexp = "mantenimiento|uso-propio|otro", message = "elija un motivo de la lista") String motivo,
            @Size(max = 120) String nota) { }

    public record DiasPasadia(@NotEmpty List<@NotNull LocalDate> dias, boolean acepta) { }

    public record CambioServicio(@NotNull Boolean activo, LocalDate desde, LocalDate hasta) { }

    public record PreciosNuevos(
            @NotNull Map<Integer, @DecimalMin("0.01") @DecimalMax("99999.99") BigDecimal> precioPorBloque,
            @NotNull @Valid PreciosPasadia pasadia,
            @NotNull @Valid PreciosTransporte transporte,
            @NotNull @Min(0) @Max(100) Integer porcentajeDeposito,
            @Size(max = 30) @Pattern(regexp = "[+0-9 ()-]*", message = "el WhatsApp solo lleva números, con + al principio si quiere") String whatsapp) { }

    public record PreciosPasadia(@DecimalMin("0.01") @DecimalMax("99999.99") BigDecimal precio, @Size(max = 80) String horario,
            @Min(1) @Max(999) Integer maxPersonas) { }

    public record PreciosTransporte(@DecimalMin("0.01") @DecimalMax("99999.99") BigDecimal precioAeropuerto,
            @NotNull Map<String, @DecimalMin("0.01") @DecimalMax("99999.99") BigDecimal> preciosPorProvincia) { }

    public record Texto(@NotNull @Size(max = 1000) String texto) { }

    public record TextoObligatorio(@NotBlank @Size(max = 500) String texto) { }
}
