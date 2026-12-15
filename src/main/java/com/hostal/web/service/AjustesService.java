package com.hostal.web.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.Peticiones.PreciosNuevos;
import com.hostal.web.exception.ReglaException;
import com.hostal.web.model.Ajustes;
import com.hostal.web.repository.AjustesRepository;
import com.hostal.web.repository.ProvinciaRepository;

/** Precios, anticipo y WhatsApp que fija el dueño en «Servicios y precios». */
@Service
@Transactional
public class AjustesService {

    private static final int CIFRAS_TELEFONO_CUBA = 8;

    private final AjustesRepository ajustes;
    private final ProvinciaRepository provincias;

    public AjustesService(AjustesRepository ajustes, ProvinciaRepository provincias) {
        this.ajustes = ajustes;
        this.provincias = provincias;
    }

    public void guardar(PreciosNuevos nuevos) {
        Ajustes a = ajustes.leerYBloquear();
        a.ponerPrecios(dinero(nuevos.precioPorBloque().get(1)), dinero(nuevos.precioPorBloque().get(2)),
                dinero(nuevos.precioPorBloque().get(3)));
        String horario = nuevos.pasadia().horario();
        a.ponerPasadia(dinero(nuevos.pasadia().precio()), horario == null || horario.isBlank() ? null : horario.strip(),
                nuevos.pasadia().maxPersonas());
        a.setTransporteAeropuerto(dinero(nuevos.transporte().precioAeropuerto()));
        a.setPorcentajeDeposito(nuevos.porcentajeDeposito());
        a.setWhatsapp(whatsapp(nuevos.whatsapp()));
        provincias.findAll().forEach(p -> p.setPrecio(dinero(nuevos.transporte().preciosPorProvincia().get(p.getNombre()))));
    }

    /** Solo cifras y con prefijo de país, como lo pide wa.me. Un número cubano de 8 cifras recibe el 53. */
    private static String whatsapp(String escrito) {
        String cifras = escrito == null ? "" : escrito.replaceAll("\\D", "");
        if (cifras.isEmpty()) {
            return null;
        }
        if (cifras.length() < CIFRAS_TELEFONO_CUBA || cifras.length() > 15) {
            throw ReglaException.datos("El número de WhatsApp debe tener entre 8 y 15 cifras.");
        }
        return cifras.length() == CIFRAS_TELEFONO_CUBA ? "53" + cifras : cifras;
    }

    private static BigDecimal dinero(BigDecimal importe) {
        return importe == null ? null : importe.setScale(2, RoundingMode.HALF_UP);
    }
}
