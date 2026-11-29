package com.ticketpass.business.correo;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.entity.Venta;
import jakarta.mail.MessagingException;
import java.math.BigDecimal;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.beans.factory.annotation.Autowired;
import jakarta.annotation.PostConstruct;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import static org.springframework.web.util.HtmlUtils.htmlEscape;

/**
 * Arma y envia los correos de TicketPass. El servidor SMTP se configura en application.properties:
 * por defecto Mailpit (bandeja de prueba local) y, con variables de entorno, Gmail u otro proveedor real.
 * Los errores de envio se propagan (MailException) para que quien llama decida si reintentar.
 */
@Service
public class ServicioCorreo {
    private static final Locale ES_AR = Locale.forLanguageTag("es-AR");
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM 'de' yyyy", ES_AR);
    private static final Map<String, String> CATEGORIAS = Map.of("concert", "Concierto", "sports", "Deporte", "theater", "Teatro", "festival", "Festival");
    // Colores de la marca (los clientes de correo no entienden variables CSS)
    private static final String ROSA = "#db3c8a", ACENTO = "#bb2275", FONDO = "#fff8f6", SUPERFICIE = "#fce5df", LINEA = "#f2c6ba", TEXTO = "#00522d", TEXTO_2 = "#2b6449";
    private static final String DISPLAY = "font-family:Anton,Impact,'Arial Narrow',sans-serif;text-transform:uppercase;letter-spacing:0.5px;";

    private final JavaMailSender mail;
    private final String remitente;
    private final String urlSitio;

    public ServicioCorreo(JavaMailSender mail, @Value("${app.mail.remitente}") String remitente, @Value("${app.mail.url-sitio}") String urlSitio) {
        this.mail = mail;
        this.remitente = remitente;
        this.urlSitio = urlSitio;
    }

    public void enviarCodigoVerificacion(Usuario usuario, String codigo, int minutosValidez) {
        var cuerpo = titulo("Validá tu correo")
            + parrafo("Hola " + htmlEscape(usuario.getNombre()) + ", este es tu código para terminar de crear tu cuenta en TicketPass:")
            + "<p style=\"margin:28px 0;text-align:center;\"><span style=\"" + DISPLAY + "display:inline-block;font-size:44px;letter-spacing:10px;color:" + ROSA
            + ";background:" + SUPERFICIE + ";padding:16px 24px;border-radius:12px;\">" + codigo + "</span></p>"
            + parrafo("Vence en " + minutosValidez + " minutos. Si no fuiste vos, ignorá este correo: la cuenta no se activa sin el código.");
        var texto = "Tu código de TicketPass es " + codigo + ". Vence en " + minutosValidez + " minutos.";
        enviar(usuario.getEmail(), codigo + " es tu código de TicketPass", "Tu código vence en " + minutosValidez + " minutos", cuerpo, texto, List.of());
    }

