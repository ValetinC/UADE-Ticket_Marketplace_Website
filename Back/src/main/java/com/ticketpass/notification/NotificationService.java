package com.ticketpass.notification;

import jakarta.jws.WebMethod;
import jakarta.jws.WebParam;
import jakarta.jws.WebResult;
import jakarta.jws.WebService;

/** Contrato SOAP del servicio de notificaciones. Los consumidores solo conocen esta interfaz (y su WSDL). */
@WebService(name = "NotificationService", targetNamespace = NotificationService.NAMESPACE)
public interface NotificationService {
    String NAMESPACE = "http://notification.ticketpass.com/";

    @WebMethod
    @WebResult(name = "respuesta")
    NotificacionResponse enviarNotificacion(
        @WebParam(name = "destinatario") String destinatario,
        @WebParam(name = "tipo") String tipo,
        @WebParam(name = "asunto") String asunto,
        @WebParam(name = "mensaje") String mensaje
    );
}
