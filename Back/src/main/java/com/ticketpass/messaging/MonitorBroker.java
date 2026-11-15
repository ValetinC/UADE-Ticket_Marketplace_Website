package com.ticketpass.messaging;

import com.ticketpass.dto.AdminDtos.Cola;
import com.ticketpass.dto.AdminDtos.Dlq;
import com.ticketpass.dto.AdminDtos.MensajeFallido;
import jakarta.jms.TextMessage;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import org.apache.activemq.artemis.api.core.Message;
import org.apache.activemq.artemis.api.core.SimpleString;
import org.apache.activemq.artemis.api.core.management.ResourceNames;
import org.apache.activemq.artemis.core.server.ActiveMQServer;
import org.apache.activemq.artemis.core.server.Queue;
import org.apache.activemq.artemis.core.server.embedded.EmbeddedActiveMQ;
import org.apache.activemq.artemis.jms.client.ActiveMQMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.jms.core.JmsTemplate;
import org.springframework.stereotype.Component;

/**
 * Lee el estado del broker para el panel de administracion: cuantos mensajes recibio, consumio y tiene pendientes
 * cada suscripcion del topico, y que mensajes terminaron en la DLQ. Funciona con el broker embebido (lo lee por
 * dentro) y con el de Docker (le pregunta por su API de administracion, via BrokerExterno).
 */
@Component
public class MonitorBroker {
    private static final Logger log = LoggerFactory.getLogger(MonitorBroker.class);
    private static final String DIRECCION_DLQ = "DLQ";
    private static final int MAXIMO_LISTADO = 10;
    private static final String PREFIJO_DLQ = "DLQ."; // Artemis nombra la cola autogenerada DLQ.<direccion original>

    private final EmbeddedActiveMQ embebido;
    private final BrokerExterno externo;
    private final JmsTemplate jms;

    public MonitorBroker(ObjectProvider<EmbeddedActiveMQ> embebido, ObjectProvider<BrokerExterno> externo, JmsTemplate jms) {
        this.embebido = embebido.getIfAvailable();
        this.externo = externo.getIfAvailable();
        this.jms = jms;
    }

    public List<Cola> colas() {
        return List.of(
            cola(MessagingConfig.SUSCRIPCION_NOTIFICACIONES, "Llama al servicio SOAP de notificaciones"),
            cola(MessagingConfig.SUSCRIPCION_AUDITORIA, "Registra cada evento en el log de auditoría"),
            cola(MessagingConfig.SUSCRIPCION_CORREOS, "Envía los mails de compras, avisos, reintegros y suscripciones"),
            cola(MessagingConfig.SUSCRIPCION_BANDEJA, "Crea las notificaciones de la campanita de cada usuario"),
            cola(MessagingConfig.COLA_REINTEGROS, "Cola punto a punto: devuelve el dinero de cada compra, una sola vez"));
    }

    private Cola cola(String nombre, String descripcion) {
        if (externo != null) {
            try {
                long[] e = externo.estadoCola(nombre);
                return new Cola(nombre, descripcion, e[0], e[1], e[2], (int) e[3]);
            } catch (RuntimeException e) {
                log.warn("No se pudo leer la cola {} del broker externo: {}", nombre, e.getMessage());
                return new Cola(nombre, descripcion, 0, 0, 0, 0);
            }
        }
        Queue q = servidor().locateQueue(nombre);
        if (q == null) return new Cola(nombre, descripcion, 0, 0, 0, 0);
        return new Cola(nombre, descripcion, q.getMessageCount(), q.getMessagesAdded(), q.getMessagesAcknowledged(), q.getConsumerCount());
    }

