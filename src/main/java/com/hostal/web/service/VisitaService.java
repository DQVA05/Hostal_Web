package com.hostal.web.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.dto.DatosPanel.Visitas;
import com.hostal.web.dto.DatosPanel.Visitas.Cuenta;

/**
 * Visitas a la web pública. La misma persona puede entrar muchas veces: «únicos» cuenta navegadores
 * distintos (un identificador anónimo en una cookie) y «sesiones», las veces que volvió tras 30 min sin actividad.
 */
@Service
@Transactional
public class VisitaService {

    private final JdbcClient bd;
    private final Clock reloj;

    public VisitaService(JdbcClient bd, Clock reloj) {
        this.bd = bd;
        this.reloj = reloj;
    }

    public void anotar(UUID visitante) {
        bd.sql("""
                insert into visitas as v (visitante, dia, sesiones, paginas, ultima) values (:visitante, :dia, 1, 1, :ahora)
                on conflict (visitante, dia) do update set
                    paginas = v.paginas + 1,
                    sesiones = v.sesiones + case when excluded.ultima - v.ultima > interval '30 minutes' then 1 else 0 end,
                    ultima = excluded.ultima""")
                .param("visitante", visitante)
                .param("dia", LocalDate.now(reloj))
                .param("ahora", OffsetDateTime.now(reloj))
                .update();
    }

    @Transactional(readOnly = true)
    public Visitas resumen() {
        return new Visitas(contar("YYYY-MM"), contar("YYYY"));
    }

    private Map<String, Cuenta> contar(String periodo) {
        Map<String, Cuenta> cuentas = new TreeMap<>();
        bd.sql("""
                select to_char(dia, :periodo) as clave, count(distinct visitante) as unicos, sum(sesiones) as sesiones, sum(paginas) as paginas
                from visitas group by 1""")
                .param("periodo", periodo)
                .query((fila, i) -> cuentas.put(fila.getString("clave"),
                        new Cuenta(fila.getLong("unicos"), fila.getLong("sesiones"), fila.getLong("paginas"))))
                .list();
        return cuentas;
    }
}
