package com.hostal.web.service;

import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Codigo;
import com.hostal.web.dto.Peticiones.DiaCerrado;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Ajustes;
import com.hostal.web.model.Dia;
import com.hostal.web.model.Reserva;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.DiaRepository;
import com.hostal.web.repository.ReservaRepository;

/** Disponibilidad día a día y los cambios que hace el dueño en el calendario. */
@Service
@Transactional
public class CalendarioService {

    private final DiaRepository dias;
    private final ReservaRepository reservas;
    private final AjustesRepository ajustes;
    private final Clock reloj;

    public CalendarioService(DiaRepository dias, ReservaRepository reservas, AjustesRepository ajustes, Clock reloj) {
        this.dias = dias;
        this.reservas = reservas;
        this.ajustes = ajustes;
        this.reloj = reloj;
    }

    /**
     * Qué impide ocupar las noches [entrada, salida), en palabras para el dueño; null si están libres.
     * Para que la respuesta siga valiendo al guardar, llamar después de {@code ajustes.leerYBloquear()}.
     */
    public String conflicto(LocalDate entrada, LocalDate salida, Long salvoReserva) {
        List<Reserva> ocupan = reservas.queOcupan(entrada, salida).stream()
                .filter(r -> !Objects.equals(r.getId(), salvoReserva)).toList();
        if (!ocupan.isEmpty()) {
            return "Esas fechas ya tienen reserva: " + ocupan.stream().map(r -> Codigo.RESERVA.de(r.getId()))
                    .collect(Collectors.joining(", ")) + ".";
        }
        boolean cerrado = dias.findByFechaGreaterThanEqualAndFechaLessThanOrderByFecha(entrada, salida).stream()
                .anyMatch(Dia::isDesactivado);
        return cerrado ? "Hay días desactivados en esas fechas. Actívelos antes en el calendario." : null;
    }

    /** Mínimo de habitaciones disponibles en las noches [entrada, salida). */
    public int habitacionesLibres(LocalDate entrada, LocalDate salida) {
        return dias.findByFechaGreaterThanEqualAndFechaLessThanOrderByFecha(entrada, salida).stream()
                .map(Dia::getHabitaciones).filter(Objects::nonNull).min(Integer::compare).orElse(Ajustes.HABITACIONES);
    }

    public boolean aceptaPasadia(LocalDate fecha) {
        return dias.findById(fecha).map(Dia::isPasadia).orElse(false);
    }

    public void desactivar(List<DiaCerrado> cerrados) {
        if (cerrados.stream().anyMatch(d -> d.motivo().equals("otro") && (d.nota() == null || d.nota().isBlank()))) {
            throw ReglaException.datos("Escriba el motivo en «Detalle».");
        }
        exigirCambiables(cerrados.stream().map(DiaCerrado::fecha).toList());
        for (DiaCerrado cerrado : cerrados) {
            Dia dia = dia(cerrado.fecha());
            if (dia.isDesactivado()) {
                throw cambio();
            }
            dia.desactivar(cerrado.motivo(), cerrado.nota() == null ? "" : cerrado.nota().strip());
        }
    }

    public void activar(List<LocalDate> fechas) {
        exigirCambiables(fechas);
        for (LocalDate fecha : fechas) {
            Dia dia = dia(fecha);
            if (!dia.isDesactivado()) {
                throw cambio();
            }
            dia.activar();
        }
    }

    public void ponerHabitaciones(Map<LocalDate, Integer> porDia) {
        if (porDia.values().stream().anyMatch(n -> n == null || n < 1 || n > Ajustes.HABITACIONES)) {
            throw ReglaException.datos("La casa tiene de 1 a " + Ajustes.HABITACIONES + " habitaciones.");
        }
        exigirCambiables(porDia.keySet());
        porDia.forEach((fecha, cantidad) -> dia(fecha).setHabitaciones(cantidad == Ajustes.HABITACIONES ? null : cantidad));
    }

    public void aceptarPasadia(List<LocalDate> fechas, boolean acepta) {
        exigirCambiables(fechas);
        fechas.forEach(fecha -> dia(fecha).setPasadia(acepta));
    }

    /**
     * La misma regla que {@code diasModificables} del panel: ni los días pasados ni los que tienen
     * reserva cambian. Si uno solo falla no se guarda ninguno.
     */
    private void exigirCambiables(Collection<LocalDate> fechas) {
        if (fechas.isEmpty()) {
            throw ReglaException.datos("Elija al menos un día.");
        }
        ajustes.leerYBloquear();
        LocalDate hoy = LocalDate.now(reloj);
        Set<LocalDate> pedidas = new HashSet<>(fechas);
        LocalDate primera = pedidas.stream().min(LocalDate::compareTo).orElseThrow();
        LocalDate ultima = pedidas.stream().max(LocalDate::compareTo).orElseThrow();
        boolean ocupada = reservas.queOcupan(primera, ultima.plusDays(1)).stream()
                .flatMap(r -> r.getEntrada().datesUntil(r.getSalida())).anyMatch(pedidas::contains);
        if (primera.isBefore(hoy) || ocupada) {
            throw cambio();
        }
    }

    private static ReglaException cambio() {
        return ReglaException.conflicto("No se guardó: algún día cambió mientras decidía. Revise la selección y vuelva a intentarlo.");
    }

    private Dia dia(LocalDate fecha) {
        return dias.findById(fecha).orElseGet(() -> dias.save(new Dia(fecha)));
    }
}
