package com.ticketpass.data.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "usuarios")
public class Usuario {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private String nombre;
    @Column(nullable = false, unique = true) private String email;
    @Column(nullable = false) private String password;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Rol rol = Rol.CLIENTE;
    private LocalDate fechaRegistro;

    // Validacion del email: las cuentas creadas antes de que existiera quedan validadas (default true en la columna)
    @Column(nullable = false, columnDefinition = "boolean default true") private boolean emailVerificado = true;
    private String codigoVerificacionHash;
    private LocalDateTime codigoVence;
    private LocalDateTime codigoEnviado;
    @Column(nullable = false, columnDefinition = "int default 0") private int intentosCodigo;

    // Suscripciones a correos de novedades
    @Column(nullable = false, columnDefinition = "boolean default false") private boolean suscritoNoticias;
    @Column(nullable = false, columnDefinition = "boolean default false") private boolean suscritoPromociones;
    @Column(nullable = false, columnDefinition = "boolean default false") private boolean suscritoSorteos;

    public Usuario() {}
    public Usuario(String nombre, String email, String password, Rol rol) { this.nombre = nombre; this.email = email; this.password = password; this.rol = rol; this.fechaRegistro = LocalDate.now(); }
    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
    public Rol getRol() { return rol; }
    public void setRol(Rol rol) { this.rol = rol; }
    public LocalDate getFechaRegistro() { return fechaRegistro; }

    public boolean isEmailVerificado() { return emailVerificado; }
    public void setEmailVerificado(boolean emailVerificado) { this.emailVerificado = emailVerificado; }
    public String getCodigoVerificacionHash() { return codigoVerificacionHash; }
    public LocalDateTime getCodigoVence() { return codigoVence; }
    public LocalDateTime getCodigoEnviado() { return codigoEnviado; }
    public int getIntentosCodigo() { return intentosCodigo; }
    public void setIntentosCodigo(int intentosCodigo) { this.intentosCodigo = intentosCodigo; }
    /** Guarda un codigo nuevo (solo su hash) y reinicia los intentos. */
    public void nuevoCodigo(String hash, LocalDateTime enviado, LocalDateTime vence) { this.codigoVerificacionHash = hash; this.codigoEnviado = enviado; this.codigoVence = vence; this.intentosCodigo = 0; }
    public void limpiarCodigo() { this.codigoVerificacionHash = null; this.codigoVence = null; this.intentosCodigo = 0; }

    public boolean isSuscritoNoticias() { return suscritoNoticias; }
    public void setSuscritoNoticias(boolean v) { this.suscritoNoticias = v; }
    public boolean isSuscritoPromociones() { return suscritoPromociones; }
    public void setSuscritoPromociones(boolean v) { this.suscritoPromociones = v; }
    public boolean isSuscritoSorteos() { return suscritoSorteos; }
    public void setSuscritoSorteos(boolean v) { this.suscritoSorteos = v; }
    public enum Rol { CLIENTE, ADMIN }
}
