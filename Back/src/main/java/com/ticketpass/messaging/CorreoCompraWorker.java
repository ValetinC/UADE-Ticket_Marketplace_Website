package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.business.correo.ServicioCorreo;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.messaging.eventos.CompraRealizada;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.mail.MailException;
import org.springframework.stereotype.Component;

/**
 * Tercer consumidor del topico: ante cada CompraRealizada envia al comprador el correo con sus entradas
 * (QR de cada una, datos del evento y ubicacion). Si el servidor de correo no responde, la excepcion
 * revierte la sesion JMS y Artemis reintenta (5s, 10s, 20s, 40s) antes de mandar el mensaje a la DLQ.
 */
@Component
public class CorreoCompraWorker {
    private static final Logger log = LoggerFactory.getLogger(CorreoCompraWorker.class);
    private final VentaRepository ventas;
    private final ServicioCorreo correo;
    private final ObjectMapper json;

    public CorreoCompraWorker(VentaRepository ventas, ServicioCorreo correo, ObjectMapper json) {
        this.ventas = ventas;
        this.correo = correo;
        this.json = json;
    }

    @JmsListener(destination = MessagingConfig.COLA_CORREOS)
    public void procesar(String payload, @Header("tipo") String tipo) throws JsonProcessingException {
        if (!CompraRealizada.TIPO.equals(tipo)) return;

        var compra = json.readValue(payload, CompraRealizada.class);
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
