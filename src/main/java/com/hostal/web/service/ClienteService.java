package com.hostal.web.service;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Codigo;
import com.hostal.web.dto.DatosPanel.ClientePanel;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Cliente;
import com.hostal.web.model.Incidencia;
import com.hostal.web.repository.ClienteRepository;

@Service
@Transactional
public class ClienteService {

    private final ClienteRepository clientes;
    private final Clock reloj;

    public ClienteService(ClienteRepository clientes, Clock reloj) {
        this.clientes = clientes;
        this.reloj = reloj;
    }

    public ClientePanel cambiarNotas(String codigo, String notas) {
        Cliente c = buscar(codigo);
        c.setNotas(notas.strip());
        return ClientePanel.de(c);
    }

    public ClientePanel anotarIncidencia(String codigo, String texto) {
        Cliente c = buscar(codigo);
        c.anotarIncidencia(new Incidencia(LocalDate.now(reloj), texto.strip()));
        return ClientePanel.de(c);
    }

    private Cliente buscar(String codigo) {
        return clientes.findById(Codigo.CLIENTE.id(codigo))
                .orElseThrow(() -> ReglaException.noEncontrado("No se encontró ese cliente."));
    }
}
