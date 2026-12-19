package com.hostal.web.controller.admin;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.hostal.web.dto.DatosPanel;
import com.hostal.web.dto.DatosPanel.ClientePanel;
import com.hostal.web.dto.DatosPanel.MovimientoPanel;
import com.hostal.web.dto.Disponibilidad.EstadoServicio;
import com.hostal.web.dto.Peticiones.CambioServicio;
import com.hostal.web.dto.Peticiones.DiaCerrado;
import com.hostal.web.dto.Peticiones.DiasPasadia;
import com.hostal.web.dto.Peticiones.MovimientoNuevo;
import com.hostal.web.dto.Peticiones.PreciosNuevos;
import com.hostal.web.dto.Peticiones.Texto;
import com.hostal.web.dto.Peticiones.TextoObligatorio;
import com.hostal.web.service.AjustesService;
import com.hostal.web.service.CalendarioService;
import com.hostal.web.service.ClienteService;
import com.hostal.web.service.DineroService;
import com.hostal.web.service.MensajeService;
import com.hostal.web.service.PanelService;
import com.hostal.web.service.ServicioService;

import jakarta.validation.Valid;

/** API del panel: calendario, dinero, servicios, precios, clientes y mensajes. */
@RestController
@RequestMapping("/api/admin")
public class PanelController {

    private final PanelService panel;
    private final CalendarioService calendario;
    private final DineroService dinero;
    private final ServicioService servicios;
    private final AjustesService ajustes;
    private final ClienteService clientes;
    private final MensajeService mensajes;

    public PanelController(PanelService panel, CalendarioService calendario, DineroService dinero, ServicioService servicios,
            AjustesService ajustes, ClienteService clientes, MensajeService mensajes) {
        this.panel = panel;
        this.calendario = calendario;
        this.dinero = dinero;
        this.servicios = servicios;
        this.ajustes = ajustes;
        this.clientes = clientes;
        this.mensajes = mensajes;
    }

    @GetMapping("/datos")
    public DatosPanel datos() {
        return panel.datos();
    }

    @PostMapping("/dias/desactivar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void desactivar(@RequestBody List<@Valid DiaCerrado> dias) {
        calendario.desactivar(dias);
    }

    @PostMapping("/dias/activar")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void activar(@RequestBody List<LocalDate> dias) {
        calendario.activar(dias);
    }

    @PutMapping("/dias/habitaciones")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void habitaciones(@RequestBody Map<LocalDate, Integer> porDia) {
        calendario.ponerHabitaciones(porDia);
    }

    @PutMapping("/dias/pasadia")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void pasadia(@Valid @RequestBody DiasPasadia cambio) {
        calendario.aceptarPasadia(cambio.dias(), cambio.acepta());
    }

    @PostMapping("/movimientos")
    @ResponseStatus(HttpStatus.CREATED)
    public MovimientoPanel anotar(@Valid @RequestBody MovimientoNuevo movimiento) {
        return MovimientoPanel.de(dinero.anotar(movimiento));
    }

    @PutMapping("/movimientos/{codigo}")
    public MovimientoPanel cambiar(@PathVariable String codigo, @Valid @RequestBody MovimientoNuevo movimiento) {
        return MovimientoPanel.de(dinero.cambiar(codigo, movimiento));
    }

    @DeleteMapping("/movimientos/{codigo}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void borrar(@PathVariable String codigo) {
        dinero.borrar(codigo);
    }

    @PutMapping("/servicios/{nombre}")
    public Map<String, EstadoServicio> cambiarServicio(@PathVariable String nombre, @Valid @RequestBody CambioServicio cambio) {
        return servicios.cambiar(nombre, cambio);
    }

    @PostMapping("/servicios/avisos-vistos")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void avisosVistos() {
        servicios.avisosVistos();
    }

    @PutMapping("/precios")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void precios(@Valid @RequestBody PreciosNuevos precios) {
        ajustes.guardar(precios);
    }

    @PutMapping("/clientes/{codigo}/notas")
    public ClientePanel notas(@PathVariable String codigo, @Valid @RequestBody Texto notas) {
        return clientes.cambiarNotas(codigo, notas.texto());
    }

    @PostMapping("/clientes/{codigo}/incidencias")
    @ResponseStatus(HttpStatus.CREATED)
    public ClientePanel incidencia(@PathVariable String codigo, @Valid @RequestBody TextoObligatorio incidencia) {
        return clientes.anotarIncidencia(codigo, incidencia.texto());
    }

    @PutMapping("/mensajes/{id}/leido")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void leido(@PathVariable Long id) {
        mensajes.marcarLeido(id);
    }
}
