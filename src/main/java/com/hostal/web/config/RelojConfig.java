package com.hostal.web.config;

import java.time.Clock;
import java.time.ZoneId;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RelojConfig {

    /** «Hoy» es siempre el día de La Habana, esté donde esté el servidor o el cliente. */
    @Bean
    Clock reloj() {
        return Clock.system(ZoneId.of("America/Havana"));
    }
}
