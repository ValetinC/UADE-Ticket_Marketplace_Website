package com.ticketpass.messaging;

import com.ticketpass.dto.AdminDtos.Cola;
import com.ticketpass.dto.AdminDtos.Dlq;
import com.ticketpass.dto.AdminDtos.MensajeFallido;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import org.apache.activemq.artemis.api.core.Message;
import org.apache.activemq.artemis.api.core.SimpleString;
import org.apache.activemq.artemis.core.server.ActiveMQServer;
import org.apache.activemq.artemis.core.server.Queue;
import org.apache.activemq.artemis.core.server.embedded.EmbeddedActiveMQ;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Lee el estado del broker embebido (Artemis) para el panel de administracion: cuantos mensajes recibio,
 * consumio y tiene pendientes cada suscripcion del topico, y que mensajes terminaron en la DLQ.
 * Reemplaza a la consola web, que el broker embebido no trae.
 */
@Component
public class MonitorBroker {
    private static final Logger log = LoggerFactory.getLogger(MonitorBroker.class);
    private static final SimpleString DIRECCION_DLQ = SimpleString.of("DLQ");
    private static final int MAXIMO_LISTADO = 10;
    private static final String PREFIJO_DLQ = "DLQ."; // Artemis nombra la cola autogenerada DLQ.<direccion original>

    private final EmbeddedActiveMQ broker;

    public MonitorBroker(EmbeddedActiveMQ broker) { this.broker = broker; }

    public List<Cola> colas() {
        return List.of(
            cola(MessagingConfig.SUSCRIPCION_NOTIFICACIONES, "Llama al servicio SOAP de notificaciones"),
            cola(MessagingConfig.SUSCRIPCION_AUDITORIA, "Registra cada evento en el log de auditoría"),
            cola(MessagingConfig.SUSCRIPCION_CORREOS, "Envía los mails de compras, avisos, reintegros y suscripciones"),
            cola(MessagingConfig.SUSCRIPCION_BANDEJA, "Crea las notificaciones de la campanita de cada usuario"),
            cola(MessagingConfig.COLA_REINTEGROS, "Cola punto a punto: devuelve el dinero de cada compra, una sola vez"));
    }

    private Cola cola(String nombre, String descripcion) {
        Queue q = servidor().locateQueue(nombre);
        if (q == null) return new Cola(nombre, descripcion, 0, 0, 0, 0);
        return new Cola(nombre, descripcion, q.getMessageCount(), q.getMessagesAdded(), q.getMessagesAcknowledged(), q.getConsumerCount());
    }

    /** Mensajes que agotaron los reintentos (5) y quedaron en la Dead Letter Queue. */
    public Dlq dlq() {
        long total = 0;
        var ultimos = new ArrayList<MensajeFallido>();
        for (Queue q : colasDlq()) {
            total += q.getMessageCount();
            var it = q.browserIterator();
            try {
                while (it.hasNext() && ultimos.size() < MAXIMO_LISTADO) ultimos.add(resumir(it.next().getMessage()));
            } finally {
                it.close();
            }
        }
        return new Dlq(total, ultimos);
    }

    /** Devuelve los mensajes de la DLQ a la cola de la que salieron, para que su consumidor los procese de nuevo. */
    public int reintentarDlq() {
        int reintentados = 0;
        for (Queue q : colasDlq()) {
            try { reintentados += q.retryMessages(null); }
            catch (Exception e) { log.error("No se pudieron reintentar los mensajes de {}", q.getName(), e); }
        }
        log.info("{} mensaje(s) devueltos desde la DLQ a su cola original", reintentados);
        return reintentados;
    }

    /**
     * La direccion DLQ tiene dos colas con copias del mismo mensaje: la "DLQ" generica que trae Spring Boot y la que
     * Artemis crea para el topico (DLQ.ticketpass.eventos, por setAutoCreateDeadLetterResources). Se usa solo esta
     * ultima: leer o reintentar las dos duplicaria cada mensaje (por ejemplo, dos mails iguales).
     */
    private List<Queue> colasDlq() {
        try {
            var todas = servidor().getPostOffice().listQueuesForAddress(DIRECCION_DLQ);
            var delTopico = todas.stream().filter(q -> q.getName().toString().startsWith(PREFIJO_DLQ)).toList();
            return delTopico.isEmpty() ? todas : delTopico;
        } catch (Exception e) {
            return List.of();
        }
    }

    private static MensajeFallido resumir(Message m) {
        String cola = m.getAnnotationString(Message.HDR_ORIGINAL_QUEUE);
        if (cola != null && cola.contains("::")) cola = cola.substring(cola.indexOf("::") + 2);
        var fecha = LocalDateTime.ofInstant(Instant.ofEpochMilli(m.getTimestamp()), ZoneId.systemDefault());
        Long outboxId = m.containsProperty("outboxId") ? m.getLongProperty("outboxId") : null;
        return new MensajeFallido(m.getMessageID(), m.getStringProperty("tipo"), cola, fecha, contenido(m), outboxId, null);
    }

    /** El cuerpo de un TextMessage JMS (el JSON del evento), recortado para mostrarlo. */
    private static String contenido(Message m) {
        try {
            var texto = m.toCore().getReadOnlyBodyBuffer().readNullableSimpleString();
            if (texto == null) return null;
            var s = texto.toString();
            return s.length() > 300 ? s.substring(0, 300) + "…" : s;
        } catch (RuntimeException e) {
            return null;
        }
    }

    private ActiveMQServer servidor() { return broker.getActiveMQServer(); }
}
