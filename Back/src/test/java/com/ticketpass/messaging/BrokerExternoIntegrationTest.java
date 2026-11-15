package com.ticketpass.messaging;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import org.apache.activemq.artemis.api.core.management.ResourceNames;
import org.apache.activemq.artemis.jms.client.ActiveMQTopic;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jms.core.JmsTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Integracion con un broker Artemis real en un contenedor (Testcontainers), la misma imagen que docker-compose.yml.
 * Se saltea si la maquina no tiene Docker.
 */
@Testcontainers(disabledWithoutDocker = true)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS) // cierra el backend antes de apagar el contenedor
@SpringBootTest(properties = {
    "spring.datasource.url=jdbc:h2:mem:ticketpass-broker-test;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
    "spring.jpa.hibernate.ddl-auto=create-drop",
    "spring.h2.console.enabled=false",
    "logging.level.org.springframework.security=WARN"
})
class BrokerExternoIntegrationTest {
    @Container
    static final GenericContainer<?> ARTEMIS = new GenericContainer<>("apache/activemq-artemis:2.37.0")
        .withEnv("ARTEMIS_USER", "artemis")
        .withEnv("ARTEMIS_PASSWORD", "artemis")
        .withExposedPorts(61616)
        .waitingFor(Wait.forLogMessage(".*AMQ221007.*", 1).withStartupTimeout(Duration.ofMinutes(2)));

    @DynamicPropertySource
    static void broker(DynamicPropertyRegistry registro) {
        registro.add("spring.artemis.mode", () -> "native");
        registro.add("spring.artemis.embedded.enabled", () -> "false");
        registro.add("spring.artemis.broker-url", () -> "tcp://" + ARTEMIS.getHost() + ":" + ARTEMIS.getMappedPort(61616));
        registro.add("spring.artemis.user", () -> "artemis");
        registro.add("spring.artemis.password", () -> "artemis");
    }

    @Autowired MonitorBroker monitor;
    @Autowired BrokerExterno broker;
    @Autowired JmsTemplate jms;

    @Test
    void alArrancarCreaLasColasYCadaUnaTieneSuConsumidor() {
        var colas = monitor.colas();
        assertEquals(5, colas.size());
        colas.forEach(c -> assertTrue(c.consumidores() >= 1, c.nombre() + " no tiene consumidor"));
    }

    @Test
    void elTopicoQuedaConLaReglaDeReintentosYDlq() {
        String reglas = String.valueOf(broker.operacion(ResourceNames.BROKER, "getAddressSettingsAsJSON", MessagingConfig.TOPICO_EVENTOS));
        assertTrue(reglas.contains("\"maxDeliveryAttempts\":5"), reglas);
        assertTrue(reglas.contains("\"redeliveryDelay\":5000"), reglas);
        assertTrue(reglas.contains("\"deadLetterAddress\":\"DLQ\""), reglas);
    }

    @Test
    void unEventoDelTopicoLlegaALasCuatroSuscripciones() throws InterruptedException {
        Map<String, Long> antes = recibidosPorSuscripcion();
        // Un tipo que ningun consumidor procesa: todos lo reciben y lo descartan sin efectos
        jms.send(new ActiveMQTopic(MessagingConfig.TOPICO_EVENTOS), sesion -> {
            var mensaje = sesion.createTextMessage("{}");
            mensaje.setStringProperty("tipo", "PruebaDeIntegracion");
            return mensaje;
        });
        Map<String, Long> despues = recibidosPorSuscripcion();
        for (int i = 0; i < 50 && !llegoATodas(antes, despues); i++) {
            Thread.sleep(200);
            despues = recibidosPorSuscripcion();
        }
        for (String s : MessagingConfig.SUSCRIPCIONES)
            assertEquals(antes.get(s) + 1, despues.get(s), "la suscripcion " + s + " no recibio el evento");
    }

    private static boolean llegoATodas(Map<String, Long> antes, Map<String, Long> despues) {
        return MessagingConfig.SUSCRIPCIONES.stream().allMatch(s -> despues.get(s) > antes.get(s));
    }

    private Map<String, Long> recibidosPorSuscripcion() {
        var mapa = new HashMap<String, Long>();
        for (String s : MessagingConfig.SUSCRIPCIONES) mapa.put(s, broker.estadoCola(s)[1]);
        return mapa;
    }
}
