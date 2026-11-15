package com.ticketpass.messaging;

import java.util.EnumSet;
import org.apache.activemq.artemis.api.core.QueueConfiguration;
import org.apache.activemq.artemis.api.core.RoutingType;
import org.apache.activemq.artemis.api.core.SimpleString;
import org.apache.activemq.artemis.api.core.client.ActiveMQClient;
import org.apache.activemq.artemis.api.core.client.ClientRequestor;
import org.apache.activemq.artemis.api.core.client.ClientSession;
import org.apache.activemq.artemis.api.core.management.ManagementHelper;
import org.apache.activemq.artemis.api.core.management.ResourceNames;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;

/**
 * Broker externo (Artemis en Docker, spring.artemis.mode=native). Habla con el broker por su API de administracion:
 * al arrancar crea la misma topologia que el embebido (topico con sus suscripciones, cola de reintegros, reintentos y
 * DLQ) y despues le responde al panel el estado de las colas. Arranca antes que los @JmsListener, asi ningun consumidor
 * se conecta a una cola que todavia no existe.
 */
@Component
@ConditionalOnProperty(name = "spring.artemis.mode", havingValue = "native")
public class BrokerExterno implements SmartLifecycle {
    private static final Logger log = LoggerFactory.getLogger(BrokerExterno.class);
    private static final String DIRECCION_ADMINISTRACION = "activemq.management";
    private static final long ESPERA_RESPUESTA_MS = 5000;

    private final String url;
    private final String usuario;
    private final String clave;
    private volatile boolean corriendo;

    public BrokerExterno(@Value("${spring.artemis.broker-url}") String url, @Value("${spring.artemis.user:}") String usuario,
                         @Value("${spring.artemis.password:}") String clave) {
        this.url = url;
        this.usuario = usuario.isBlank() ? null : usuario;
        this.clave = clave.isBlank() ? null : clave;
    }

    // ---------------------------------------------------------------- arranque

    /** Fase baja: se ejecuta antes que el registro de @JmsListener (fase por defecto). */
    @Override public int getPhase() { return Integer.MIN_VALUE + 1000; }
    @Override public boolean isRunning() { return corriendo; }
    @Override public void stop() { corriendo = false; }

    @Override
    public void start() {
        conSesion(s -> {
            crearDireccion(s, MessagingConfig.TOPICO_EVENTOS, RoutingType.MULTICAST);
            for (String suscripcion : MessagingConfig.SUSCRIPCIONES)
                crearCola(s, suscripcion, MessagingConfig.TOPICO_EVENTOS, RoutingType.MULTICAST);
            crearDireccion(s, MessagingConfig.COLA_REINTEGROS, RoutingType.ANYCAST);
            crearCola(s, MessagingConfig.COLA_REINTEGROS, MessagingConfig.COLA_REINTEGROS, RoutingType.ANYCAST);
            // Reintentos 5-10-20-40 s y luego DLQ: la misma regla que el broker embebido
            String reintentos = MessagingConfig.reintentos().toJSON();
            invocar(s, ResourceNames.BROKER, "addAddressSettings", MessagingConfig.TOPICO_EVENTOS, reintentos);
            invocar(s, ResourceNames.BROKER, "addAddressSettings", MessagingConfig.COLA_REINTEGROS, reintentos);
            return null;
        });
        log.info("Broker externo {}: topico, suscripciones, cola de reintegros y DLQ listos", url);
        corriendo = true;
    }

    private static void crearDireccion(ClientSession s, String nombre, RoutingType tipo) throws Exception {
        if (!s.addressQuery(SimpleString.of(nombre)).isExists()) s.createAddress(SimpleString.of(nombre), EnumSet.of(tipo), false);
    }

    private static void crearCola(ClientSession s, String nombre, String direccion, RoutingType tipo) throws Exception {
        if (!s.queueQuery(SimpleString.of(nombre)).isExists())
            s.createQueue(QueueConfiguration.of(nombre).setAddress(direccion).setRoutingType(tipo).setDurable(true));
    }

    // ---------------------------------------------------------------- consultas para el panel

    /** Mensajes pendientes, recibidos, consumidos y consumidores de una cola, en una sola conexion. */
    public long[] estadoCola(String cola) {
        String recurso = ResourceNames.QUEUE + cola;
        return conSesion(s -> new long[] { numero(leer(s, recurso, "messageCount")), numero(leer(s, recurso, "messagesAdded")),
            numero(leer(s, recurso, "messagesAcknowledged")), numero(leer(s, recurso, "consumerCount")) });
    }

    private static long numero(Object valor) { return valor instanceof Number n ? n.longValue() : 0; }

    private static Object leer(ClientSession s, String recurso, String atributo) throws Exception {
        var m = s.createMessage(false);
        ManagementHelper.putAttribute(m, recurso, atributo);
        return responder(s, m, atributo);
    }

    /** Valor de un atributo de administracion (por ejemplo, messageCount de una cola). */
    public Object atributo(String recurso, String atributo) {
        return conSesion(s -> leer(s, recurso, atributo));
    }

    /** Ejecuta una operacion de administracion (por ejemplo, retryMessages sobre una cola). */
    public Object operacion(String recurso, String nombre, Object... parametros) {
        return conSesion(s -> invocar(s, recurso, nombre, parametros));
    }

    private static Object invocar(ClientSession s, String recurso, String nombre, Object... parametros) throws Exception {
        var m = s.createMessage(false);
        ManagementHelper.putOperationInvocation(m, recurso, nombre, parametros);
        return responder(s, m, nombre);
    }

    private static Object responder(ClientSession s, org.apache.activemq.artemis.api.core.client.ClientMessage pedido, String que) throws Exception {
        var requestor = new ClientRequestor(s, DIRECCION_ADMINISTRACION);
        try {
            var respuesta = requestor.request(pedido, ESPERA_RESPUESTA_MS);
            if (respuesta == null) throw new IllegalStateException("El broker no respondio a " + que);
            if (!ManagementHelper.hasOperationSucceeded(respuesta))
                throw new IllegalStateException("El broker rechazo " + que + ": " + ManagementHelper.getResult(respuesta));
            return ManagementHelper.getResult(respuesta);
        } finally {
            requestor.close();
        }
    }

    // ---------------------------------------------------------------- conexion

    private interface Accion<T> { T ejecutar(ClientSession sesion) throws Exception; }

    /** Abre una sesion corta con el broker, ejecuta la accion y la cierra. */
    private <T> T conSesion(Accion<T> accion) {
        // Esperas cortas: si el broker esta apagado o arrancando, el panel responde enseguida en lugar de colgarse
        try (var locator = ActiveMQClient.createServerLocator(url).setCallTimeout(3000).setCallFailoverTimeout(3000)
                 .setInitialConnectAttempts(1).setReconnectAttempts(0);
             var fabrica = locator.createSessionFactory();
             var sesion = fabrica.createSession(usuario, clave, false, true, true, false, 1)) {
            sesion.start();
            return accion.ejecutar(sesion);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo hablar con el broker " + url + ": " + e.getMessage(), e);
        }
    }
}
