package com.hostal.web.service;

import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Codigo;
import com.hostal.web.dto.Peticiones.MovimientoNuevo;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Movimiento;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.MovimientoRepository;
import com.hostal.web.repository.ReservaRepository;

/** Gastos, pérdidas, propinas e ingresos extra que el dueño anota a mano. */
@Service
@Transactional
public class DineroService {

    private final MovimientoRepository movimientos;
    private final ReservaRepository reservas;
    private final AjustesRepository ajustes;
    private final Clock reloj;

    public DineroService(MovimientoRepository movimientos, ReservaRepository reservas, AjustesRepository ajustes, Clock reloj) {
        this.movimientos = movimientos;
        this.reservas = reservas;
        this.ajustes = ajustes;
        this.reloj = reloj;
    }

    public Movimiento anotar(MovimientoNuevo m) {
        ajustes.leerYBloquear();   // dos reintentos a la vez se atienden en orden
        if (m.clave() != null) {
            var repetido = movimientos.findByClaveEnvio(m.clave());
            if (repetido.isPresent()) {
                return repetido.get();
            }
        }
        return movimientos.save(rellenar(new Movimiento(m.clave()), m));
    }

    public Movimiento cambiar(String codigo, MovimientoNuevo m) {
        return rellenar(buscar(codigo), m);
    }

    public void borrar(String codigo) {
        movimientos.delete(buscar(codigo));
    }

    private Movimiento rellenar(Movimiento movimiento, MovimientoNuevo m) {
        if (m.fecha().isAfter(LocalDate.now(reloj))) {
            throw ReglaException.datos("La fecha no puede ser posterior a hoy.");
        }
        if (!m.tipo().admite(m.categoria())) {
            throw ReglaException.datos("Elija una categoría de la lista.");
        }
        ReservaService.exigirTasa(m.moneda(), m.tasa());
        if (!m.moneda().importePlausible(m.monto(), m.tasa())) {
            throw ReglaException.datos("Esa cantidad parece demasiado alta. Revísela: ¿tiene un cero de más?");
        }
        Long reservaId = m.reservaId() == null ? null : Codigo.RESERVA.id(m.reservaId());
        if (reservaId != null && !reservas.existsById(reservaId)) {
            throw ReglaException.noEncontrado("No se encontró la reserva " + m.reservaId() + ".");
        }
        movimiento.anotar(m.fecha(), m.tipo(), m.categoria(), m.monto().setScale(2, RoundingMode.HALF_UP), m.moneda(), m.tasa(),
                m.nota() == null ? "" : m.nota().strip(), reservaId);
        return movimiento;
    }

    private Movimiento buscar(String codigo) {
        return movimientos.findById(Codigo.MOVIMIENTO.id(codigo))
                .orElseThrow(() -> ReglaException.noEncontrado("No se encontró ese movimiento."));
    }
}
