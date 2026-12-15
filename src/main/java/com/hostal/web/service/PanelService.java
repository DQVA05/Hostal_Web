package com.hostal.web.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Stream;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.DatosPanel;
import com.hostal.web.dto.DatosPanel.Bloqueo;
import com.hostal.web.dto.DatosPanel.ClientePanel;
import com.hostal.web.dto.DatosPanel.MensajePanel;
import com.hostal.web.dto.DatosPanel.MovimientoPanel;
import com.hostal.web.dto.DatosPanel.Negocio;
import com.hostal.web.dto.DatosPanel.Precios;
import com.hostal.web.dto.DatosPanel.ReservaPanel;
import com.hostal.web.dto.Disponibilidad.Config;
import com.hostal.web.model.Dia;
import com.hostal.web.model.Moneda;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.ClienteRepository;
import com.hostal.web.repository.DiaRepository;
import com.hostal.web.repository.MensajeRepository;
import com.hostal.web.repository.MovimientoRepository;
import com.hostal.web.repository.ReservaRepository;

/** Reúne en una sola respuesta todo lo que muestran las páginas del panel. */
@Service
@Transactional
public class PanelService {

    private final DisponibilidadService disponibilidad;
    private final ServicioService servicios;
    private final VisitaService visitas;
    private final AjustesRepository ajustes;
    private final DiaRepository dias;
    private final ClienteRepository clientes;
    private final ReservaRepository reservas;
    private final MovimientoRepository movimientos;
    private final MensajeRepository mensajes;

    public PanelService(DisponibilidadService disponibilidad, ServicioService servicios, VisitaService visitas,
            AjustesRepository ajustes, DiaRepository dias, ClienteRepository clientes, ReservaRepository reservas,
            MovimientoRepository movimientos, MensajeRepository mensajes) {
        this.disponibilidad = disponibilidad;
        this.servicios = servicios;
        this.visitas = visitas;
        this.ajustes = ajustes;
        this.dias = dias;
        this.clientes = clientes;
        this.reservas = reservas;
        this.movimientos = movimientos;
        this.mensajes = mensajes;
    }

    public DatosPanel datos() {
        Config c = disponibilidad.config();
        List<Dia> especiales = dias.findAll(Sort.by("fecha"));
        List<ReservaPanel> todas = reservas.findAll(Sort.by("id")).stream().map(ReservaPanel::de).toList();
        List<MovimientoPanel> libro = movimientos.findAll(Sort.by("fecha", "id")).stream().map(MovimientoPanel::de).toList();
        return new DatosPanel(
                new Negocio("Casita de Tercera", "Costamar, La Habana", c.horaCambio(), c.maxHuespedes(), c.habitacionesTotales(),
                        c.precioPorBloque(), c.porcentajeDeposito(), ajustes.leer().getHorasCaducidad(), c.whatsapp()),
                new Precios(c.pasadia(), c.transporte()),
                servicios.estado(),
                DisponibilidadService.habitacionesPorDia(especiales),
                especiales.stream().filter(Dia::isPasadia).map(Dia::getFecha).toList(),
                tasasVigentes(todas, libro),
                clientes.findAll(Sort.by("id")).stream().map(ClientePanel::de).toList(),
                todas,
                especiales.stream().filter(Dia::isDesactivado).map(Bloqueo::de).toList(),
                libro,
                visitas.resumen(),
                mensajes.findAllByOrderByCreadoDescIdDesc().stream().map(MensajePanel::de).toList());
    }

    private record TasaUsada(LocalDate fecha, Moneda moneda, BigDecimal tasa) { }

    /** La última tasa que escribió el dueño para cada moneda: se le propone la próxima vez. */
    private static Map<String, BigDecimal> tasasVigentes(List<ReservaPanel> reservas, List<MovimientoPanel> movimientos) {
        Map<String, BigDecimal> tasas = new TreeMap<>();
        Stream.concat(
                reservas.stream().flatMap(r -> Stream.concat(
                        Stream.of(new TasaUsada(LocalDate.parse(r.creada().substring(0, 10)), r.moneda(), r.tasa())),
                        r.pagos().stream().map(p -> new TasaUsada(p.fecha(), p.moneda(), p.tasa())))),
                movimientos.stream().map(m -> new TasaUsada(m.fecha(), m.moneda(), m.tasa())))
                .filter(t -> t.moneda() != Moneda.USD)
                .sorted(Comparator.comparing(TasaUsada::fecha))
                .forEach(t -> tasas.put(t.moneda().codigo(), t.tasa()));
        return tasas;
    }
}
