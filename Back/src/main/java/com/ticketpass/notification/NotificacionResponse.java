package com.ticketpass.notification;

/** Respuesta SOAP. JAXB necesita constructor vacio y getters/setters, por eso no es un record. */
public class NotificacionResponse {
    private String estado;
    private String mensaje;
    private String idNotificacion;

    public NotificacionResponse() {}
    public NotificacionResponse(String estado, String mensaje, String idNotificacion) { this.estado = estado; this.mensaje = mensaje; this.idNotificacion = idNotificacion; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }
    public String getMensaje() { return mensaje; }
    public void setMensaje(String mensaje) { this.mensaje = mensaje; }
    public String getIdNotificacion() { return idNotificacion; }
    public void setIdNotificacion(String idNotificacion) { this.idNotificacion = idNotificacion; }
    public boolean esOk() { return "OK".equals(estado); }
}
