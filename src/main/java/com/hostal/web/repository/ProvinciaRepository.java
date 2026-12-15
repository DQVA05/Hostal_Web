package com.hostal.web.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hostal.web.model.Provincia;

public interface ProvinciaRepository extends JpaRepository<Provincia, String> {
    List<Provincia> findAllByOrderByOrden();
}
