package com.ticketpass.soap;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlType;

@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "NotificacionResponse", propOrder = {"estado", "mensaje", "idNotificacion"})
public class NotificacionResponse {
    private String estado;
    private String mensaje;
    private String idNotificacion;

    public NotificacionResponse() {}

    public NotificacionResponse(String estado, String mensaje, String idNotificacion) {
        this.estado = estado;
        this.mensaje = mensaje;
        this.idNotificacion = idNotificacion;
    }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getMensaje() { return mensaje; }
    public void setMensaje(String mensaje) { this.mensaje = mensaje; }
    public String getIdNotificacion() { return idNotificacion; }
    public void setIdNotificacion(String idNotificacion) { this.idNotificacion = idNotificacion; }
}