    /** Confirmacion de compra: datos del evento, ubicacion con mapa, detalle del pago y un QR por entrada. */
    public void enviarCompra(Venta venta) {
        Evento ev = venta.getEvento();
        String sector = venta.getSector() == null ? "General" : venta.getSector();
        var asientos = venta.getAsientos();
        var mapa = "https://www.google.com/maps/search/?api=1&query=" + URLEncoder.encode(ev.getVenue() + ", " + ev.getCiudad(), StandardCharsets.UTF_8);
        String fecha = capitalizar(ev.getFecha().format(FECHA));

        var qrs = new ArrayList<Adjunto>();
        var entradas = new StringBuilder();
        for (int i = 0; i < venta.getCantidad(); i++) {
            int numero = i + 1;
            String asiento = i < asientos.size() ? asientos.get(i) : null;
            String codigo = "TP-" + venta.getId() + "-" + numero;
            // Mismo contenido que el QR de "Mis Tickets" en la web
            String valorQr = "TICKETPASS|" + codigo + "|evento=" + ev.getId() + "|sector=" + sector + "|asiento=" + (asiento == null ? "" : asiento) + "|ref=" + venta.getReferenciaPago();
            String cid = "qr-" + numero;
            qrs.add(new Adjunto(cid, CodigoQr.png(valorQr, 360)));
            String detalle = htmlEscape(sector) + (asiento == null ? "" : "<br>" + htmlEscape(describirAsiento(asiento)));
            entradas.append("<td style=\"padding:8px;vertical-align:top;width:50%;\"><table role=\"presentation\" width=\"100%\" style=\"background:#ffffff;border:2px solid ").append(LINEA)
                .append(";border-radius:14px;\"><tr><td style=\"padding:16px;text-align:center;\">")
                .append("<img src=\"cid:").append(cid).append("\" width=\"180\" height=\"180\" alt=\"Código QR de la entrada ").append(numero).append("\" style=\"display:block;margin:0 auto;\">")
                .append("<p style=\"margin:10px 0 0;font-size:13px;color:").append(TEXTO_2).append(";\">Entrada ").append(numero).append(" de ").append(venta.getCantidad()).append("</p>")
                .append("<p style=\"margin:2px 0 0;font-size:15px;font-weight:bold;color:").append(TEXTO).append(";\">").append(detalle).append("</p>")
                .append("<p style=\"margin:4px 0 0;font-size:12px;color:").append(ACENTO).append(";font-family:monospace;\">").append(codigo).append("</p>")
                .append("</td></tr></table></td>");
            if (numero % 2 == 0 && numero < venta.getCantidad()) entradas.append("</tr><tr>");
        }
        if (venta.getCantidad() % 2 == 1 && venta.getCantidad() > 1) entradas.append("<td style=\"width:50%;\"></td>");

        var cuerpo = titulo("¡Tus entradas!")
            + parrafo("Confirmamos tu compra para <strong>" + htmlEscape(ev.getTitulo()) + "</strong>. Mostrá el QR de cada entrada en el acceso; también los tenés en <strong>Mis Tickets</strong>.")
            + subtitulo("El evento")
            + tabla(List.of(
                fila("Evento", htmlEscape(ev.getTitulo())),
                fila(etiquetaArtistas(ev.getCategoria()), htmlEscape(ev.getArtista())),
                fila("Categoría", CATEGORIAS.getOrDefault(ev.getCategoria(), htmlEscape(ev.getCategoria()))),
                fila("Fecha", fecha + " · " + htmlEscape(ev.getHora()) + " h")))
            + (ev.getDescripcion() == null || ev.getDescripcion().isBlank() ? "" : parrafo(htmlEscape(ev.getDescripcion())))
            + subtitulo("Ubicación")
            + parrafo("<strong>" + htmlEscape(ev.getVenue()) + "</strong><br>" + htmlEscape(ev.getCiudad()))
            + boton("Cómo llegar", mapa)
            + subtitulo(venta.getCantidad() == 1 ? "Tu entrada" : "Tus " + venta.getCantidad() + " entradas")
            + "<table role=\"presentation\" width=\"100%\" style=\"border-collapse:collapse;margin:0 -8px;\"><tr>" + entradas + "</tr></table>"
            + subtitulo("Detalle del pago")
            + tabla(List.of(
                fila(venta.getCantidad() + " × " + htmlEscape(sector), pesos(venta.getPrecioUnitario() == null ? null : venta.getPrecioUnitario().multiply(BigDecimal.valueOf(venta.getCantidad())))),
                fila("Cargo por servicio", pesos(venta.getCargoServicio())),
                fila("<strong>Total</strong>", "<strong>" + pesos(venta.getTotal()) + "</strong>"),
                fila("Medio de pago", htmlEscape(capitalizar(venta.getMetodoPago()))),
                fila("Compra", "#" + venta.getId() + " · Ref. " + htmlEscape(venta.getReferenciaPago()))))
            + boton("Ver Mis Tickets", urlSitio + "/?ver=mis-tickets");

        var texto = "Compra confirmada: " + venta.getCantidad() + " entrada(s) para " + ev.getTitulo() + " (" + sector + "), " + fecha + " " + ev.getHora()
            + " h en " + ev.getVenue() + ", " + ev.getCiudad() + ". Total " + pesos(venta.getTotal()) + ". Referencia " + venta.getReferenciaPago() + ". Cómo llegar: " + mapa;
        enviar(venta.getUsuario().getEmail(), "Tus entradas para " + ev.getTitulo(), fecha + " · " + ev.getVenue(), cuerpo, texto, qrs);
    }

