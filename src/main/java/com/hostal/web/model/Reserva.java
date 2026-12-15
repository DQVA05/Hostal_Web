package com.hostal.web.model;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;

/** Reserva de la casa entera. Ocupa [entrada, salida): el día de salida queda libre para otro grupo. */
@Entity
@Table(name = "reservas")
public class Reserva {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Enumerated(EnumType.STRING)
    private TipoReserva tipo;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "cliente_id")
    private Cliente cliente;
    private LocalDate entrada;
    private LocalDate salida;
    private Integer habitaciones;   // null en una pasadía
    private int personas;
    @Enumerated(EnumType.STRING)
    private EstadoReserva estado;
    private Instant creada;
    @Enumerated(EnumType.STRING)
    private Origen origen;

    /** USD por bloque de 24 h, copiado al reservar: cambiar los precios no toca lo ya reservado. */
    private BigDecimal precio;
    private BigDecimal deposito;
    @Enumerated(EnumType.STRING)
    private Moneda moneda;
    private BigDecimal tasa;

    @Enumerated(EnumType.STRING)
    private Trayecto trayecto;
    private Integer pasajeros;
    private BigDecimal transportePrecio;
    @ElementCollection
    @CollectionTable(name = "reserva_tramos", joinColumns = @JoinColumn(name = "reserva_id"))
    private List<Tramo> tramos = new ArrayList<>();

    private String nota = "";
    private UUID claveEnvio;

    @OneToMany(mappedBy = "reserva", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("fecha, id")
    private List<Pago> pagos = new ArrayList<>();

    protected Reserva() { }

    public Reserva(TipoReserva tipo, Cliente cliente, LocalDate entrada, LocalDate salida, Integer habitaciones,
            int personas, Origen origen, Instant creada, UUID claveEnvio) {
        this.tipo = tipo;
        this.cliente = cliente;
        this.entrada = entrada;
        this.salida = salida;
        this.habitaciones = habitaciones;
        this.personas = personas;
        this.origen = origen;
        this.creada = creada;
        this.claveEnvio = claveEnvio;
        this.estado = EstadoReserva.PENDIENTE;
        this.moneda = Moneda.USD;
        this.tasa = BigDecimal.ONE;
        this.deposito = BigDecimal.ZERO;
    }

    public void acordar(BigDecimal precio, BigDecimal deposito) {
        this.precio = precio;
        this.deposito = deposito;
    }

    public void pagarEn(Moneda moneda, BigDecimal tasa) {
        this.moneda = moneda;
        this.tasa = tasa;
    }

    public void pedirTransporte(Trayecto trayecto, int pasajeros, BigDecimal precio, List<Tramo> tramos) {
        this.trayecto = trayecto;
        this.pasajeros = pasajeros;
        this.transportePrecio = precio;
        this.tramos.addAll(tramos);
    }

    public void anotarPago(Pago pago) {
        pago.setReserva(this);
        pagos.add(pago);
    }

    public void setEstado(EstadoReserva estado) { this.estado = estado; }
    public void setNota(String nota) { this.nota = nota; }

    public long bloques() { return ChronoUnit.DAYS.between(entrada, salida); }

    /** Total en USD, o null si el precio está por acordar. */
    public BigDecimal total() { return precio == null ? null : precio.multiply(BigDecimal.valueOf(bloques())); }

    public BigDecimal pagado() { return pagos.stream().map(Pago::enUsd).reduce(BigDecimal.ZERO, BigDecimal::add); }

    public Long getId() { return id; }
    public TipoReserva getTipo() { return tipo; }
    public Cliente getCliente() { return cliente; }
    public LocalDate getEntrada() { return entrada; }
    public LocalDate getSalida() { return salida; }
    public Integer getHabitaciones() { return habitaciones; }
    public int getPersonas() { return personas; }
    public EstadoReserva getEstado() { return estado; }
    public Instant getCreada() { return creada; }
    public Origen getOrigen() { return origen; }
    public BigDecimal getPrecio() { return precio; }
    public BigDecimal getDeposito() { return deposito; }
    public Moneda getMoneda() { return moneda; }
    public BigDecimal getTasa() { return tasa; }
    public Trayecto getTrayecto() { return trayecto; }
    public Integer getPasajeros() { return pasajeros; }
    public BigDecimal getTransportePrecio() { return transportePrecio; }
    public List<Tramo> getTramos() { return tramos; }
    public String getNota() { return nota; }
    public List<Pago> getPagos() { return pagos; }
}
