package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Registro de cada notificacion enviada por el servicio SOAP. */
@Entity
@Table(name = "notificaciones")
public class NotificacionRegistro {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String destinatario;
    @Column(nullable = false) private String tipo;
    private String asunto;
    @Column(nullable = false, length = 2000) private String mensaje;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    public NotificacionRegistro() {}
    public NotificacionRegistro(String destinatario, String tipo, String asunto, String mensaje) { this.destinatario=destinatario; this.tipo=tipo; this.asunto=asunto; this.mensaje=mensaje; }
    public Long getId(){return id;} public String getDestinatario(){return destinatario;} public String getTipo(){return tipo;} public String getAsunto(){return asunto;} public String getMensaje(){return mensaje;} public LocalDateTime getFecha(){return fecha;}
    public String getCodigo() { return String.format("N-%06d", id); }
}