    /** Aviso al comprador: su evento se suspendio, se reprogramo o se cancelo. */
    public void enviarAvisoCambio(com.ticketpass.messaging.eventos.AvisoCambioEvento a) {
        String evento = htmlEscape(a.evento());
        String fechaAnterior = a.fechaAnterior() == null ? "" : capitalizar(a.fechaAnterior().format(FECHA)) + " · " + htmlEscape(a.horaAnterior()) + " h";
        String entradas = a.cantidad() == 1 ? "tu entrada" : "tus " + a.cantidad() + " entradas";
        String motivo = a.motivo() == null || a.motivo().isBlank() ? "" : parrafo("<strong>Motivo:</strong> " + htmlEscape(a.motivo()));
        String asunto, pre, cuerpo, texto;
        switch (a.cambio()) {
            case "REPROGRAMADO" -> {
                String fechaNueva = capitalizar(a.fechaNueva().format(FECHA)) + " · " + htmlEscape(a.horaNueva()) + " h";
                asunto = a.evento() + " tiene fecha nueva";
                pre = "Nueva fecha: " + fechaNueva;
                cuerpo = titulo("Nueva fecha") + parrafo("Hola " + htmlEscape(a.nombre()) + ", <strong>" + evento + "</strong> se reprogramó.")
                    + tabla(List.of(fila("Fecha anterior", "<span style=\"text-decoration:line-through;\">" + fechaAnterior + "</span>"), fila("<strong>Nueva fecha</strong>", "<strong>" + fechaNueva + "</strong>")))
                    + parrafo(capitalizar(entradas) + " " + (a.cantidad() == 1 ? "sigue siendo válida" : "siguen siendo válidas") + " para la nueva fecha: no tenés que hacer nada.")
                    + parrafo("Si no podés ir, podés pedir el reintegro de " + pesos(a.total()) + " desde <strong>Mis Tickets</strong>.") + boton("Ver Mis Tickets", urlSitio + "/?ver=mis-tickets");
                texto = a.evento() + " se reprogramó para el " + fechaNueva + ". Tus entradas siguen siendo válidas. Si no podés ir, pedí el reintegro desde Mis Tickets.";
            }
            case "CANCELADO" -> {
                asunto = a.evento() + " fue cancelado: te devolvemos tu dinero";
                pre = "Reintegro automático de " + pesos(a.total());
                cuerpo = titulo("Evento cancelado") + parrafo("Hola " + htmlEscape(a.nombre()) + ", lamentamos avisarte que <strong>" + evento + "</strong> (" + fechaAnterior + ") fue cancelado.") + motivo
                    + parrafo("Ya iniciamos el <strong>reintegro automático de " + pesos(a.total()) + "</strong> por el mismo medio de pago. Te avisamos por mail cuando esté hecho.")
                    + boton("Ver Mis Tickets", urlSitio + "/?ver=mis-tickets");
                texto = a.evento() + " fue cancelado. Ya iniciamos el reintegro automático de " + pesos(a.total()) + " por el mismo medio de pago.";
            }
            default -> {
                asunto = a.evento() + " está suspendido";
                pre = "Tus entradas siguen siendo válidas";
                cuerpo = titulo("Evento suspendido") + parrafo("Hola " + htmlEscape(a.nombre()) + ", <strong>" + evento + "</strong> (" + fechaAnterior + ") se suspendió y la nueva fecha está a confirmar.") + motivo
                    + parrafo(capitalizar(entradas) + " " + (a.cantidad() == 1 ? "sigue siendo válida" : "siguen siendo válidas") + " para la nueva fecha. Te avisamos por mail apenas se confirme.")
                    + parrafo("Si preferís, podés pedir el reintegro de " + pesos(a.total()) + " desde <strong>Mis Tickets</strong>.") + boton("Ver Mis Tickets", urlSitio + "/?ver=mis-tickets");
                texto = a.evento() + " se suspendió. Tus entradas siguen siendo válidas para la nueva fecha; si preferís, pedí el reintegro desde Mis Tickets.";
            }
        }
        enviar(a.email(), asunto, pre, cuerpo, texto, List.of());
    }

