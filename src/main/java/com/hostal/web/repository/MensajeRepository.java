package com.hostal.web.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hostal.web.model.Mensaje;

public interface MensajeRepository extends JpaRepository<Mensaje, Long> {
    List<Mensaje> findAllByOrderByCreadoDescIdDesc();
}
