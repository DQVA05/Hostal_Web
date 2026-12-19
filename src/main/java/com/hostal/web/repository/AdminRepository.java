package com.hostal.web.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hostal.web.model.Admin;

public interface AdminRepository extends JpaRepository<Admin, Long> {
    Optional<Admin> findByUsuario(String usuario);
}
