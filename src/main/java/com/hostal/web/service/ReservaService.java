package com.hostal.web.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Codigo;
import com.hostal.web.dto.DatosPanel.Alta;
import com.hostal.web.dto.DatosPanel.ClientePanel;
import com.hostal.web.dto.DatosPanel.ReservaPanel;
import com.hostal.web.dto.Peticiones.Acuerdo;
import com.hostal.web.dto.Peticiones.PagoNuevo;
import com.hostal.web.dto.Peticiones.ReservaManual;
import com.hostal.web.dto.Solicitud;
import com.hostal.web.dto.Solicitud.DatosTramo;
import com.hostal.web.dto.Solicitud.Transporte;
import com.hostal.web.dto.SolicitudCreada;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Ajustes;
import com.hostal.web.model.Cliente;
import com.hostal.web.model.Concepto;
import com.hostal.web.model.EstadoReserva;
import com.hostal.web.model.Lugar;
import com.hostal.web.model.Moneda;
import com.hostal.web.model.Origen;
import com.hostal.web.model.Pago;
import com.hostal.web.model.Provincia;
import com.hostal.web.model.Reserva;
import com.hostal.web.model.TipoReserva;
import com.hostal.web.model.Trayecto;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.ClienteRepository;
import com.hostal.web.repository.ProvinciaRepository;
import com.hostal.web.repository.ReservaRepository;

/**
 * Reservas. Todo método que cambia algo empieza por {@code ajustes.leerYBloquear()}: así las
 * comprobaciones de disponibilidad y de saldo siguen siendo ciertas cuando se guarda.
 */
@Service
@Transactional
public class ReservaService {

    /** Topes contra errores y abusos en la web pública; una estancia más larga se acuerda por teléfono. */
    private static final int MAX_NOCHES_WEB = 90;
    private static final int MAX_DIAS_ANTELACION_WEB = 730;
    private static final Duration PLAZO_DESHACER_ALTA = Duration.ofMinutes(10);
    /** Céntimos de redondeo al convertir monedas. */
    private static final BigDecimal MARGEN = new BigDecimal("0.01");

    private final ReservaRepository reservas;
    private final ClienteRepository clientes;
    private final ProvinciaRepository provincias;
    private final AjustesRepository ajustes;
    private final CalendarioService calendario;
    private final ServicioService servicios;
    private final Clock reloj;

    public ReservaService(ReservaRepository reservas, ClienteRepository clientes, ProvinciaRepository provincias,
            AjustesRepository ajustes, CalendarioService calendario, ServicioService servicios, Clock reloj) {
        this.reservas = reservas;
        this.clientes = clientes;
        this.provincias = provincias;
        this.ajustes = ajustes;
        this.calendario = calendario;
        this.servicios = servicios;
        this.reloj = reloj;
    }

    /* ---------- Web pública ---------- */

    public SolicitudCreada solicitar(Solicitud s) {
        Ajustes a = ajustes.leerYBloquear();
        Optional<Reserva> repetida = porClave(s.clave());
        if (repetida.isPresent()) {
            return creada(repetida.get());
        }
        LocalDate hoy = hoy();
        LocalDate salida = salida(s.tipo(), s.entrada(), s.salida());
        if (!s.entrada().isAfter(hoy)) {
            throw ReglaException.datos("La entrada más temprana es mañana.");
        }
        if (ChronoUnit.DAYS.between(s.entrada(), salida) > MAX_NOCHES_WEB || salida.isAfter(hoy.plusDays(MAX_DIAS_ANTELACION_WEB))) {
            throw ReglaException.datos("Para una estancia tan larga o con tanta antelación, llámenos y la acordamos.");
        }
        exigirPersonas(a, s.tipo(), s.personas());
        boolean pasadia = s.tipo() == TipoReserva.PASADIA;
        BigDecimal precio = pasadia ? a.getPasadiaPrecio() : precioEstancia(a, s.habitaciones());

        boolean libre = calendario.conflicto(s.entrada(), salida, null) == null && (pasadia
                ? calendario.aceptaPasadia(s.entrada()) && servicios.disponible("pasadia", s.entrada(), s.entrada())
                : s.habitaciones() <= calendario.habitacionesLibres(s.entrada(), salida));
        if (!libre) {
            throw ReglaException.conflicto("Esas fechas ya no están disponibles. Elija otras.");
        }

        Reserva r = new Reserva(s.tipo(), clienteDe(s.cliente()), s.entrada(), salida, pasadia ? null : s.habitaciones(),
                s.personas(), Origen.WEB, reloj.instant(), s.clave());
        r.acordar(precio, BigDecimal.ZERO);
        if (precio != null) {
            r.acordar(precio, a.deposito(r.total()));
        }
        if (s.transporte() != null) {
            pedirTransporte(a, r, s.transporte());
        }
        return creada(reservas.save(r));
    }

