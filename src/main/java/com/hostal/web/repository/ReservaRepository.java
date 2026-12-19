package com.hostal.web.repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.hostal.web.model.Reserva;

public interface ReservaRepository extends JpaRepository<Reserva, Long> {

    Optional<Reserva> findByClaveEnvio(UUID claveEnvio);

    /** Reservas vigentes que ocupan alguna noche de [desde, hasta). */
    @Query("""
            from Reserva r where r.estado <> com.hostal.web.model.EstadoReserva.CANCELADA
            and r.entrada < :hasta and r.salida > :desde order by r.entrada""")
    List<Reserva> queOcupan(LocalDate desde, LocalDate hasta);

    long countByClienteId(Long clienteId);
}
