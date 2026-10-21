package com.ticketpass.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ticketpass.business.services.ServicioBandeja;
import com.ticketpass.messaging.eventos.AvisoCambioEvento;
import com.ticketpass.messaging.eventos.CompraRealizada;
import com.ticketpass.messaging.eventos.CorreoManual;
import com.ticketpass.messaging.eventos.ReintegroRealizado;
import com.ticketpass.messaging.eventos.SuscripcionActivada;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.jms.annotation.JmsListener;
import org.springframework.messaging.handler.annotation.Header;
import org.springframework.stereotype.Component;

/**
 * Cuarto consumidor del topico: convierte los eventos de negocio en notificaciones de la campanita de cada usuario.
 * La clave es el id del outbox, asi una entrega repetida no duplica la notificacion. Agregarlo no cambio a los
 * productores: es una suscripcion mas del topico.
 */
@Component
public class NotificacionesWorker {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("d/M");
    private final ServicioBandeja notificaciones;
    private final ObjectMapper json;

    public NotificacionesWorker(ServicioBandeja notificaciones, ObjectMapper json) { this.notificaciones = notificaciones; this.json = json; }

    @JmsListener(destination = MessagingConfig.COLA_BANDEJA)
    public void procesar(String payload, @Header("tipo") String tipo, @Header(name = "outboxId", required = false) Long outboxId) throws JsonProcessingException {
        String clave = outboxId == null ? null : "outbox:" + outboxId;
        switch (tipo) {
            case CompraRealizada.TIPO -> {
                var c = json.readValue(payload, CompraRealizada.class);
                notificaciones.crear(c.usuarioId(), "compra", "¡Compra confirmada!",
                    (c.cantidad() == 1 ? "Tu entrada" : "Tus " + c.cantidad() + " entradas") + " para " + c.evento() + " (" + c.sector() + ") ya "
                        + (c.cantidad() == 1 ? "está" : "están") + " en Mis Tickets. Te mandamos el QR por correo.", "mis-tickets", clave);
            }
            case AvisoCambioEvento.TIPO -> {
                var a = json.readValue(payload, AvisoCambioEvento.class);
                String titulo, mensaje;
                switch (a.cambio()) {
                    case "REPROGRAMADO" -> { titulo = a.evento() + " tiene fecha nueva";
                        mensaje = "Pasa al " + a.fechaNueva().format(FECHA) + " a las " + a.horaNueva() + " h. Tus entradas siguen siendo válidas."; }
                    case "CANCELADO" -> { titulo = a.evento() + " fue cancelado";
                        mensaje = "Te devolvemos " + pesos(a.total()) + " automáticamente. Te avisamos cuando se acredite."; }
                    default -> { titulo = a.evento() + " fue suspendido";
                        mensaje = "La fecha queda a confirmar. Tus entradas siguen siendo válidas" + (a.motivo() == null || a.motivo().isBlank() ? "." : ". Motivo: " + a.motivo()); }
                }
                notificaciones.crearPorEmail(a.email(), "evento", titulo, mensaje, "mis-tickets", clave);
            }
            case ReintegroRealizado.TIPO -> {
                var r = json.readValue(payload, ReintegroRealizado.class);
                notificaciones.crearPorEmail(r.email(), "devolucion", "Reintegro realizado",
                    "Te devolvimos " + pesos(r.total()) + " de tu compra para " + r.evento() + ". Puede tardar unos días en verse en " + medio(r.metodoPago()) + ".", "devoluciones", clave);
            }
            case SuscripcionActivada.TIPO -> {
                var s = json.readValue(payload, SuscripcionActivada.class);
                notificaciones.crear(s.usuarioId(), "cuenta", "Suscripción activada", "Vas a recibir correos de " + String.join(", ", s.temas()) + ".", "perfil", clave);
            }
            case CorreoManual.TIPO -> {
                var m = json.readValue(payload, CorreoManual.class);
                String texto = m.mensaje().replaceAll("\\s+", " ").strip();
                notificaciones.crearPorEmail(m.email(), "promo", m.asunto(), texto.length() > 160 ? texto.substring(0, 160) + "…" : texto, null, clave);
            }
            default -> { /* los demas eventos no generan notificacion */ }
        }
    }

    private static String medio(String metodo) {
        return switch (metodo == null ? "" : metodo) {
            case "mercadopago" -> "tu cuenta de Mercado Pago";
            case "tarjeta" -> "tu tarjeta";
            case "creditos" -> "tus créditos de TicketPass";
            case "transferencia" -> "tu cuenta bancaria";
            default -> "tu medio de pago";
        };
    }

    private static String pesos(java.math.BigDecimal monto) {
        var f = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("es-AR"));
        f.setMaximumFractionDigits(0);
        return f.format(monto);
    }
}