    /** La misma persona (correo y teléfono iguales) no abre otra ficha. Nunca se cambian sus datos desde fuera. */
    private Cliente clienteDe(Solicitud.DatosCliente datos) {
        String telefono = datos.telefono().replaceAll("\\D", "");
        Cliente cliente = clientes.findByCorreoIgnoreCaseOrderById(datos.correo()).stream()
                .filter(c -> c.getTelefono().replaceAll("\\D", "").equals(telefono)).findFirst()
                .orElseGet(() -> clientes.save(new Cliente(datos.nombre().strip(), datos.correo(), datos.telefono(), false, hoy())));
        if (datos.ofertas()) {
            cliente.aceptarOfertas();
        }
        return cliente;
    }

    private void pedirTransporte(Ajustes a, Reserva r, Transporte t) {
        LocalDate ultimoDia = r.getTipo() == TipoReserva.PASADIA ? r.getEntrada() : r.getSalida();
        if (!servicios.disponible("transporte", r.getEntrada(), ultimoDia)) {
            throw ReglaException.datos("El transporte no se ofrece en esas fechas. Quítelo de la solicitud o elija otras fechas.");
        }
        Set<Trayecto> pedidos = t.tramos().stream().map(DatosTramo::tramo).collect(Collectors.toCollection(() -> EnumSet.noneOf(Trayecto.class)));
        Set<Trayecto> debidos = t.trayecto() == Trayecto.AMBOS ? EnumSet.of(Trayecto.IDA, Trayecto.VUELTA) : EnumSet.of(t.trayecto());
        if (!pedidos.equals(debidos) || t.tramos().size() != debidos.size()) {
            throw ReglaException.datos("Faltan datos del transporte: indique la llegada y el regreso que necesita.");
        }
        BigDecimal total = BigDecimal.ZERO;
        for (DatosTramo tramo : t.tramos()) {
            if (tramo.fecha().isBefore(r.getEntrada()) || tramo.fecha().isAfter(ultimoDia)) {
                throw ReglaException.datos("El transporte tiene que ser en los días de su estancia.");
            }
            BigDecimal precio = precioTramo(a, tramo);
            total = total == null || precio == null ? null : total.add(precio);
        }
        r.pedirTransporte(t.trayecto(), t.pasajeros(), total, t.tramos().stream().map(DatosTramo::aTramo).toList());
    }

    private BigDecimal precioTramo(Ajustes a, DatosTramo tramo) {
        if (tramo.lugar() == Lugar.AEROPUERTO) {
            return a.getTransporteAeropuerto();
        }
        if (tramo.lugar() == Lugar.DIRECCION && (vacio(tramo.direccion()) || vacio(tramo.municipio()))) {
            throw ReglaException.datos("Escriba el municipio, la calle y el número para el transporte.");
        }
        Provincia provincia = tramo.provincia() == null ? null : provincias.findById(tramo.provincia()).orElse(null);
        if (provincia == null) {
            throw ReglaException.datos("Elija una provincia de la lista para el transporte.");
        }
        return provincia.getPrecio();
    }

    private static SolicitudCreada creada(Reserva r) {
        return new SolicitudCreada(Codigo.RESERVA.de(r.getId()), r.total(), r.getPrecio() == null ? null : r.getDeposito(), r.getTransportePrecio());
    }

    /* ---------- Panel ---------- */