    /** Mensajes que agotaron los reintentos (5) y quedaron en la Dead Letter Queue. */
    public Dlq dlq() {
        if (externo != null) return dlqExterna();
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
        if (externo != null) {
            for (String q : nombresDlqExterna()) {
                try { reintentados += (int) numero(externo.operacion(ResourceNames.QUEUE + q, "retryMessages")); }
                catch (RuntimeException e) { log.error("No se pudieron reintentar los mensajes de {}", q, e); }
            }
        } else {
            for (Queue q : colasDlq()) {
                try { reintentados += q.retryMessages(null); }
                catch (Exception e) { log.error("No se pudieron reintentar los mensajes de {}", q.getName(), e); }
            }
        }
        log.info("{} mensaje(s) devueltos desde la DLQ a su cola original", reintentados);
        return reintentados;
    }

    // ---------------------------------------------------------------- broker externo (Docker)

    private Dlq dlqExterna() {
        long total = 0;
        var ultimos = new ArrayList<MensajeFallido>();
        try {
            for (String q : nombresDlqExterna()) {
                total += numero(externo.atributo(ResourceNames.QUEUE + q, "messageCount"));
                // Un browser JMS mira los mensajes sin consumirlos
                jms.browse(MessagingConfig.dlqFqqn(q), (session, browser) -> {
                    for (var e = browser.getEnumeration(); e.hasMoreElements() && ultimos.size() < MAXIMO_LISTADO; )
                        ultimos.add(resumir((jakarta.jms.Message) e.nextElement()));
                    return null;
                });
            }
        } catch (RuntimeException e) {
            log.warn("No se pudo leer la DLQ del broker externo: {}", e.getMessage());
        }
        return new Dlq(total, ultimos);
    }

    /** Igual que en el embebido: solo las colas DLQ.<direccion>, para no duplicar mensajes. */
    private List<String> nombresDlqExterna() {
        try {
            var nombres = Arrays.stream((Object[]) externo.atributo(ResourceNames.ADDRESS + DIRECCION_DLQ, "queueNames")).map(String::valueOf).toList();
            var delTopico = nombres.stream().filter(n -> n.startsWith(PREFIJO_DLQ)).toList();
            return delTopico.isEmpty() ? nombres : delTopico;
        } catch (RuntimeException e) {
            return Collections.emptyList();
        }
    }

    private static MensajeFallido resumir(jakarta.jms.Message m) {
        try {
            String cola = m.getStringProperty(Message.HDR_ORIGINAL_QUEUE.toString());
            if (cola != null && cola.contains("::")) cola = cola.substring(cola.indexOf("::") + 2);
            var fecha = LocalDateTime.ofInstant(Instant.ofEpochMilli(m.getJMSTimestamp()), ZoneId.systemDefault());
            Long outboxId = m.propertyExists("outboxId") ? m.getLongProperty("outboxId") : null;
            long id = m instanceof ActiveMQMessage a ? a.getCoreMessage().getMessageID() : 0;
            String texto = m instanceof TextMessage t ? t.getText() : null;
            return new MensajeFallido(id, m.getStringProperty("tipo"), cola, fecha, recortar(texto), outboxId, null);
        } catch (jakarta.jms.JMSException e) {
            throw new IllegalStateException("No se pudo leer un mensaje de la DLQ", e);
        }
    }

    private static long numero(Object valor) { return valor instanceof Number n ? n.longValue() : 0; }

    // ---------------------------------------------------------------- broker embebido

    /**
     * La direccion DLQ tiene dos colas con copias del mismo mensaje: la "DLQ" generica que trae Spring Boot y la que
     * Artemis crea para el topico (DLQ.ticketpass.eventos, por setAutoCreateDeadLetterResources). Se usa solo esta
     * ultima: leer o reintentar las dos duplicaria cada mensaje (por ejemplo, dos mails iguales).
     */
    private List<Queue> colasDlq() {
        try {
            var todas = servidor().getPostOffice().listQueuesForAddress(SimpleString.of(DIRECCION_DLQ));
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
            return texto == null ? null : recortar(texto.toString());
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String recortar(String s) { return s == null ? null : s.length() > 300 ? s.substring(0, 300) + "…" : s; }

    private ActiveMQServer servidor() { return embebido.getActiveMQServer(); }
}
