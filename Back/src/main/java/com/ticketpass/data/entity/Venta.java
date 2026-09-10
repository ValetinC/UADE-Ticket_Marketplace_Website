package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "ventas")
public class Venta {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) private Usuario usuario;
    @ManyToOne(optional = false) private Evento evento;
    @Column(nullable = false) private int cantidad;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(nullable = false) private String metodoPago;
    @Column(nullable = false, unique = true) private String referenciaPago;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    public Venta() {}
    public Venta(Usuario usuario, Evento evento, int cantidad, BigDecimal total, String metodoPago, String referenciaPago) { this.usuario=usuario; this.evento=evento; this.cantidad=cantidad; this.total=total; this.metodoPago=metodoPago; this.referenciaPago=referenciaPago; }
    public Long getId(){return id;} public Usuario getUsuario(){return usuario;} public Evento getEvento(){return evento;} public int getCantidad(){return cantidad;} public BigDecimal getTotal(){return total;} public String getMetodoPago(){return metodoPago;} public String getReferenciaPago(){return referenciaPago;} public LocalDateTime getFecha(){return fecha;}
}
