package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.business.services.ServicioReintegros;
import com.ticketpass.data.entity.FalloConsumo;
import com.ticketpass.data.repository.FalloConsumoRepository;
import com.ticketpass.messaging.eventos.ReintegroSolicitado;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/**
 * Consumidor de la cola punto a punto de reintegros: cada pedido lo procesa un solo consumidor, una sola vez.
 * Si el proveedor de pagos falla, Artemis reintenta (5s, 10s, 20s, 40s) y despues lo manda a la DLQ.
 */
@Component
public class ReintegroWorker {
    private static final Logger log = LoggerFactory.getLogger(ReintegroWorker.class);
    private final ServicioReintegros reintegros;
    private final ObjectMapper json;
    private final FalloConsumoRepository fallos;

    public ReintegroWorker(ServicioReintegros reintegros, ObjectMapper json, FalloConsumoRepository fallos) {
        this.reintegros = reintegros; this.json = json; this.fallos = fallos;
    }

    @JmsListener(destination = MessagingConfig.COLA_REINTEGROS)
    public void procesar(String payload, @Header("tipo") String tipo, @Header(name = "outboxId", required = false) Long outboxId) throws JsonProcessingException {
        if (!ReintegroSolicitado.TIPO.equals(tipo)) return;
        var pedido = json.readValue(payload, ReintegroSolicitado.class);
        try {
            reintegros.procesar(pedido.ventaId());
        } catch (RuntimeException e) {
            log.warn("No se pudo reintegrar la compra #{}; se reintentara: {}", pedido.ventaId(), e.getMessage());
            fallos.save(new FalloConsumo(outboxId, MessagingConfig.COLA_REINTEGROS, tipo, "No se pudo reintegrar: " + CorreoWorker.causaRaiz(e)));
            throw e;
        }
    }
}
