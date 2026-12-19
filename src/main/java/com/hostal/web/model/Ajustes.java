package com.hostal.web.model;

import java.math.BigDecimal;
import java.math.RoundingMode;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Precios y ajustes de la casa (una sola fila). Un precio null está sin fijar: la web dice «a confirmar». */
@Entity
@Table(name = "ajustes")
public class Ajustes {

    public static final int HABITACIONES = 3;
    public static final int MAX_HUESPEDES = 6;
    public static final int PLAZAS_AUTO = 7;
    public static final String HORA_CAMBIO = "10:00";

    @Id
    private Integer id;
    @Column(name = "precio_1")
    private BigDecimal precio1;
    @Column(name = "precio_2")
    private BigDecimal precio2;
    @Column(name = "precio_3")
    private BigDecimal precio3;
    private int porcentajeDeposito;
    private int horasCaducidad;
    private BigDecimal pasadiaPrecio;
    private String pasadiaHorario;
    private Integer pasadiaMaxPersonas;
    private BigDecimal transporteAeropuerto;
    private String whatsapp;

    public BigDecimal precio(int habitaciones) {
        return switch (habitaciones) {
            case 1 -> precio1;
            case 2 -> precio2;
            case 3 -> precio3;
            default -> null;
        };
    }

    public BigDecimal deposito(BigDecimal total) {
        return total.multiply(BigDecimal.valueOf(porcentajeDeposito)).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }

    public int maxPersonas(TipoReserva tipo) {
        return tipo == TipoReserva.PASADIA && pasadiaMaxPersonas != null ? pasadiaMaxPersonas : MAX_HUESPEDES;
    }

    public void ponerPrecios(BigDecimal una, BigDecimal dos, BigDecimal tres) {
        this.precio1 = una;
        this.precio2 = dos;
        this.precio3 = tres;
    }

    public void ponerPasadia(BigDecimal precio, String horario, Integer maxPersonas) {
        this.pasadiaPrecio = precio;
        this.pasadiaHorario = horario;
        this.pasadiaMaxPersonas = maxPersonas;
    }

    public void setTransporteAeropuerto(BigDecimal precio) { this.transporteAeropuerto = precio; }
    public void setPorcentajeDeposito(int porcentaje) { this.porcentajeDeposito = porcentaje; }
    public void setWhatsapp(String whatsapp) { this.whatsapp = whatsapp; }

    public int getPorcentajeDeposito() { return porcentajeDeposito; }
    public int getHorasCaducidad() { return horasCaducidad; }
    public BigDecimal getPasadiaPrecio() { return pasadiaPrecio; }
    public String getPasadiaHorario() { return pasadiaHorario; }
    public Integer getPasadiaMaxPersonas() { return pasadiaMaxPersonas; }
    public BigDecimal getTransporteAeropuerto() { return transporteAeropuerto; }
    public String getWhatsapp() { return whatsapp; }
}
