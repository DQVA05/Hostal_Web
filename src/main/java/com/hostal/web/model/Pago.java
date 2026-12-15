package com.hostal.web.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "pagos")
public class Pago {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reserva_id")
    private Reserva reserva;

    private LocalDate fecha;
    private BigDecimal monto;
    @Enumerated(EnumType.STRING)
    private Moneda moneda;
    private BigDecimal tasa;
    @Enumerated(EnumType.STRING)
    private Concepto concepto;
    private UUID claveEnvio;

    protected Pago() { }

    public Pago(LocalDate fecha, BigDecimal monto, Moneda moneda, BigDecimal tasa, Concepto concepto, UUID claveEnvio) {
        this.fecha = fecha;
        this.monto = monto;
        this.moneda = moneda;
        this.tasa = tasa;
        this.concepto = concepto;
        this.claveEnvio = claveEnvio;
    }

    void setReserva(Reserva reserva) { this.reserva = reserva; }

    public BigDecimal enUsd() { return moneda.aUsd(monto, tasa); }

    public Long getId() { return id; }
    public LocalDate getFecha() { return fecha; }
    public BigDecimal getMonto() { return monto; }
    public Moneda getMoneda() { return moneda; }
    public BigDecimal getTasa() { return tasa; }
    public Concepto getConcepto() { return concepto; }
    public UUID getClaveEnvio() { return claveEnvio; }
}
