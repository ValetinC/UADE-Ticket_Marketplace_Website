package com.ticketpass.data.entity;

import jakarta.persistence.*;

/**
 * Evento de ejemplo que el seeder ya cargo alguna vez (por su titulo original). Si el admin despues lo elimina,
 * el seeder no lo vuelve a crear al reiniciar.
 */
@Entity
@Table(name = "semillas_aplicadas")
public class SemillaAplicada {
    @Id private String titulo;

    public SemillaAplicada() {}
    public SemillaAplicada(String titulo) { this.titulo = titulo; }
    public String getTitulo() { return titulo; }
}