    public Alta crear(ReservaManual m) {
        Ajustes a = ajustes.leerYBloquear();
        Optional<Reserva> repetida = porClave(m.clave());
        if (repetida.isPresent()) {
            return alta(repetida.get());
        }
        LocalDate hoy = hoy();
        LocalDate salida = salida(m.tipo(), m.entrada(), m.salida());
        if (m.entrada().isBefore(hoy)) {
            throw ReglaException.datos("La entrada no puede ser un día que ya pasó.");
        }
        exigirPersonas(a, m.tipo(), m.personas());
        exigirTasa(m.moneda(), m.tasa());
        boolean pasadia = m.tipo() == TipoReserva.PASADIA;
        if (pasadia && m.precioPasadia() == null) {
            throw ReglaException.datos("Escriba el precio que acordó para la pasadía.");
        }
        BigDecimal precio = dinero(pasadia ? m.precioPasadia() : precioEstancia(a, m.habitaciones()));
        String conflicto = calendario.conflicto(m.entrada(), salida, null);
        if (conflicto != null) {
            throw ReglaException.conflicto(conflicto);
        }
        if (!pasadia && m.habitaciones() > calendario.habitacionesLibres(m.entrada(), salida)) {
            throw ReglaException.conflicto("En esas fechas no hay tantas habitaciones disponibles.");
        }

        Reserva r = new Reserva(m.tipo(), clienteDe(m), m.entrada(), salida, pasadia ? null : m.habitaciones(), m.personas(),
                m.origen(), reloj.instant(), m.clave());
        r.pagarEn(m.moneda(), m.tasa());
        acordar(r, precio, dinero(m.deposito()));
        r.setNota(m.nota() == null ? "" : m.nota().strip());
        if (m.pagado()) {
            r.setEstado(EstadoReserva.CONFIRMADA);
            if (r.getDeposito().signum() > 0) {
                r.anotarPago(new Pago(hoy, m.moneda().deUsd(r.getDeposito(), m.tasa()), m.moneda(), m.tasa(), Concepto.DEPOSITO, null));
            }
        }
        return alta(reservas.save(r));
    }

    private static Alta alta(Reserva r) {
        return new Alta(ReservaPanel.de(r), ClientePanel.de(r.getCliente()));
    }

    private Cliente clienteDe(ReservaManual m) {
        if (m.clienteId() != null) {
            return clientes.findById(Codigo.CLIENTE.id(m.clienteId()))
                    .orElseThrow(() -> ReglaException.noEncontrado("No se encontró ese cliente."));
        }
        if (m.clienteNuevo() == null) {
            throw ReglaException.datos("Elija el cliente, o marque «Cliente nuevo».");
        }
        var nuevo = m.clienteNuevo();
        return clientes.save(new Cliente(nuevo.nombre().strip(), nuevo.correo() == null ? "" : nuevo.correo(), nuevo.telefono(), nuevo.ofertas(), hoy()));
    }

    /** «Deshacer» de un alta recién hecha en el panel. Las demás no se borran: se cancelan. */
    public void deshacerAlta(String codigo) {
        ajustes.leerYBloquear();
        Reserva r = buscar(codigo);
        if (r.getOrigen() == Origen.WEB || r.getCreada().plus(PLAZO_DESHACER_ALTA).isBefore(reloj.instant())) {
            throw ReglaException.conflicto("Esta reserva ya no se puede borrar. Si no va a venir nadie, cancélela.");
        }
        Cliente cliente = r.getCliente();
        reservas.delete(r);
        reservas.flush();
        if (reservas.countByClienteId(cliente.getId()) == 0 && cliente.getAlta().equals(hoy())) {
            clientes.delete(cliente);   // su ficha se creó con esta reserva
        }
    }

    public ReservaPanel cambiarEstado(String codigo, EstadoReserva nuevo) {
        ajustes.leerYBloquear();
        Reserva r = buscar(codigo);
        if (r.getEstado() == nuevo) {
            return ReservaPanel.de(r);
        }
        if (!r.getEstado().puedePasarA(nuevo)) {
            throw ReglaException.datos("Una reserva " + r.getEstado().name().toLowerCase() + " no puede pasar a " + nuevo.name().toLowerCase() + ".");
        }
        if (nuevo == EstadoReserva.COMPLETADA && r.getEntrada().isAfter(hoy())) {
            throw ReglaException.datos("Podrá marcarla como completada cuando el grupo haya llegado.");
        }
        if (nuevo == EstadoReserva.CONFIRMADA && r.getPrecio() == null) {
            throw ReglaException.datos("Antes de confirmarla, anote el precio que acordó con el cliente.");
        }
        if (r.getEstado() == EstadoReserva.CANCELADA) {
            String conflicto = calendario.conflicto(r.getEntrada(), r.getSalida(), r.getId());
            if (conflicto != null) {
                throw ReglaException.conflicto("No se puede deshacer. " + conflicto);
            }
        }
        r.setEstado(nuevo);
        return ReservaPanel.de(r);
    }

