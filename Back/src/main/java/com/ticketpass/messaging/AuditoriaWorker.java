package com.ticketpass.messaging;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/** Segundo consumidor del topico: recibe todos los eventos sin que el productor sepa que existe. */
@Component
public class AuditoriaWorker {
    private static final Logger log = LoggerFactory.getLogger(AuditoriaWorker.class);

    @JmsListener(destination = MessagingConfig.COLA_AUDITORIA)
    public void registrar(String payload, @Header("tipo") String tipo) {
        log.info("[AUDITORIA] {} {}", tipo, payload);
    }
}
