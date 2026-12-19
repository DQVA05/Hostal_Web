package com.hostal.web.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.hostal.web.model.Ajustes;

import jakarta.persistence.LockModeType;

public interface AjustesRepository extends JpaRepository<Ajustes, Integer> {

    @Query("from Ajustes")
    Ajustes leer();

    /**
     * Lee los ajustes y cierra el paso a cualquier otro cambio del calendario o del dinero hasta que
     * termine la transacción. Con una sola casa, un único cerrojo basta y evita bloqueos cruzados.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("from Ajustes")
    Ajustes leerYBloquear();
}