    public ReservaPanel cambiarAcuerdo(String codigo, Acuerdo acuerdo) {
        ajustes.leerYBloquear();
        Reserva r = buscar(codigo);
        if (r.getEstado() != EstadoReserva.PENDIENTE && r.getEstado() != EstadoReserva.CONFIRMADA) {
            throw ReglaException.datos("Solo se cambia el precio de una reserva pendiente o confirmada.");
        }
        acordar(r, dinero(acuerdo.precio()), dinero(acuerdo.deposito()));
        if (r.pagado().compareTo(r.total().add(MARGEN)) > 0) {
            throw ReglaException.datos("El total no puede ser menor que lo que ya cobró (" + r.pagado() + " USD).");
        }
        return ReservaPanel.de(r);
    }

    private static void acordar(Reserva r, BigDecimal precio, BigDecimal deposito) {
        r.acordar(precio, deposito);
        if (deposito.compareTo(r.total()) > 0) {
            throw ReglaException.datos("El depósito no puede ser mayor que el total (" + r.total() + " USD).");
        }
    }

    public ReservaPanel anotarPago(String codigo, PagoNuevo p) {
        ajustes.leerYBloquear();
        Reserva r = buscar(codigo);
        if (p.clave() != null && r.getPagos().stream().anyMatch(x -> p.clave().equals(x.getClaveEnvio()))) {
            return ReservaPanel.de(r);
        }
        if (r.getEstado() == EstadoReserva.CANCELADA) {
            throw ReglaException.datos("Esta reserva está cancelada.");
        }
        if (r.getPrecio() == null) {
            throw ReglaException.datos("Antes de anotar un pago, anote el precio que acordó con el cliente.");
        }
        if (p.fecha().isAfter(hoy())) {
            throw ReglaException.datos("Elija la fecha del pago (hoy o antes).");
        }
        exigirTasa(p.moneda(), p.tasa());
        Pago pago = new Pago(p.fecha(), dinero(p.monto()), p.moneda(), p.tasa(), p.concepto(), p.clave());
        BigDecimal falta = r.total().subtract(r.pagado());
        if (pago.enUsd().compareTo(falta.add(MARGEN)) > 0) {
            throw ReglaException.datos("Es más de lo que falta por cobrar (" + falta + " USD). Los extras se anotan en «Dinero».");
        }
        r.anotarPago(pago);
        return ReservaPanel.de(reservas.saveAndFlush(r));
    }

    public ReservaPanel borrarPago(String codigo, String codigoPago) {
        ajustes.leerYBloquear();
        Reserva r = buscar(codigo);
        long id = Codigo.PAGO.id(codigoPago);
        if (!r.getPagos().removeIf(p -> p.getId() == id)) {
            throw ReglaException.noEncontrado("No se encontró ese pago.");
        }
        return ReservaPanel.de(r);
    }

    /* ---------- Comprobaciones ---------- */

    private static LocalDate salida(TipoReserva tipo, LocalDate entrada, LocalDate salida) {
        if (tipo == TipoReserva.PASADIA) {
            return entrada.plusDays(1);
        }
        if (salida == null || !salida.isAfter(entrada)) {
            throw ReglaException.datos("La salida tiene que ser después de la entrada.");
        }
        return salida;
    }

    private static BigDecimal precioEstancia(Ajustes a, Integer habitaciones) {
        BigDecimal precio = habitaciones == null ? null : a.precio(habitaciones);
        if (precio == null) {
            throw ReglaException.datos("Elija cuántas habitaciones necesita entre las opciones con precio.");
        }
        return precio;
    }

    private static void exigirPersonas(Ajustes a, TipoReserva tipo, int personas) {
        int maximo = a.maxPersonas(tipo);
        if (personas > maximo) {
            throw ReglaException.datos("El máximo es de " + maximo + " personas.");
        }
    }

    static void exigirTasa(Moneda moneda, BigDecimal tasa) {
        if (!moneda.tasaPlausible(tasa)) {
            throw ReglaException.datos("La tasa de cambio no parece correcta. Revísela.");
        }
    }

    private Optional<Reserva> porClave(UUID clave) {
        return clave == null ? Optional.empty() : reservas.findByClaveEnvio(clave);
    }

    private Reserva buscar(String codigo) {
        return reservas.findById(Codigo.RESERVA.id(codigo))
                .orElseThrow(() -> ReglaException.noEncontrado("No se encontró la reserva " + codigo + "."));
    }

    private LocalDate hoy() {
        return LocalDate.now(reloj);
    }

    private static boolean vacio(String texto) {
        return texto == null || texto.isBlank();
    }

    private static BigDecimal dinero(BigDecimal importe) {
        return importe.setScale(2, RoundingMode.HALF_UP);
    }
}
