package com.ticketpass.business;

import org.springframework.http.HttpStatus;

/** Violacion de una regla de negocio. Se responde en formato Problem Details con el codigo HTTP indicado. */
public class ReglaNegocioException extends RuntimeException {
    private final HttpStatus status;
    private final String tipo;
    private final String titulo;

    public ReglaNegocioException(HttpStatus status, String tipo, String titulo, String detalle) {
        super(detalle);
        this.status = status;
        this.tipo = tipo;
        this.titulo = titulo;
    }

    public HttpStatus getStatus() { return status; }
    public String getTipo() { return tipo; }
    public String getTitulo() { return titulo; }
}
