package com.ticketpass.dto;

import com.ticketpass.data.entity.Resena;
import com.ticketpass.data.entity.Usuario;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Pedidos y respuestas de reseñas. */
public final class ResenaDtos {
    private ResenaDtos() {}

    /** miValoracion: el voto del usuario que consulta ("util", "no-util" o null). esMia: si la escribio el. */
    public record ResenaResponse(Long id, Long eventoId, String evento, String autor, boolean esMia, int rating, String comentario, LocalDate fecha,
                                 int utiles, int noUtiles, String miValoracion, boolean reportada, String motivoReporte, boolean oculta,
                                 String respuesta, LocalDateTime fechaRespuesta) {
        public static ResenaResponse from(Resena r, Usuario actual) {
            int utiles = r.getUtilesIniciales() + (int) r.getValoraciones().stream().filter(v -> v.isUtil()).count();
            int noUtiles = (int) r.getValoraciones().stream().filter(v -> !v.isUtil()).count();
            String mia = actual == null ? null : r.getValoraciones().stream()
                .filter(v -> v.getUsuario().getId().equals(actual.getId())).findFirst()
                .map(v -> v.isUtil() ? "util" : "no-util").orElse(null);
            return new ResenaResponse(r.getId(), r.getEvento().getId(), r.getEvento().getTitulo(), r.getAutor(), r.esDe(actual), r.getRating(), r.getComentario(),
                r.getFecha(), utiles, noUtiles, mia, r.isReportada(), r.getMotivoReporte(), r.isOculta(), r.getRespuesta(), r.getFechaRespuesta());
        }
    }

    public record ResenaRequest(
        @Min(value = 1, message = "La calificacion va de 1 a 5") @Max(value = 5, message = "La calificacion va de 1 a 5") int rating,
        @NotBlank(message = "Escribi un comentario") @Size(min = 10, max = 1000, message = "El comentario tiene que tener entre 10 y 1000 caracteres") String comentario) {}

    public record ReporteRequest(@NotBlank(message = "Elegi un motivo") String motivo) {}

    /** valor: "util", "no-util" o null para quitar el voto. */
    public record ValoracionRequest(@Pattern(regexp = "util|no-util", message = "Valoracion invalida") String valor) {}

    public record RespuestaRequest(@NotBlank(message = "La respuesta no puede quedar vacia") @Size(max = 1000) String texto) {}

    /** Moderacion: ocultar o mostrar, y descartar el reporte. Los campos null no cambian. */
    public record ModeracionRequest(Boolean oculta, Boolean descartarReporte) {}
}
