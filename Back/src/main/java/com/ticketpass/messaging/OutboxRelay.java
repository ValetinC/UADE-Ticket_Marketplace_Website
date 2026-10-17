package com.ticketpass.messaging;

import com.ticketpass.data.entity.EventoOutbox;
import com.ticketpass.data.repository.EventoOutboxRepository;
import jakarta.jms.Destination;
import org.apache.activemq.artemis.jms.client.ActiveMQQueue;
import org.apache.activemq.artemis.jms.client.ActiveMQTopic;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.JmsException;
import org.springframework.jms.core.JmsTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Publica en el topico los eventos pendientes del outbox. Si la cola no esta disponible, los reintenta en la proxima pasada. */
@Component
public class OutboxRelay {
    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);
    private static final Destination TOPICO = new ActiveMQTopic(MessagingConfig.TOPICO_EVENTOS);
    private final EventoOutboxRepository outbox;
    private final JmsTemplate jms;

    public OutboxRelay(EventoOutboxRepository outbox, JmsTemplate jms) { this.outbox = outbox; this.jms = jms; }

    @Scheduled(fixedDelayString = "${app.messaging.outbox-delay-ms}")
    public void publicarPendientes() {
        for (EventoOutbox evento : outbox.findTop50ByEstadoOrderByIdAsc(EventoOutbox.Estado.PENDIENTE)) {
            try {
                Destination destino = evento.getDestino() == null ? TOPICO : new ActiveMQQueue(evento.getDestino());
                jms.send(destino, session -> {
                    var mensaje = session.createTextMessage(evento.getPayload());
                    mensaje.setStringProperty("tipo", evento.getTipo());
                    mensaje.setLongProperty("outboxId", evento.getId());
                    return mensaje;
                });
                evento.marcarPublicado();
                outbox.save(evento);
                log.info("Evento {} #{} publicado en {}", evento.getTipo(), evento.getId(), evento.getDestino() == null ? MessagingConfig.TOPICO_EVENTOS : evento.getDestino());
            } catch (JmsException e) {
                evento.registrarFallo(e.getMessage());
                outbox.save(evento);
                log.warn("Cola no disponible, el evento {} #{} queda pendiente (intento {}): {}", evento.getTipo(), evento.getId(), evento.getIntentos(), e.getMessage());
                return;
            }
        }
    }
}
