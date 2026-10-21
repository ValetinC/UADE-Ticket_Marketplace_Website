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
    private String imagenId;
    private BigDecimal rating;
    private Integer cantidadResenas;
    @Column(nullable = false, columnDefinition = "boolean default false")
    private boolean asientosNumerados;
    // Baja logica: un evento dado de baja deja de venderse y de listarse, pero sus ventas siguen intactas
    @Column(nullable = false, columnDefinition = "boolean default true")
    private boolean activo = true;
    /** Lo que le pasa al evento con respecto a su fecha. Independiente de la baja logica (activo). */
    public enum Situacion { NORMAL, SUSPENDIDO, REPROGRAMADO, CANCELADO }
    @Enumerated(EnumType.STRING) @Column(nullable = false, columnDefinition = "varchar(20) default 'NORMAL'")
    private Situacion situacion = Situacion.NORMAL;
    private String motivoSituacion;
    /** Fecha y hora con las que se vendio originalmente (se completan al reprogramar). */
    private LocalDate fechaOriginal;
    private String horaOriginal;
    // Contenido de la ficha. lineup: un grupo por linea, "Titulo: artista, artista". galeria: una foto por linea,
    // "url | epigrafe | credito". Las imagenes se enlazan desde su sitio de origen (no se guardan en el proyecto).
    @Column(length = 500) private String logoUrl;
    @Column(length = 500) private String lineupUrl;
    @Column(length = 4000) private String lineup;
    @Column(length = 4000) private String galeria;
    @Column(length = 300) private String sitioOficial;
    // Titulo original de los eventos de ejemplo: el seeder los reconoce aunque el admin les cambie el nombre
    private String semilla;
    public Evento() {}
    public Evento(String titulo, String artista, String venue, String ciudad, LocalDate fecha, String hora, String categoria, BigDecimal precio, int stock, String descripcion, String imagenId, BigDecimal rating, int cantidadResenas) { this.titulo=titulo; this.artista=artista; this.venue=venue; this.ciudad=ciudad; this.fecha=fecha; this.hora=hora; this.categoria=categoria; this.precio=precio; this.stock=stock; this.descripcion=descripcion; this.imagenId=imagenId; this.rating=rating; this.cantidadResenas=cantidadResenas; }
    public Long getId(){return id;} public String getTitulo(){return titulo;} public String getArtista(){return artista;} public String getVenue(){return venue;} public String getCiudad(){return ciudad;} public LocalDate getFecha(){return fecha;} public String getHora(){return hora;} public String getCategoria(){return categoria;} public BigDecimal getPrecio(){return precio;} public int getStock(){return stock;} public String getDescripcion(){return descripcion;} public String getImagenId(){return imagenId;} public BigDecimal getRating(){return rating;} public Integer getCantidadResenas(){return cantidadResenas;} public boolean isAsientosNumerados(){return asientosNumerados;}
    public boolean isActivo(){return activo;} public String getSemilla(){return semilla;}
    public Situacion getSituacion(){return situacion;} public String getMotivoSituacion(){return motivoSituacion;}
    public LocalDate getFechaOriginal(){return fechaOriginal;} public String getHoraOriginal(){return horaOriginal;}
    public String getLogoUrl(){return logoUrl;} public String getLineupUrl(){return lineupUrl;} public String getLineup(){return lineup;}
    public String getGaleria(){return galeria;} public String getSitioOficial(){return sitioOficial;}
    /** Se puede comprar: activo, no suspendido ni cancelado (la fecha la controla la venta). */
    public boolean admiteVentas(){return activo && (situacion == Situacion.NORMAL || situacion == Situacion.REPROGRAMADO);}
    public void suspender(String motivo){this.situacion = Situacion.SUSPENDIDO; this.motivoSituacion = motivo;}
    public void cancelar(String motivo){this.situacion = Situacion.CANCELADO; this.motivoSituacion = motivo;}
    /** Nueva fecha. Se conserva la primera fecha original aunque se reprograme mas de una vez. */
    public void reprogramar(LocalDate fecha, String hora) {
        if (fechaOriginal == null) { this.fechaOriginal = this.fecha; this.horaOriginal = this.hora; }
        this.fecha = fecha; this.hora = hora; this.situacion = Situacion.REPROGRAMADO; this.motivoSituacion = null;
    }
    public void setStock(int stock){this.stock=stock;}
    public void setActivo(boolean activo){this.activo=activo;}
    public void setSemilla(String semilla){this.semilla=semilla;}
    /** Datos editables desde el panel de administracion. */
    public void actualizar(String titulo, String artista, String venue, String ciudad, LocalDate fecha, String hora, String categoria, BigDecimal precio, int stock, String descripcion, String imagenId, boolean asientosNumerados) {
        this.titulo=titulo; this.artista=artista; this.venue=venue; this.ciudad=ciudad; this.fecha=fecha; this.hora=hora; this.categoria=categoria;
        this.precio=precio; this.stock=stock; this.descripcion=descripcion; this.imagenId=imagenId; this.asientosNumerados=asientosNumerados;
    }
    public void setAsientosNumerados(boolean asientosNumerados){this.asientosNumerados=asientosNumerados;}
    /** Logo, afiche y grilla del line-up, fotos de ediciones anteriores y sitio oficial. */
    public void setContenido(String logoUrl, String lineupUrl, String lineup, String galeria, String sitioOficial) {
        this.logoUrl=logoUrl; this.lineupUrl=lineupUrl; this.lineup=lineup; this.galeria=galeria; this.sitioOficial=sitioOficial;
    }
}
