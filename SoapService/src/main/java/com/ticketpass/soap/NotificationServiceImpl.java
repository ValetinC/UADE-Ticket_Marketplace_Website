package com.ticketpass.soap;

import jakarta.jws.WebService;
import java.util.UUID;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
@WebService(
    serviceName = "NotificationService",
    portName = "NotificationServicePort",
    targetNamespace = NotificationService.NAMESPACE,
    endpointInterface = "com.ticketpass.soap.NotificationService"
)
public class NotificationServiceImpl implements NotificationService {
    private final JavaMailSender mailSender;

    public NotificationServiceImpl(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    @Override
    public NotificacionResponse enviarNotificacion(String destinatario, String tipo, String asunto, String mensaje) {
        if (vacio(destinatario) || vacio(tipo) || vacio(mensaje))
            return new NotificacionResponse("ERROR", "destinatario, tipo y mensaje son obligatorios", null);

        if ("EMAIL".equalsIgnoreCase(tipo)) {
            SimpleMailMessage correo = new SimpleMailMessage();
            correo.setTo(destinatario);
            correo.setSubject(vacio(asunto) ? "Notificacion TicketPass" : asunto);
            correo.setText(mensaje);
            mailSender.send(correo);
        } else if (!"SMS".equalsIgnoreCase(tipo)) {
            return new NotificacionResponse("ERROR", "Tipo de notificacion no soportado", null);
        }

        String id = "NTF-" + UUID.randomUUID();
        return new NotificacionResponse("OK", "Notificacion procesada por el sistema legado", id);
    }

    private static boolean vacio(String valor) {
        return valor == null || valor.isBlank();
    }
}
