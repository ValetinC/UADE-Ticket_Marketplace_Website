package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;

/**
 * Tipo de entrada de un evento (Campo, Platea Alta, Palco, Abono 3 dias...). Lo define el admin para cada evento.
 * codigo: identificador fijo dentro del evento; es el prefijo de los asientos ("platea-baja-C-05"), por eso no
 * cambia aunque se renombre el sector. Si es numerado, la capacidad sale de filas x asientos por fila.
 */
@Entity
@Table(name = "sectores_evento", uniqueConstraints = @UniqueConstraint(columnNames = {"evento_id", "codigo"}))
public class SectorEvento {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(optional = false) @JoinColumn(name = "evento_id") private Evento evento;
    @Column(nullable = false, length = 40) private String codigo;
    @Column(nullable = false, length = 60) private String nombre;
    @Column(length = 160) private String descripcion;
    @Column(nullable = false, precision = 12, scale = 2) private BigDecimal precio;
    /** Entradas que quedan a la venta. En los numerados = asientos libres. */
    @Column(nullable = false) private int disponibles;
    @Column(nullable = false) private boolean numerado;
    private Integer filas;
    private Integer asientosPorFila;
    @Column(nullable = false) private int orden;

    public SectorEvento() {}
    public SectorEvento(Evento evento, String codigo) { this.evento = evento; this.codigo = codigo; }

    public Long getId() { return id; } public Evento getEvento() { return evento; } public String getCodigo() { return codigo; }
    public String getNombre() { return nombre; } public String getDescripcion() { return descripcion; } public BigDecimal getPrecio() { return precio; }
    public int getDisponibles() { return disponibles; } public boolean isNumerado() { return numerado; }
    public Integer getFilas() { return filas; } public Integer getAsientosPorFila() { return asientosPorFila; } public int getOrden() { return orden; }
    /** Asientos del sector (0 si no es numerado). */
    public int getCapacidadNumerada() { return numerado && filas != null && asientosPorFila != null ? filas * asientosPorFila : 0; }

    public void datos(String nombre, String descripcion, BigDecimal precio, int orden) {
        this.nombre = nombre; this.descripcion = descripcion; this.precio = precio; this.orden = orden;
    }
    public void distribucion(boolean numerado, Integer filas, Integer asientosPorFila) {
        this.numerado = numerado; this.filas = numerado ? filas : null; this.asientosPorFila = numerado ? asientosPorFila : null;
    }
    public void setDisponibles(int disponibles) { this.disponibles = Math.max(0, disponibles); }
}
