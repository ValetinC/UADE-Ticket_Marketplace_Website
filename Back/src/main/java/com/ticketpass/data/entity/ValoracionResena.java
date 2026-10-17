package com.ticketpass.data.entity;

import jakarta.persistence.*;

/** Voto de un usuario sobre una reseña: le sirvio (util = true) o no. Uno por usuario y reseña. */
@Entity
@Table(name = "valoraciones_resena", uniqueConstraints = @UniqueConstraint(columnNames = {"resena_id", "usuario_id"}))
public class ValoracionResena {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) private Resena resena;
    @ManyToOne(optional = false) private Usuario usuario;
    @Column(nullable = false) private boolean util;

    public ValoracionResena() {}
    public ValoracionResena(Resena resena, Usuario usuario, boolean util) { this.resena = resena; this.usuario = usuario; this.util = util; }
    public Long getId() { return id; } public Resena getResena() { return resena; } public Usuario getUsuario() { return usuario; }
    public boolean isUtil() { return util; } public void setUtil(boolean util) { this.util = util; }
}
