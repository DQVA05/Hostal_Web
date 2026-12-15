package com.hostal.web.model;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.fasterxml.jackson.annotation.JsonValue;

/**
 * Monedas y conversión a dólares. La tasa se escribe como la dice el dueño:
 * EUR = cuántos USD vale 1 EUR; CUP = cuántos CUP vale 1 USD; USD = 1.
 * Mismas cuentas que {@code dinero} en static/admin/comun.js.
 */
public enum Moneda {
    USD, EUR, CUP;

    private static final BigDecimal MAXIMO_USD = new BigDecimal("100000");

    /** En el JSON, en mayúsculas (el resto de las enumeraciones va en minúsculas). */
    @JsonValue
    public String codigo() {
        return name();
    }

    public BigDecimal aUsd(BigDecimal cantidad, BigDecimal tasa) {
        return switch (this) {
            case USD -> cantidad.setScale(2, RoundingMode.HALF_UP);
            case EUR -> cantidad.multiply(tasa).setScale(2, RoundingMode.HALF_UP);
            case CUP -> cantidad.divide(tasa, 2, RoundingMode.HALF_UP);
        };
    }

    public BigDecimal deUsd(BigDecimal usd, BigDecimal tasa) {
        return switch (this) {
            case USD -> usd.setScale(2, RoundingMode.HALF_UP);
            case EUR -> usd.divide(tasa, 2, RoundingMode.HALF_UP);
            case CUP -> usd.multiply(tasa).setScale(0, RoundingMode.HALF_UP);
        };
    }

    /** Límites muy anchos para cazar una tasa mal escrita; no son reglas del negocio. */
    public boolean tasaPlausible(BigDecimal tasa) {
        return switch (this) {
            case USD -> tasa.compareTo(BigDecimal.ONE) == 0;
            case EUR -> entre(tasa, "0.5", "2");
            case CUP -> entre(tasa, "1", "5000");
        };
    }

    /** Caza un cero de más. */
    public boolean importePlausible(BigDecimal cantidad, BigDecimal tasa) {
        return aUsd(cantidad, tasa).compareTo(MAXIMO_USD) <= 0;
    }

    private static boolean entre(BigDecimal valor, String minimo, String maximo) {
        return valor.compareTo(new BigDecimal(minimo)) >= 0 && valor.compareTo(new BigDecimal(maximo)) <= 0;
    }
}
