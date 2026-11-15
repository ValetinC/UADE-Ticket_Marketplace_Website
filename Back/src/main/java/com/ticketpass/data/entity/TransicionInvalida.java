package com.ticketpass.data.entity;

/** Cambio de situacion que el estado actual del evento no permite. La API lo responde como 409 Conflict. */
public class TransicionInvalida extends RuntimeException {
    private final String accion;
    private final Evento.Situacion situacion;

    public TransicionInvalida(Evento evento, String accion, SituacionEvento actual) {
        super("No se puede " + accion + " \"" + evento.getTitulo() + "\": está " + actual.descripcion() + ".");
        this.accion = accion;
        this.situacion = actual.nombre();
    }

    public String getAccion() { return accion; }
    public Evento.Situacion getSituacion() { return situacion; }
}
