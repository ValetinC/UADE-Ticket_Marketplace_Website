package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Notificacion de la campanita de un usuario. destino: a donde lleva al tocarla ("mis-tickets", "evento:5",
 * "admin:resenas"...). clave: identifica el hecho que la genero (por ejemplo, el evento del outbox), para no
 * duplicarla si el broker entrega el mismo mensaje dos veces.
 */
@Entity
@Table(name = "notificaciones_usuario", indexes = @Index(columnList = "usuarioId, fecha"))
public class Notificacion {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private Long usuarioId;
    @Column(nullable = false, length = 20) private String tipo;
    @Column(nullable = false, length = 150) private String titulo;
    @Column(nullable = false, length = 500) private String mensaje;
    @Column(length = 60) private String destino;
    @Column(unique = true, length = 120) private String clave;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    @Column(nullable = false) private boolean leida;

    public Notificacion() {}
    public Notificacion(Long usuarioId, String tipo, String titulo, String mensaje, String destino, String clave) {
        this.usuarioId = usuarioId; this.tipo = tipo; this.destino = destino; this.clave = clave;
        this.titulo = recortar(titulo, 150); this.mensaje = recortar(mensaje, 500);
    }
    private static String recortar(String s, int max) { return s.length() <= max ? s : s.substring(0, max - 1) + "…"; }

    public Long getId() { return id; } public Long getUsuarioId() { return usuarioId; } public String getTipo() { return tipo; }
    public String getTitulo() { return titulo; } public String getMensaje() { return mensaje; } public String getDestino() { return destino; }
    public LocalDateTime getFecha() { return fecha; } public boolean isLeida() { return leida; }
    public void marcarLeida() { this.leida = true; }
}
