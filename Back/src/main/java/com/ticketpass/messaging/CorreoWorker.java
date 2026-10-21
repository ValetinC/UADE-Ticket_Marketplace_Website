package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.business.correo.ServicioCorreo;
import com.ticketpass.data.entity.FalloConsumo;
import com.ticketpass.data.repository.FalloConsumoRepository;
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
 * SuscripcionActivada: la confirmacion de los temas a los que se suscribio.
 * AvisoCambioEvento: el aviso de suspension, reprogramacion o cancelacion (uno por compra).
 * CorreoManual: un correo que el admin escribio desde el panel (uno por destinatario).
 * ReintegroRealizado: la confirmacion de que se devolvio el dinero. Si el servidor de correo no responde, la excepcion
 * revierte la sesion JMS y Artemis reintenta (5s, 10s, 20s, 40s) antes de mandar el mensaje a la DLQ.
 */
@Component
public class CorreoWorker {
    private static final Logger log = LoggerFactory.getLogger(CorreoWorker.class);
    private final VentaRepository ventas;
    private final ServicioCorreo correo;
    private final ObjectMapper json;
    private final FalloConsumoRepository fallos;
    private final com.ticketpass.data.repository.EnvioManualRepository enviosManuales;

    public CorreoWorker(VentaRepository ventas, ServicioCorreo correo, ObjectMapper json, FalloConsumoRepository fallos,
                        com.ticketpass.data.repository.EnvioManualRepository enviosManuales) {
        this.enviosManuales = enviosManuales;
        this.ventas = ventas;
        this.correo = correo;
        this.json = json;
        this.fallos = fallos;
    }

    @JmsListener(destination = MessagingConfig.COLA_CORREOS)
    public void procesar(String payload, @Header("tipo") String tipo, @Header(name = "outboxId", required = false) Long outboxId) throws JsonProcessingException {
        try {
            if (CompraRealizada.TIPO.equals(tipo)) enviarCompra(json.readValue(payload, CompraRealizada.class));
            else if (SuscripcionActivada.TIPO.equals(tipo)) confirmarSuscripcion(json.readValue(payload, SuscripcionActivada.class));
            else if (com.ticketpass.messaging.eventos.AvisoCambioEvento.TIPO.equals(tipo)) correo.enviarAvisoCambio(json.readValue(payload, com.ticketpass.messaging.eventos.AvisoCambioEvento.class));
            else if (com.ticketpass.messaging.eventos.ReintegroRealizado.TIPO.equals(tipo)) correo.enviarReintegro(json.readValue(payload, com.ticketpass.messaging.eventos.ReintegroRealizado.class));
            else if (com.ticketpass.messaging.eventos.CorreoManual.TIPO.equals(tipo)) {
                var manual = json.readValue(payload, com.ticketpass.messaging.eventos.CorreoManual.class);
                correo.enviarManual(manual);
                enviosManuales.sumarEnviado(manual.envioId());
            }
        } catch (MailException e) {
            // Queda registrado el motivo para el panel; la excepcion sigue para que Artemis reintente
            fallos.save(new FalloConsumo(outboxId, MessagingConfig.SUSCRIPCION_CORREOS, tipo, motivo(e)));
            throw e;
        }
    }

    /** Motivo legible para el panel; las causas mas comunes se explican, el resto se muestra tal cual. */
    static String motivo(Throwable e) {
        var tecnico = causaRaiz(e);
        if (e instanceof org.springframework.mail.MailAuthenticationException || tecnico.contains("535"))
            return "El servidor de correo rechazó el usuario o la contraseña (revisá correo.properties). Detalle: " + tecnico;
        if (tecnico.contains("Connection refused") || tecnico.contains("Couldn't connect") || tecnico.contains("UnknownHost"))
            return "No se pudo conectar con el servidor de correo: está apagado o la dirección es incorrecta. Detalle: " + tecnico;
        if (tecnico.toLowerCase().contains("timed out") || tecnico.toLowerCase().contains("timeout"))
            return "El servidor de correo no respondió a tiempo. Detalle: " + tecnico;
        return tecnico;
    }

    /** El mensaje mas especifico de la cadena de causas (por ejemplo, "535 Username and Password not accepted"). */
    static String causaRaiz(Throwable e) {
        Throwable raiz = e;
        while (raiz.getCause() != null && raiz.getCause() != raiz) raiz = raiz.getCause();
        var texto = raiz.getMessage() != null ? raiz.getMessage() : e.getMessage();
        return texto == null ? e.getClass().getSimpleName() : texto.strip();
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
