package com.hostal.web.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import com.hostal.web.model.Servicio;

/** Lo que la web pública necesita para reservar. SIN datos personales: ni clientes, ni códigos, ni motivos. */
public record Disponibilidad(
        Config config,
        List<Ocupado> agenda,
        List<LocalDate> cerrados,
        Map<LocalDate, Integer> habitaciones,
        List<LocalDate> pasadiaDias,
        Map<String, EstadoServicio> servicios) {

    /** Noches ocupadas: [entrada, salida). */
    public record Ocupado(LocalDate entrada, LocalDate salida) { }

    public record Config(
            String horaCambio,
            int habitacionesTotales,
            int maxHuespedes,
            Map<Integer, BigDecimal> precioPorBloque,
            int porcentajeDeposito,
            Pasadia pasadia,
            Transporte transporte,
            String whatsapp) { }

    public record Pasadia(BigDecimal precio, String horario, Integer maxPersonas) { }

    public record Transporte(String vehiculo, int plazas, BigDecimal precioAeropuerto,
            Map<String, BigDecimal> preciosPorProvincia, List<String> provincias) { }

    public record EstadoServicio(boolean activo, LocalDate desde, LocalDate hasta, LocalDate actualizado, LocalDate reactivado) {
        public static EstadoServicio de(Servicio s) {
            return new EstadoServicio(s.isActivo(), s.getDesde(), s.getHasta(), s.getActualizado(), s.getReactivado());
        }
    }
}
