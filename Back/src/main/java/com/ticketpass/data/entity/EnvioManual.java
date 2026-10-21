package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/**
 * Correo que el admin mando a mano desde el panel (a una persona o a los suscriptores). Cada destinatario viaja como
 * un mensaje propio por el broker; enviados lo va sumando el consumidor de correos a medida que salen.
 */
@Entity
@Table(name = "envios_manuales")
public class EnvioManual {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    @Column(nullable = false, length = 150) private String asunto;
    /** A quien se mando, en palabras: el correo de la persona o "Suscriptores de promociones, noticias". */
    @Column(nullable = false, length = 300) private String destino;
    @Column(nullable = false) private int destinatarios;
    @Column(nullable = false, columnDefinition = "int default 0") private int enviados;
    @Column(nullable = false) private String autor;

    public EnvioManual() {}
    public EnvioManual(String asunto, String destino, int destinatarios, String autor) {
        this.asunto = asunto; this.destino = destino; this.destinatarios = destinatarios; this.autor = autor;
    }
    public Long getId() { return id; } public LocalDateTime getFecha() { return fecha; } public String getAsunto() { return asunto; }
    public String getDestino() { return destino; } public int getDestinatarios() { return destinatarios; } public int getEnviados() { return enviados; }
    public String getAutor() { return autor; }
}
