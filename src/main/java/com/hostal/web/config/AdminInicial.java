package com.hostal.web.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.hostal.web.model.Admin;
import com.hostal.web.repository.AdminRepository;

/**
 * Crea al único administrador, o le cambia el usuario y la contraseña, con ADMIN_USUARIO y ADMIN_CLAVE.
 * Es también la forma de recuperar el acceso: se pone una clave nueva y se reinicia.
 */
@Component
public class AdminInicial implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);
    private static final int LARGO_MINIMO = 10;

    private final AdminRepository admins;
    private final PasswordEncoder cifrador;
    private final String usuario;
    private final String clave;

    public AdminInicial(AdminRepository admins, PasswordEncoder cifrador, @Value("${casita.admin.usuario}") String usuario,
            @Value("${casita.admin.clave}") String clave) {
        this.admins = admins;
        this.cifrador = cifrador;
        this.usuario = usuario.strip();
        this.clave = clave;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        Admin admin = admins.findAll().stream().findFirst().orElse(null);
        if (clave.isBlank()) {
            if (admin == null) {
                log.warn("No hay administrador: nadie puede entrar al panel. Ponga ADMIN_CLAVE en src/atad.env y reinicie.");
            }
            return;
        }
        if (clave.length() < LARGO_MINIMO) {
            throw new IllegalStateException("ADMIN_CLAVE necesita al menos " + LARGO_MINIMO + " caracteres.");
        }
        if (admin == null) {
            admin = new Admin();
        } else if (admin.getUsuario().equals(usuario) && cifrador.matches(clave, admin.getClaveHash())) {
            return;
        }
        admin.ponerAcceso(usuario, cifrador.encode(clave));
        admins.save(admin);
        log.info("Acceso al panel actualizado para el usuario «{}».", usuario);
    }
}
