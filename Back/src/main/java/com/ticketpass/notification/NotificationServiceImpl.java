package com.ticketpass.notification;

import com.ticketpass.business.factory.NotificationFactory;
import com.ticketpass.business.notification.NotificationSender;
import com.ticketpass.data.entity.NotificacionRegistro;
import com.ticketpass.data.repository.NotificacionRegistroRepository;
import jakarta.jws.WebService;
import org.springframework.stereotype.Service;

@Service
@WebService(
    serviceName = "NotificationService",
    portName = "NotificationServicePort",
    targetNamespace = NotificationService.NAMESPACE,
    endpointInterface = "com.ticketpass.notification.NotificationService"
)
public class NotificationServiceImpl implements NotificationService {
    private final NotificationFactory canales;
    private final NotificacionRegistroRepository registros;

    public NotificationServiceImpl(NotificationFactory canales, NotificacionRegistroRepository registros) {
        this.canales = canales;
        this.registros = registros;
    }

    @Override
    public NotificacionResponse enviarNotificacion(String destinatario, String tipo, String asunto, String mensaje) {
        if (vacio(destinatario) || vacio(tipo) || vacio(mensaje)) return new NotificacionResponse("ERROR", "destinatario, tipo y mensaje son obligatorios", null);

        // Seleccion del canal (EMAIL / SMS) mediante la Factory existente
        NotificationSender canal;
        try { canal = canales.crear(tipo); }
        catch (IllegalArgumentException e) { return new NotificacionResponse("ERROR", "Tipo de notificacion no soportado: " + tipo, null); }

        // Envio de la notificacion
        canal.enviar(destinatario, vacio(asunto) ? mensaje : "[" + asunto + "] " + mensaje);

        // Registro de la operacion
        var registro = registros.save(new NotificacionRegistro(destinatario, tipo.toUpperCase(), asunto, mensaje));
        return new NotificacionResponse("OK", "Notificacion enviada correctamente", registro.getCodigo());
    }

    private static boolean vacio(String valor) { return valor == null || valor.isBlank(); }
}
