package com.ticketpass.dto;

import com.ticketpass.data.entity.Notificacion;
import java.time.LocalDateTime;
import java.util.List;

/** Campanita del usuario: sus ultimas notificaciones y cuantas no leyo. */
public final class NotificacionDtos {
    private NotificacionDtos() {}

    public record NotificacionResponse(Long id, String tipo, String titulo, String mensaje, String destino, LocalDateTime fecha, boolean leida) {
        public static NotificacionResponse from(Notificacion n) {
            return new NotificacionResponse(n.getId(), n.getTipo(), n.getTitulo(), n.getMensaje(), n.getDestino(), n.getFecha(), n.isLeida());
        }
    }

    public record Bandeja(long noLeidas, List<NotificacionResponse> notificaciones) {}
}
