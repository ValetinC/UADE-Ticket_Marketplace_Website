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
    /** Tipo de entrada comprado (para devolver el cupo si se reintegra). Null en ventas anteriores a los tipos por evento. */
    private Long sectorId;
    @Column(precision = 12, scale = 2) private BigDecimal precioUnitario;
    @Column(precision = 12, scale = 2) private BigDecimal cargoServicio;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal total;
    @Column(nullable = false) private String metodoPago;
    @Column(nullable = false, unique = true) private String referenciaPago;
    @Column(length = 2000) private String asientosCsv;
    @Column(nullable = false) private LocalDateTime fecha = LocalDateTime.now();
    /** CONFIRMADA: entradas validas. REINTEGRO_PENDIENTE: pedido en la cola. REINTEGRADA: plata devuelta, entradas anuladas. */
    public enum Estado { CONFIRMADA, REINTEGRO_PENDIENTE, REINTEGRADA }
    @Enumerated(EnumType.STRING) @Column(nullable = false, columnDefinition = "varchar(30) default 'CONFIRMADA'")
    private Estado estado = Estado.CONFIRMADA;
    private String referenciaReintegro;
    private LocalDateTime fechaReintegro;
    public Venta() {}
    public Venta(Usuario usuario, Evento evento, String sector, int cantidad, BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total, String metodoPago, String referenciaPago, List<String> asientos) { this.usuario=usuario; this.evento=evento; this.sector=sector; this.cantidad=cantidad; this.precioUnitario=precioUnitario; this.cargoServicio=cargoServicio; this.total=total; this.metodoPago=metodoPago; this.referenciaPago=referenciaPago; this.asientosCsv=asientos == null || asientos.isEmpty() ? null : String.join(",", asientos); }
    public Long getId(){return id;} public Usuario getUsuario(){return usuario;} public Evento getEvento(){return evento;} public String getSector(){return sector;} public int getCantidad(){return cantidad;} public BigDecimal getPrecioUnitario(){return precioUnitario;} public BigDecimal getCargoServicio(){return cargoServicio;} public BigDecimal getTotal(){return total;} public String getMetodoPago(){return metodoPago;} public String getReferenciaPago(){return referenciaPago;} public LocalDateTime getFecha(){return fecha;} public Estado getEstado(){return estado;} public String getReferenciaReintegro(){return referenciaReintegro;} public LocalDateTime getFechaReintegro(){return fechaReintegro;}
    public Long getSectorId(){return sectorId;} public void setSectorId(Long sectorId){this.sectorId=sectorId;}
    public void pedirReintegro(){ if (estado == Estado.CONFIRMADA) estado = Estado.REINTEGRO_PENDIENTE; }
    public void marcarReintegrada(String referencia){ estado = Estado.REINTEGRADA; referenciaReintegro = referencia; fechaReintegro = LocalDateTime.now(); }
    public List<String> getAsientos(){return asientosCsv == null || asientosCsv.isBlank() ? List.of() : Arrays.asList(asientosCsv.split(","));}
}
