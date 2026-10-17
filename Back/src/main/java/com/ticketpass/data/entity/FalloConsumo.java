package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Error de un consumidor al procesar un evento del topico. El broker solo guarda el mensaje en la DLQ, no el motivo:
 * este registro permite mostrar en el panel por que fallo (por ejemplo, el rechazo del servidor de correo).
 */
@Entity
@Table(name = "fallos_consumo", indexes = @Index(columnList = "outboxId, consumidor"))
public class FalloConsumo {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    private Long outboxId;
    @Column(nullable = false) private String consumidor;
    @Column(nullable = false) private String tipo;
    @Column(length = 1000) private String error;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();

    public FalloConsumo() {}
    public FalloConsumo(Long outboxId, String consumidor, String tipo, String error) {
        this.outboxId = outboxId; this.consumidor = consumidor; this.tipo = tipo;
        this.error = error == null ? null : error.substring(0, Math.min(error.length(), 1000));
    }
    public Long getId() { return id; } public Long getOutboxId() { return outboxId; } public String getConsumidor() { return consumidor; }
    public String getTipo() { return tipo; } public String getError() { return error; } public LocalDateTime getFecha() { return fecha; }
}
