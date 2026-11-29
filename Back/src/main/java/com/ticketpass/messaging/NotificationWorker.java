package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.data.entity.FalloConsumo;
import com.ticketpass.data.entity.NotificacionRegistro;
import com.ticketpass.data.repository.FalloConsumoRepository;
import com.ticketpass.data.repository.NotificacionRegistroRepository;
import com.ticketpass.messaging.eventos.CompraRealizada;
import com.ticketpass.notification.NotificacionResponse;
import com.ticketpass.notification.NotificationService;
import jakarta.xml.ws.WebServiceException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/**
 * Consumidor de eventos que dispara notificaciones llamando al servicio SOAP (sincrono).
 * Si el SOAP no responde, la excepcion revierte la sesion JMS y Artemis reintenta el mensaje;
 * la compra ya esta confirmada y no se ve afectada.
 */
@Component
public class NotificationWorker {
    private static final Logger log = LoggerFactory.getLogger(NotificationWorker.class);
    private final NotificationService notificaciones;
    private final ObjectMapper json;
    private final FalloConsumoRepository fallos;
    private final NotificacionRegistroRepository registros;

    public NotificationWorker(@Qualifier("notificationServiceClient") NotificationService notificaciones, ObjectMapper json, FalloConsumoRepository fallos, NotificacionRegistroRepository registros) {
        this.notificaciones = notificaciones;
        this.json = json;
        this.fallos = fallos;
        this.registros = registros;
    }

    @JmsListener(destination = MessagingConfig.COLA_NOTIFICACIONES)
    public void procesar(String payload, @Header("tipo") String tipo, @Header(name = "outboxId", required = false) Long outboxId) throws JsonProcessingException {
        if (!CompraRealizada.TIPO.equals(tipo)) return;

        var compra = json.readValue(payload, CompraRealizada.class);
        var mensaje = "Tu compra #%d de %d entrada(s) para %s (%s) fue confirmada. Total: $%s. Referencia de pago: %s"
            .formatted(compra.compraId(), compra.cantidad(), compra.evento(), compra.sector(), compra.importe().toPlainString(), compra.referenciaPago());

        NotificacionResponse respuesta;
        try { respuesta = notificaciones.enviarNotificacion(compra.email(), "EMAIL", "Compra confirmada", mensaje); }
        catch (WebServiceException e) {
            log.warn("Servicio SOAP de notificaciones no disponible para la compra #{}; el mensaje se reintentara: {}", compra.compraId(), e.getMessage());
            fallos.save(new FalloConsumo(outboxId, MessagingConfig.SUSCRIPCION_NOTIFICACIONES, tipo, "El servicio SOAP de notificaciones no respondió. Detalle: " + CorreoWorker.causaRaiz(e)));
            throw e;
        }
        // Un ERROR del servicio es un problema de datos: reintentar no lo soluciona, se registra y se descarta.
        if (respuesta.esOk()) {
            var registro = registros.save(new NotificacionRegistro(compra.email(), "EMAIL", "Compra confirmada", mensaje));
            log.info("Notificacion {} registrada para la compra #{}", registro.getCodigo(), compra.compraId());
        }
        else log.error("El servicio de notificaciones rechazo la compra #{}: {}", compra.compraId(), respuesta.getMensaje());
    }
}
