package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Opinion de un usuario sobre un evento. Las de ejemplo no tienen usuario: solo el nombre del autor.
 * La administracion puede responderla, y ocultarla si fue reportada con razon.
 */
@Entity
@Table(name = "resenas")
public class Resena {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) private Evento evento;
    @ManyToOne private Usuario usuario;
    @Column(nullable = false) private String autorNombre;
    @Column(nullable = false) private int rating;
    @Column(nullable = false, length = 1000) private String comentario;
    @Column(nullable = false) private LocalDate fecha = LocalDate.now();
    /** "Util" que traen las reseñas de ejemplo; los votos reales estan en valoraciones. */
    @Column(nullable = false, columnDefinition = "int default 0") private int utilesIniciales;
    @Column(nullable = false, columnDefinition = "boolean default false") private boolean reportada;
    private String motivoReporte;
    @Column(nullable = false, columnDefinition = "boolean default false") private boolean oculta;
    @Column(length = 1000) private String respuesta;
    private LocalDateTime fechaRespuesta;
    @OneToMany(mappedBy = "resena", cascade = CascadeType.ALL, orphanRemoval = true) private List<ValoracionResena> valoraciones = new ArrayList<>();

    public Resena() {}
    public Resena(Evento evento, Usuario usuario, String autorNombre, int rating, String comentario) {
        this.evento = evento; this.usuario = usuario; this.autorNombre = autorNombre; this.rating = rating; this.comentario = comentario;
    }

    public Long getId() { return id; } public Evento getEvento() { return evento; } public Usuario getUsuario() { return usuario; }
    /** El nombre actual del usuario (si cambia su nombre, se actualiza en sus reseñas) o el del autor de ejemplo. */
    public String getAutor() { return usuario != null ? usuario.getNombre() : autorNombre; }
    public int getRating() { return rating; } public String getComentario() { return comentario; } public LocalDate getFecha() { return fecha; }
    public int getUtilesIniciales() { return utilesIniciales; } public boolean isReportada() { return reportada; } public String getMotivoReporte() { return motivoReporte; }
    public boolean isOculta() { return oculta; } public String getRespuesta() { return respuesta; } public LocalDateTime getFechaRespuesta() { return fechaRespuesta; }
    public List<ValoracionResena> getValoraciones() { return valoraciones; }

    public boolean esDe(Usuario u) { return usuario != null && u != null && usuario.getId().equals(u.getId()); }
    public void editar(int rating, String comentario) { this.rating = rating; this.comentario = comentario; }
    public void reportar(String motivo) { this.reportada = true; this.motivoReporte = motivo; }
    public void descartarReporte() { this.reportada = false; this.motivoReporte = null; }
    public void setOculta(boolean oculta) { this.oculta = oculta; }
    public void responder(String texto) { this.respuesta = texto; this.fechaRespuesta = texto == null ? null : LocalDateTime.now(); }
    public void setFecha(LocalDate fecha) { this.fecha = fecha; }
    public void setUtilesIniciales(int utiles) { this.utilesIniciales = utiles; }
}
