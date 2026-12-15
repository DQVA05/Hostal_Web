package com.hostal.web.repository;

import java.time.LocalDate;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hostal.web.model.Dia;

public interface DiaRepository extends JpaRepository<Dia, LocalDate> {
    List<Dia> findByFechaGreaterThanEqualOrderByFecha(LocalDate desde);
    List<Dia> findByFechaGreaterThanEqualAndFechaLessThanOrderByFecha(LocalDate desde, LocalDate hasta);
}
