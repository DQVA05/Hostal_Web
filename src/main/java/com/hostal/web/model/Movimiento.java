package com.hostal.web.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** Lo que el dueño anota a mano: extras, propinas, gastos y pérdidas. */
@Entity
@Table(name = "movimientos")
public class Movimiento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private LocalDate fecha;
    @Enumerated(EnumType.STRING)
    private TipoMovimiento tipo;
    private String categoria;
    private BigDecimal monto;
    @Enumerated(EnumType.STRING)
    private Moneda moneda;
    private BigDecimal tasa;
    private String nota;
    private Long reservaId;
    private UUID claveEnvio;

    protected Movimiento() { }

    public Movimiento(UUID claveEnvio) {
        this.claveEnvio = claveEnvio;
    }

    public void anotar(LocalDate fecha, TipoMovimiento tipo, String categoria, BigDecimal monto, Moneda moneda,
            BigDecimal tasa, String nota, Long reservaId) {
        this.fecha = fecha;
        this.tipo = tipo;
        this.categoria = categoria;
        this.monto = monto;
        this.moneda = moneda;
        this.tasa = tasa;
        this.nota = nota;
        this.reservaId = reservaId;
    }

    public Long getId() { return id; }
    public LocalDate getFecha() { return fecha; }
    public TipoMovimiento getTipo() { return tipo; }
    public String getCategoria() { return categoria; }
    public BigDecimal getMonto() { return monto; }
    public Moneda getMoneda() { return moneda; }
    public BigDecimal getTasa() { return tasa; }
    public String getNota() { return nota; }
    public Long getReservaId() { return reservaId; }
}