    public void enviarReintegro(com.ticketpass.messaging.eventos.ReintegroRealizado r) {
        var cuerpo = titulo("Te devolvimos tu dinero")
            + parrafo("Hola " + htmlEscape(r.nombre()) + ", ya hicimos el reintegro de tu compra para <strong>" + htmlEscape(r.evento()) + "</strong>.")
            + tabla(List.of(fila("Importe", "<strong>" + pesos(r.total()) + "</strong>"), fila("Medio de pago", htmlEscape(capitalizar(r.metodoPago()))),
                fila("Compra", "#" + r.ventaId()), fila("Referencia del reintegro", htmlEscape(r.referencia()))))
            + parrafo("Según tu banco o billetera, puede tardar unos días hábiles en verse. Las entradas de esa compra quedaron anuladas.");
        enviar(r.email(), "Reintegro de " + pesos(r.total()) + " realizado", "Compra #" + r.ventaId() + " · " + r.evento(), cuerpo,
            "Te devolvimos " + pesos(r.total()) + " de la compra #" + r.ventaId() + " (" + r.evento() + "). Referencia: " + r.referencia(), List.of());
    }

    public void enviarConfirmacionSuscripcion(String email, String nombre, List<String> temas) {
        String lista = String.join(", ", temas);
        var cuerpo = titulo("Listo, te suscribiste")
            + parrafo("Hola " + htmlEscape(nombre) + ", desde ahora te vamos a escribir a este correo con: <strong>" + htmlEscape(lista) + "</strong>.")
            + parrafo("Podés cambiarlo cuando quieras desde tu perfil en TicketPass.")
            + boton("Ir a TicketPass", urlSitio);
        enviar(email, "Te suscribiste a las novedades de TicketPass", "Vas a recibir " + lista, cuerpo, "Te suscribiste a: " + lista + ". Podés cambiarlo desde tu perfil.", List.of());
    }

    /** Correo escrito por el admin. El texto se escapa: una linea en blanco separa parrafos y un salto simple se respeta. */
    public void enviarManual(com.ticketpass.messaging.eventos.CorreoManual c) {
        var parrafos = new StringBuilder();
        for (var p : c.mensaje().split("\\R\\s*\\R")) parrafos.append(parrafo(htmlEscape(p.strip()).replaceAll("\\R", "<br>")));
        var cuerpo = titulo(htmlEscape(c.asunto()))
            + (c.nombre() != null ? parrafo("Hola " + htmlEscape(c.nombre()) + ",") : "")
            + parrafos
            + (c.textoBoton() != null && c.urlBoton() != null ? boton(htmlEscape(c.textoBoton()), c.urlBoton()) : "")
            + "<p style=\"margin:24px 0 0;font-size:13px;line-height:1.5;color:" + TEXTO_2 + ";\">" + htmlEscape(c.motivo()) + "</p>";
        String texto = (c.nombre() != null ? "Hola " + c.nombre() + ",\n\n" : "") + c.mensaje()
            + (c.urlBoton() != null ? "\n\n" + (c.textoBoton() != null ? c.textoBoton() + ": " : "") + c.urlBoton() : "") + "\n\n" + c.motivo();
        String pre = c.mensaje().replaceAll("\\s+", " ");
        enviar(c.email(), c.asunto(), pre.length() > 110 ? pre.substring(0, 110) + "…" : pre, cuerpo, texto, List.of());
    }

    private record Adjunto(String cid, byte[] png) {}

    private void enviar(String para, String asunto, String preencabezado, String cuerpo, String texto, List<Adjunto> imagenes) {
        var mensaje = mail.createMimeMessage();
        try {
            var helper = new MimeMessageHelper(mensaje, true, "UTF-8");
            helper.setFrom(remitente);
            helper.setTo(para);
            helper.setSubject(asunto);
            helper.setText(texto, plantilla(preencabezado, cuerpo));
            // Las imagenes van incrustadas (cid:), asi se ven sin depender de enlaces externos
            for (var img : imagenes) helper.addInline(img.cid(), new ByteArrayResource(img.png()), "image/png");
        } catch (MessagingException e) {
            throw new MailPreparationException("No se pudo armar el correo", e);
        }
        mail.send(mensaje);
    }

