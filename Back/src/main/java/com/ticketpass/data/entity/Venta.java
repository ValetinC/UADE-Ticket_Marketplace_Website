package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;

@Entity
@Table(name = "ventas")
public class Venta {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) private Usuario usuario;
    @ManyToOne(optional = false) private Evento evento;
    @Column(nullable = false) private int cantidad;
    // Nullables para no romper las ventas registradas antes de que existieran los sectores
    private String sector;
    @Column(precision = 12, scale = 2) private BigDecimal precioUnitario;
    @Column(precision = 12, scale = 2) private BigDecimal cargoServicio;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(nullable = false) private String metodoPago;
    @Column(nullable = false, unique = true) private String referenciaPago;
    @Column(length = 2000) private String asientosCsv;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    public Venta() {}
    public Venta(Usuario usuario, Evento evento, String sector, int cantidad, BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total, String metodoPago, String referenciaPago, List<String> asientos) { this.usuario=usuario; this.evento=evento; this.sector=sector; this.cantidad=cantidad; this.precioUnitario=precioUnitario; this.cargoServicio=cargoServicio; this.total=total; this.metodoPago=metodoPago; this.referenciaPago=referenciaPago; this.asientosCsv=asientos == null || asientos.isEmpty() ? null : String.join(",", asientos); }
    public Long getId(){return id;} public Usuario getUsuario(){return usuario;} public Evento getEvento(){return evento;} public String getSector(){return sector;} public int getCantidad(){return cantidad;} public BigDecimal getPrecioUnitario(){return precioUnitario;} public BigDecimal getCargoServicio(){return cargoServicio;} public BigDecimal getTotal(){return total;} public String getMetodoPago(){return metodoPago;} public String getReferenciaPago(){return referenciaPago;} public LocalDateTime getFecha(){return fecha;} public List<String> getAsientos(){return asientosCsv == null || asientosCsv.isBlank() ? List.of() : Arrays.asList(asientosCsv.split(","));}
}
