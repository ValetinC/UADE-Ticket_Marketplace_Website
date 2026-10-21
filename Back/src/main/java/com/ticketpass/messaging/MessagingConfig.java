package com.ticketpass.messaging;

import org.apache.activemq.artemis.api.core.QueueConfiguration;
import org.apache.activemq.artemis.api.core.RoutingType;
import org.apache.activemq.artemis.api.core.SimpleString;
import org.apache.activemq.artemis.core.config.CoreAddressConfiguration;
import org.apache.activemq.artemis.core.settings.impl.AddressSettings;
import org.springframework.boot.autoconfigure.jms.artemis.ArtemisConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Topologia del broker embebido: un topico (direccion MULTICAST) con una cola durable por consumidor.
 * Cada consumidor recibe su propia copia de cada evento; agregar uno nuevo es agregar una cola, sin tocar el productor.
 */
@Configuration
@EnableScheduling
public class MessagingConfig {
    public static final String TOPICO_EVENTOS = "ticketpass.eventos";
    public static final String SUSCRIPCION_NOTIFICACIONES = "notificaciones";
    public static final String SUSCRIPCION_AUDITORIA = "auditoria";
    public static final String SUSCRIPCION_CORREOS = "correos";
    public static final String SUSCRIPCION_BANDEJA = "bandeja";
    // Fully Qualified Queue Name: direccion::cola
    public static final String COLA_NOTIFICACIONES = TOPICO_EVENTOS + "::" + SUSCRIPCION_NOTIFICACIONES;
    public static final String COLA_AUDITORIA = TOPICO_EVENTOS + "::" + SUSCRIPCION_AUDITORIA;
    public static final String COLA_CORREOS = TOPICO_EVENTOS + "::" + SUSCRIPCION_CORREOS;
    public static final String COLA_BANDEJA = TOPICO_EVENTOS + "::" + SUSCRIPCION_BANDEJA;
    /** Cola punto a punto (ANYCAST): cada reintegro lo procesa un solo consumidor, una sola vez. */
    public static final String COLA_REINTEGROS = "ticketpass.reintegros";

    @Bean
    ArtemisConfigurationCustomizer topologiaEventos() {
        return config -> {
            config.addAddressConfiguration(new CoreAddressConfiguration()
                .setName(TOPICO_EVENTOS)
                .addRoutingType(RoutingType.MULTICAST)
                .addQueueConfiguration(suscripcion(SUSCRIPCION_NOTIFICACIONES))
                .addQueueConfiguration(suscripcion(SUSCRIPCION_AUDITORIA))
                .addQueueConfiguration(suscripcion(SUSCRIPCION_CORREOS))
                .addQueueConfiguration(suscripcion(SUSCRIPCION_BANDEJA)));

            config.addAddressConfiguration(new CoreAddressConfiguration()
                .setName(COLA_REINTEGROS)
                .addRoutingType(RoutingType.ANYCAST)
                .addQueueConfiguration(QueueConfiguration.of(COLA_REINTEGROS).setAddress(COLA_REINTEGROS).setRoutingType(RoutingType.ANYCAST).setDurable(true)));
            config.addAddressSetting(COLA_REINTEGROS, reintentos());

            // Si un consumidor falla (ej. SOAP o servidor de correo caido) el mensaje se reintenta: 5s, 10s, 20s, 40s; luego va a la DLQ.
            config.addAddressSetting(TOPICO_EVENTOS, reintentos());
        };
    }

    private static AddressSettings reintentos() {
        return new AddressSettings()
            .setRedeliveryDelay(5000)
            .setRedeliveryMultiplier(2.0)
            .setMaxDeliveryAttempts(5)
            .setDeadLetterAddress(SimpleString.of("DLQ"))
            .setAutoCreateDeadLetterResources(true);
    }

    private static QueueConfiguration suscripcion(String nombre) {
        return QueueConfiguration.of(nombre).setAddress(TOPICO_EVENTOS).setRoutingType(RoutingType.MULTICAST).setDurable(true);
    }
}
