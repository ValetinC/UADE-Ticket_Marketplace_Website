package com.ticketpass.data.entity;

/**
 * Patron State: la situacion del evento decide que cambios admite. Cada estado sobrescribe solo las transiciones
 * que permite; el resto lanza TransicionInvalida (la API responde 409 Conflict). El Evento delega en su estado y no
 * tiene ningun if sobre la situacion.
 *
 * <pre>
 *   NORMAL ──suspender──▶ SUSPENDIDO ──reprogramar──▶ REPROGRAMADO ──suspender──▶ SUSPENDIDO
 *   NORMAL ──reprogramar──▶ REPROGRAMADO ──reprogramar──▶ REPROGRAMADO
 *   NORMAL / SUSPENDIDO / REPROGRAMADO ──cancelar──▶ CANCELADO (estado final)
 * </pre>
 *
 * En la base se guarda Evento.Situacion (enum) y el objeto se reconstruye con {@link #de(Evento.Situacion)}.
 */
public sealed interface SituacionEvento
        permits SituacionEvento.Normal, SituacionEvento.Suspendido, SituacionEvento.Reprogramado, SituacionEvento.Cancelado {

    /** Lo que se persiste. */
    Evento.Situacion nombre();

    /** Como se describe en los mensajes de error ("No se puede cancelar X: esta cancelado."). */
    String descripcion();

    default boolean admiteVentas() { return false; }

    /** El comprador puede pedir la devolucion por su cuenta (el evento cambio de fecha o quedo sin fecha). */
    default boolean admiteReintegroDelComprador() { return false; }

    /** Se muestra en la cartelera publica. */
    default boolean visibleEnCartelera() { return true; }

    default SituacionEvento suspender(Evento evento) { throw new TransicionInvalida(evento, "suspender", this); }
    default SituacionEvento reprogramar(Evento evento) { throw new TransicionInvalida(evento, "reprogramar", this); }
    default SituacionEvento cancelar(Evento evento) { throw new TransicionInvalida(evento, "cancelar", this); }

    static SituacionEvento de(Evento.Situacion situacion) {
        return switch (situacion) {
            case NORMAL -> new Normal();
            case SUSPENDIDO -> new Suspendido();
            case REPROGRAMADO -> new Reprogramado();
            case CANCELADO -> new Cancelado();
        };
    }

    /** A la venta con su fecha original. */
    final class Normal implements SituacionEvento {
        public Evento.Situacion nombre() { return Evento.Situacion.NORMAL; }
        public String descripcion() { return "a la venta"; }
        @Override public boolean admiteVentas() { return true; }
        @Override public SituacionEvento suspender(Evento evento) { return new Suspendido(); }
        @Override public SituacionEvento reprogramar(Evento evento) { return new Reprogramado(); }
        @Override public SituacionEvento cancelar(Evento evento) { return new Cancelado(); }
    }

    /** Sin fecha: no se vende hasta reprogramarlo. Las entradas vendidas siguen valiendo. */
    final class Suspendido implements SituacionEvento {
        public Evento.Situacion nombre() { return Evento.Situacion.SUSPENDIDO; }
        public String descripcion() { return "suspendido"; }
        @Override public boolean admiteReintegroDelComprador() { return true; }
        @Override public SituacionEvento reprogramar(Evento evento) { return new Reprogramado(); }
        @Override public SituacionEvento cancelar(Evento evento) { return new Cancelado(); }
    }

    /** Con fecha nueva: se vende y quien no pueda ir puede pedir la devolucion. */
    final class Reprogramado implements SituacionEvento {
        public Evento.Situacion nombre() { return Evento.Situacion.REPROGRAMADO; }
        public String descripcion() { return "reprogramado"; }
        @Override public boolean admiteVentas() { return true; }
        @Override public boolean admiteReintegroDelComprador() { return true; }
        @Override public SituacionEvento suspender(Evento evento) { return new Suspendido(); }
        @Override public SituacionEvento reprogramar(Evento evento) { return new Reprogramado(); }
        @Override public SituacionEvento cancelar(Evento evento) { return new Cancelado(); }
    }

    /** Estado final: no admite ningun cambio. Los reintegros salen automaticamente al cancelar. */
    final class Cancelado implements SituacionEvento {
        public Evento.Situacion nombre() { return Evento.Situacion.CANCELADO; }
        public String descripcion() { return "cancelado"; }
        @Override public boolean visibleEnCartelera() { return false; }
    }
}
