package com.hostal.web.model;

import java.util.Set;

public enum EstadoReserva {
    PENDIENTE, CONFIRMADA, COMPLETADA, CANCELADA;

    /** Cambios permitidos. Incluye los inversos porque el panel ofrece «Deshacer». */
    public boolean puedePasarA(EstadoReserva nuevo) {
        return switch (this) {
            case PENDIENTE -> Set.of(CONFIRMADA, CANCELADA).contains(nuevo);
            case CONFIRMADA -> Set.of(PENDIENTE, COMPLETADA, CANCELADA).contains(nuevo);
            case COMPLETADA -> nuevo == CONFIRMADA;
            case CANCELADA -> Set.of(PENDIENTE, CONFIRMADA).contains(nuevo);
        };
    }
}
