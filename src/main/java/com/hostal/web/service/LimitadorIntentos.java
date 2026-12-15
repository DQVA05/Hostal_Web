package com.hostal.web.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

import org.springframework.stereotype.Component;

/**
 * Frena a quien repite demasiado una acción (contraseñas, solicitudes, mensajes).
 * shortcut: cuenta en memoria; si algún día hay más de un servidor, pasarlo a la base de datos.
 */
@Component
public class LimitadorIntentos {

    private static final Duration VENTANA_MAXIMA = Duration.ofHours(1);
    private static final int CLAVES_MAXIMAS = 10_000;

    private final Map<String, Deque<Instant>> intentos = new HashMap<>();
    private final Clock reloj;

    public LimitadorIntentos(Clock reloj) {
        this.reloj = reloj;
    }

    public synchronized boolean agotado(String clave, int maximo, Duration ventana) {
        Instant desde = reloj.instant().minus(ventana);
        return intentos.getOrDefault(clave, new ArrayDeque<>()).stream().filter(i -> i.isAfter(desde)).count() >= maximo;
    }

    public synchronized void anotar(String clave) {
        if (intentos.size() >= CLAVES_MAXIMAS) {
            Instant desde = reloj.instant().minus(VENTANA_MAXIMA);
            intentos.values().removeIf(lista -> lista.getLast().isBefore(desde));
        }
        Deque<Instant> lista = intentos.computeIfAbsent(clave, k -> new ArrayDeque<>());
        lista.addLast(reloj.instant());
        if (lista.size() > 100) {
            lista.removeFirst();
        }
    }

    public synchronized void olvidar(String clave) {
        intentos.remove(clave);
    }
}