    private String plantilla(String preencabezado, String cuerpo) {
        return "<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width\">"
            + "<link href=\"https://fonts.googleapis.com/css2?family=Anton&display=swap\" rel=\"stylesheet\"></head>"
            + "<body style=\"margin:0;padding:0;background:" + FONDO + ";\">"
            + "<div style=\"display:none;max-height:0;overflow:hidden;\">" + htmlEscape(preencabezado) + "</div>"
            + "<table role=\"presentation\" width=\"100%\" style=\"background:" + FONDO + ";\"><tr><td align=\"center\" style=\"padding:24px 12px;\">"
            + "<table role=\"presentation\" width=\"100%\" style=\"max-width:600px;font-family:Arial,Helvetica,sans-serif;color:" + TEXTO + ";\">"
            // Marca: la entrada rosa con "TP" y la palabra TICKETPASS
            + "<tr><td style=\"padding:0 0 24px;\"><table role=\"presentation\"><tr>"
            + "<td style=\"background:" + ROSA + ";color:" + FONDO + ";" + DISPLAY + "font-size:20px;padding:8px 14px;border-radius:8px;border-right:3px dashed " + FONDO + ";\">TP</td>"
            + "<td style=\"" + DISPLAY + "font-size:26px;color:" + ROSA + ";padding-left:12px;\">TicketPass</td></tr></table></td></tr>"
            + "<tr><td style=\"background:#ffffff;border-radius:20px;padding:32px 28px;border:2px solid " + LINEA + ";\">" + cuerpo + "</td></tr>"
            + "<tr><td style=\"padding:20px 8px;font-size:12px;color:" + TEXTO_2 + ";text-align:center;\">TicketPass · Tus entradas, en un solo lugar.<br>"
            + "Recibís este correo porque tenés una cuenta en TicketPass.</td></tr>"
            + "</table></td></tr></table></body></html>";
    }

    private static String titulo(String texto) { return "<h1 style=\"" + DISPLAY + "font-size:40px;line-height:1;color:" + ROSA + ";margin:0 0 16px;font-weight:normal;\">" + texto + "</h1>"; }
    private static String subtitulo(String texto) { return "<h2 style=\"" + DISPLAY + "font-size:22px;color:" + ROSA + ";margin:28px 0 10px;font-weight:normal;\">" + texto + "</h2>"; }
    private static String parrafo(String html) { return "<p style=\"margin:0 0 12px;font-size:16px;line-height:1.5;\">" + html + "</p>"; }
    private static String boton(String texto, String url) {
        return "<p style=\"margin:16px 0 4px;\"><a href=\"" + htmlEscape(url) + "\" style=\"display:inline-block;background:" + ACENTO + ";color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:10px;\">" + texto + "</a></p>";
    }
    private static String fila(String etiqueta, String valor) {
        return "<tr><td style=\"padding:8px 0;border-bottom:1px solid " + LINEA + ";color:" + TEXTO_2 + ";font-size:14px;\">" + etiqueta
            + "</td><td style=\"padding:8px 0;border-bottom:1px solid " + LINEA + ";text-align:right;font-size:15px;\">" + valor + "</td></tr>";
    }
    private static String tabla(List<String> filas) { return "<table role=\"presentation\" width=\"100%\" style=\"border-collapse:collapse;margin:0 0 12px;\">" + String.join("", filas) + "</table>"; }

    private static String etiquetaArtistas(String categoria) {
        return switch (categoria) { case "festival" -> "Line-up"; case "sports" -> "Partido"; case "theater" -> "Elenco"; default -> "Artista"; };
    }
    /** "platea-baja-C-05" -> "Fila C · Asiento 5" (igual que en la web). */
    static String describirAsiento(String id) {
        var partes = id.split("-");
        if (partes.length < 2) return id;
        return "Fila " + partes[partes.length - 2] + " · Asiento " + Integer.parseInt(partes[partes.length - 1]);
    }
    private static String pesos(BigDecimal monto) {
        if (monto == null) return "-";
        var formato = NumberFormat.getNumberInstance(ES_AR);
        formato.setMaximumFractionDigits(2);
        return "$" + formato.format(monto);
    }
    private static String capitalizar(String s) { return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1); }
}
