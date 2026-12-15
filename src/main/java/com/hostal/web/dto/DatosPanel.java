package com.hostal.web.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import com.hostal.web.model.Cliente;
import com.hostal.web.model.Concepto;
import com.hostal.web.model.Dia;
import com.hostal.web.model.EstadoReserva;
import com.hostal.web.model.Incidencia;
import com.hostal.web.model.Mensaje;
import com.hostal.web.model.Moneda;
import com.hostal.web.model.Movimiento;
import com.hostal.web.model.Origen;
import com.hostal.web.model.Pago;
import com.hostal.web.model.Reserva;
import com.hostal.web.model.TipoMovimiento;
import com.hostal.web.model.TipoReserva;
import com.hostal.web.model.Tramo;
import com.hostal.web.model.Trayecto;

/**
 * Todo lo que usan las páginas del panel, en una sola respuesta: con conexiones lentas, un viaje es mejor
 * que varios, y todas las páginas calculan sus cifras con los mismos datos (Admin.calc en comun.js).
 * shortcut: manda el historial completo; si algún día pasa de unos miles de reservas, pedirlo por años.
 */
public record DatosPanel(
        Negocio negocio,
        Precios servicios,
        Map<String, Disponibilidad.EstadoServicio> ofrece,
        Map<LocalDate, Integer> habitaciones,
        List<LocalDate> pasadiaDias,
        Map<String, BigDecimal> tasasVigentes,
        List<ClientePanel> clientes,
        List<ReservaPanel> reservas,
        List<Bloqueo> bloqueos,
        List<MovimientoPanel> movimientos,
        Visitas visitas,
        List<MensajePanel> mensajes) {

    public record Negocio(String nombre, String lugar, String horaCambio, int maxHuespedes, int habitacionesTotales,
            Map<Integer, BigDecimal> precioPorBloque, int porcentajeDeposito, int horasCaducidadPendiente, String whatsapp) { }

    public record Precios(Disponibilidad.Pasadia pasadia, Disponibilidad.Transporte transporte) { }

    public record Bloqueo(LocalDate fecha, String motivo, String nota) {
        public static Bloqueo de(Dia d) {
            return new Bloqueo(d.getFecha(), d.getMotivo(), d.getNota());
        }
    }

    public record ClientePanel(String id, String nombre, String email, String telefono, boolean ofertas, String notas,
            List<Incidencia> incidencias, LocalDate alta) {
        public static ClientePanel de(Cliente c) {
            return new ClientePanel(Codigo.CLIENTE.de(c.getId()), c.getNombre(), c.getCorreo(), c.getTelefono(),
                    c.isOfertas(), c.getNotas(), List.copyOf(c.getIncidencias()), c.getAlta());
        }
    }

    public record PagoPanel(String id, LocalDate fecha, BigDecimal monto, Moneda moneda, BigDecimal tasa, Concepto concepto) {
        static PagoPanel de(Pago p) {
            return new PagoPanel(Codigo.PAGO.de(p.getId()), p.getFecha(), p.getMonto(), p.getMoneda(), p.getTasa(), p.getConcepto());
        }
    }

    public record TransportePanel(Trayecto trayecto, int pasajeros, BigDecimal precio, Tramo ida, Tramo vuelta) {
        static TransportePanel de(Reserva r) {
            return r.getTrayecto() == null ? null : new TransportePanel(r.getTrayecto(), r.getPasajeros(),
                    r.getTransportePrecio(), tramo(r, Trayecto.IDA), tramo(r, Trayecto.VUELTA));
        }

        private static Tramo tramo(Reserva r, Trayecto cual) {
            return r.getTramos().stream().filter(t -> t.tramo() == cual).findFirst().orElse(null);
        }
    }

    public record ReservaPanel(String id, TipoReserva tipo, String clienteId, LocalDate entrada, LocalDate salida,
            Integer habitaciones, int huespedes, EstadoReserva estado, String creada, Origen origen,
            BigDecimal precioPorBloque, BigDecimal deposito, Moneda moneda, BigDecimal tasa, List<PagoPanel> pagos,
            TransportePanel transporte, String nota) {
        public static ReservaPanel de(Reserva r) {
            return new ReservaPanel(Codigo.RESERVA.de(r.getId()), r.getTipo(), Codigo.CLIENTE.de(r.getCliente().getId()),
                    r.getEntrada(), r.getSalida(), r.getHabitaciones(), r.getPersonas(), r.getEstado(), enLaHabana(r.getCreada()),
                    r.getOrigen(), r.getPrecio(), r.getDeposito(), r.getMoneda(), r.getTasa(),
                    r.getPagos().stream().map(PagoPanel::de).toList(), TransportePanel.de(r), r.getNota());
        }
    }

    /** Reserva recién creada y la ficha de su cliente (puede ser nueva). */
    public record Alta(ReservaPanel reserva, ClientePanel cliente) { }

    public record MovimientoPanel(String id, LocalDate fecha, TipoMovimiento tipo, String categoria, BigDecimal monto,
            Moneda moneda, BigDecimal tasa, String nota, String reservaId) {
        public static MovimientoPanel de(Movimiento m) {
            return new MovimientoPanel(Codigo.MOVIMIENTO.de(m.getId()), m.getFecha(), m.getTipo(), m.getCategoria(), m.getMonto(),
                    m.getMoneda(), m.getTasa(), m.getNota(), Codigo.RESERVA.de(m.getReservaId()));
        }
    }

    public record MensajePanel(Long id, String nombre, String correo, String texto, boolean ofertas, String creado, boolean leido) {
        public static MensajePanel de(Mensaje m) {
            return new MensajePanel(m.getId(), m.getNombre(), m.getCorreo(), m.getTexto(), m.isOfertas(), enLaHabana(m.getCreado()), m.isLeido());
        }
    }

    /** Por mes («2026-12») y por año («2026»). */
    public record Visitas(Map<String, Cuenta> mensual, Map<String, Cuenta> anual) {
        public record Cuenta(long unicos, long sesiones, long paginas) { }
    }

    /** Un momento como «2026-12-15T12:00», hora de La Habana. */
    private static String enLaHabana(Instant momento) {
        return LocalDateTime.ofInstant(momento, ZoneId.of("America/Havana")).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
    }
}
