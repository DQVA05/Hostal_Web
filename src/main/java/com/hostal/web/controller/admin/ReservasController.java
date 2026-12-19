package com.hostal.web.controller.admin;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hostal.web.dto.DatosPanel.Alta;
import com.hostal.web.dto.DatosPanel.ReservaPanel;
import com.hostal.web.dto.Peticiones.Acuerdo;
import com.hostal.web.dto.Peticiones.CambioEstado;
import com.hostal.web.dto.Peticiones.PagoNuevo;
import com.hostal.web.dto.Peticiones.ReservaManual;
import com.hostal.web.service.ReservaService;

import jakarta.validation.Valid;

/** API del panel: reservas y sus pagos. Cada cambio devuelve la reserva como quedó guardada. */
@RestController
@RequestMapping("/api/admin/reservas")
public class ReservasController {

    private final ReservaService reservas;

    public ReservasController(ReservaService reservas) {
        this.reservas = reservas;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Alta crear(@Valid @RequestBody ReservaManual reserva) {
        return reservas.crear(reserva);
    }

    @DeleteMapping("/{codigo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deshacerAlta(@PathVariable String codigo) {
        reservas.deshacerAlta(codigo);
    }

    @PutMapping("/{codigo}/estado")
    public ReservaPanel estado(@PathVariable String codigo, @Valid @RequestBody CambioEstado cambio) {
        return reservas.cambiarEstado(codigo, cambio.estado());
    }

    @PutMapping("/{codigo}/acuerdo")
    public ReservaPanel acuerdo(@PathVariable String codigo, @Valid @RequestBody Acuerdo acuerdo) {
        return reservas.cambiarAcuerdo(codigo, acuerdo);
    }

    @PostMapping("/{codigo}/pagos")
    @ResponseStatus(HttpStatus.CREATED)
    public ReservaPanel pagar(@PathVariable String codigo, @Valid @RequestBody PagoNuevo pago) {
        return reservas.anotarPago(codigo, pago);
    }

    @DeleteMapping("/{codigo}/pagos/{pago}")
    public ReservaPanel borrarPago(@PathVariable String codigo, @PathVariable String pago) {
        return reservas.borrarPago(codigo, pago);
    }
}
