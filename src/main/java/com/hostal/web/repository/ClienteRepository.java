package com.hostal.web.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hostal.web.model.Cliente;

public interface ClienteRepository extends JpaRepository<Cliente, Long> {
    List<Cliente> findByCorreoIgnoreCaseOrderById(String correo);
}
