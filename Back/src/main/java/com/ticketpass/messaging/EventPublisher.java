package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.data.entity.EventoOutbox;
import com.ticketpass.data.repository.EventoOutboxRepository;
import com.ticketpass.messaging.eventos.EventoDominio;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Productor de eventos. No envia al broker directamente: persiste el evento en el outbox dentro de la
 * transaccion del caso de uso, asi una caida de la cola nunca pierde eventos ni bloquea la compra.
 * OutboxRelay se encarga de publicarlo.
 */
@Component
public class EventPublisher {
    private final EventoOutboxRepository outbox;
    private final ObjectMapper json;

    public EventPublisher(EventoOutboxRepository outbox, ObjectMapper json) { this.outbox = outbox; this.json = json; }

    @Transactional(propagation = Propagation.MANDATORY)
    public void publicar(EventoDominio evento) {
        try { outbox.save(new EventoOutbox(evento.tipo(), json.writeValueAsString(evento))); }
        catch (JsonProcessingException e) { throw new IllegalStateException("No se pudo serializar el evento " + evento.tipo(), e); }
    }
}
