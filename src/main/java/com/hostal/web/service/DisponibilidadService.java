package com.hostal.web.service;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Disponibilidad;
import com.hostal.web.dto.Disponibilidad.Config;
import com.hostal.web.dto.Disponibilidad.Ocupado;
import com.hostal.web.dto.Disponibilidad.Pasadia;
import com.hostal.web.dto.Disponibilidad.Transporte;
import com.hostal.web.model.Ajustes;
import com.hostal.web.model.Dia;
import com.hostal.web.model.Provincia;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.DiaRepository;
import com.hostal.web.repository.ProvinciaRepository;
import com.hostal.web.repository.ReservaRepository;

/** Fechas libres, precios y servicios tal como los ve cualquier visitante. */
@Service
@Transactional
public class DisponibilidadService {

    private final AjustesRepository ajustes;
    private final ProvinciaRepository provincias;
    private final DiaRepository dias;
    private final ReservaRepository reservas;
    private final ServicioService servicios;
    private final Clock reloj;

    public DisponibilidadService(AjustesRepository ajustes, ProvinciaRepository provincias, DiaRepository dias,
            ReservaRepository reservas, ServicioService servicios, Clock reloj) {
        this.ajustes = ajustes;
        this.provincias = provincias;
        this.dias = dias;
        this.reservas = reservas;
        this.servicios = servicios;
        this.reloj = reloj;
    }

    public Disponibilidad publica() {
        LocalDate hoy = LocalDate.now(reloj);
        List<Dia> especiales = dias.findByFechaGreaterThanEqualOrderByFecha(hoy);
        List<Ocupado> agenda = reservas.queOcupan(hoy, LocalDate.of(9999, 1, 1)).stream()
                .map(r -> new Ocupado(r.getEntrada(), r.getSalida())).toList();
        return new Disponibilidad(config(), agenda,
                especiales.stream().filter(Dia::isDesactivado).map(Dia::getFecha).toList(),
                habitacionesPorDia(especiales),
                especiales.stream().filter(Dia::isPasadia).map(Dia::getFecha).toList(),
                servicios.estado());
    }

    public Config config() {
        Ajustes a = ajustes.leer();
        Map<String, BigDecimal> porProvincia = new LinkedHashMap<>();
        for (Provincia p : provincias.findAllByOrderByOrden()) {
            porProvincia.put(p.getNombre(), p.getPrecio());
        }
        Map<Integer, BigDecimal> porHabitaciones = new TreeMap<>();
        for (int n = 1; n <= Ajustes.HABITACIONES; n++) {
            porHabitaciones.put(n, a.precio(n));
        }
        return new Config(Ajustes.HORA_CAMBIO, Ajustes.HABITACIONES, Ajustes.MAX_HUESPEDES, porHabitaciones, a.getPorcentajeDeposito(),
                new Pasadia(a.getPasadiaPrecio(), a.getPasadiaHorario(), a.getPasadiaMaxPersonas()),
                new Transporte("auto de " + Ajustes.PLAZAS_AUTO + " plazas con chofer", Ajustes.PLAZAS_AUTO,
                        a.getTransporteAeropuerto(), porProvincia, List.copyOf(porProvincia.keySet())),
                a.getWhatsapp());
    }

    static Map<LocalDate, Integer> habitacionesPorDia(List<Dia> especiales) {
        Map<LocalDate, Integer> mapa = new TreeMap<>();
        especiales.stream().filter(d -> d.getHabitaciones() != null).forEach(d -> mapa.put(d.getFecha(), d.getHabitaciones()));
        return mapa;
    }
}
