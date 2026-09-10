package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "eventos")
public class Evento {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String titulo;
    @Column(nullable = false) private String artista;
    @Column(nullable = false) private String venue;
    @Column(nullable = false) private String ciudad;
    @Column(nullable = false) private LocalDate fecha;
    @Column(nullable = false) private String hora;
    @Column(nullable = false) private String categoria;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal precio;
    @Column(nullable = false) private int stock;
    private String descripcion;
    public Evento() {}
    public Evento(String titulo, String artista, String venue, String ciudad, LocalDate fecha, String hora, String categoria, BigDecimal precio, int stock, String descripcion) { this.titulo=titulo; this.artista=artista; this.venue=venue; this.ciudad=ciudad; this.fecha=fecha; this.hora=hora; this.categoria=categoria; this.precio=precio; this.stock=stock; this.descripcion=descripcion; }
    public Long getId(){return id;} public String getTitulo(){return titulo;} public String getArtista(){return artista;} public String getVenue(){return venue;} public String getCiudad(){return ciudad;} public LocalDate getFecha(){return fecha;} public String getHora(){return hora;} public String getCategoria(){return categoria;} public BigDecimal getPrecio(){return precio;} public int getStock(){return stock;} public String getDescripcion(){return descripcion;}
    public void setStock(int stock){this.stock=stock;}
}
