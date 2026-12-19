package com.hostal.web.model;

import java.util.Set;

public enum TipoMovimiento {
    /** El alquiler no se anota a mano: sale de los pagos de las reservas. */
    INGRESO("gastronomia", "transporte", "pasadia", "otro"),
    GASTO("compras", "mantenimiento", "electricidad-agua", "salarios", "roturas-danos", "otro"),
    PERDIDA("compras", "mantenimiento", "electricidad-agua", "salarios", "roturas-danos", "otro"),
    PROPINA("propina");

    private final Set<String> categorias;

    TipoMovimiento(String... categorias) {
        this.categorias = Set.of(categorias);
    }

    public boolean admite(String categoria) {
        return categorias.contains(categoria);
    }
}
