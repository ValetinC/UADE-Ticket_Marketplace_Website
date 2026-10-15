package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.business.correo.ServicioCorreo;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.messaging.eventos.CompraRealizada;
import com.ticketpass.messaging.eventos.SuscripcionActivada;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Component;

/**
 * Tercer consumidor del topico: envia los correos que no tienen que demorar la respuesta al usuario.
 * CompraRealizada: el correo con las entradas (QR de cada una, datos del evento y ubicacion).
 * SuscripcionActivada: la confirmacion de los temas a los que se suscribio. Si el servidor de correo no responde, la excepcion
 * revierte la sesion JMS y Artemis reintenta (5s, 10s, 20s, 40s) antes de mandar el mensaje a la DLQ.
 */
@Component
public class CorreoWorker {
    private static final Logger log = LoggerFactory.getLogger(CorreoWorker.class);
    private final VentaRepository ventas;
    private final ServicioCorreo correo;
    private final ObjectMapper json;

    public CorreoWorker(VentaRepository ventas, ServicioCorreo correo, ObjectMapper json) {
        this.ventas = ventas;
        this.correo = correo;
        this.json = json;
    }

    @JmsListener(destination = MessagingConfig.COLA_CORREOS)
    public void procesar(String payload, @Header("tipo") String tipo) throws JsonProcessingException {
        if (CompraRealizada.TIPO.equals(tipo)) enviarCompra(json.readValue(payload, CompraRealizada.class));
        else if (SuscripcionActivada.TIPO.equals(tipo)) confirmarSuscripcion(json.readValue(payload, SuscripcionActivada.class));
    }

    private void confirmarSuscripcion(SuscripcionActivada suscripcion) {
        try {
            correo.enviarConfirmacionSuscripcion(suscripcion.email(), suscripcion.nombre(), suscripcion.temas());
            log.info("Confirmacion de suscripcion enviada a {}", suscripcion.email());
        } catch (MailException e) {
            log.warn("No se pudo confirmar la suscripcion de {}; se reintentara: {}", suscripcion.email(), e.getMessage());
            throw e;
        }
    }

    private void enviarCompra(CompraRealizada compra) {
        var venta = ventas.findById(compra.compraId());
        if (venta.isEmpty()) {
            log.error("No existe la compra #{}; no se envia el correo", compra.compraId());
            return;
        }
        try {
            correo.enviarCompra(venta.get());
            log.info("Correo de la compra #{} enviado a {}", compra.compraId(), compra.email());
        } catch (MailException e) {
            log.warn("No se pudo enviar el correo de la compra #{}; se reintentara: {}", compra.compraId(), e.getMessage());
            throw e;
        }
    }
}
