package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** Transactional Outbox: el evento se guarda en la misma transaccion que la venta y luego se publica en el topico. */
@Entity
@Table(name = "eventos_outbox")
public class EventoOutbox {
    public enum Estado { PENDIENTE, PUBLICADO }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String tipo;
    @Column(nullable = false, length = 4000) private String payload;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Estado estado = Estado.PENDIENTE;
    @Column(nullable = false) private int intentos = 0;
    @Column(length = 1000) private String ultimoError;
    @Column(nullable = false) private LocalDateTime creado = LocalDateTime.now();
    private LocalDateTime publicado;
    /** null: el topico de eventos. Si no, el nombre de una cola punto a punto (por ejemplo, la de reintegros). */
    private String destino;
    public EventoOutbox() {}
    public EventoOutbox(String tipo, String payload) { this.tipo=tipo; this.payload=payload; }
    public EventoOutbox(String tipo, String payload, String destino) { this(tipo, payload); this.destino=destino; }
    public String getDestino(){return destino;}
    public Long getId(){return id;} public String getTipo(){return tipo;} public String getPayload(){return payload;} public Estado getEstado(){return estado;} public int getIntentos(){return intentos;} public String getUltimoError(){return ultimoError;} public LocalDateTime getCreado(){return creado;} public LocalDateTime getPublicado(){return publicado;}
    public void marcarPublicado() { estado = Estado.PUBLICADO; publicado = LocalDateTime.now(); intentos++; ultimoError = null; }
    public void registrarFallo(String error) { intentos++; ultimoError = error == null ? null : error.substring(0, Math.min(error.length(), 1000)); }
}
