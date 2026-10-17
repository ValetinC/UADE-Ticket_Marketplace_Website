package com.ticketpass.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

/** Pedidos del admin para cambiar la situacion de un evento. */
public final class CambioEventoRequest {
    private CambioEventoRequest() {}
    public record Motivo(@Size(max = 255) String motivo) {}
    public record NuevaFecha(@NotNull(message = "La nueva fecha es obligatoria") LocalDate fecha,
                             @NotNull @Pattern(regexp = "([01][0-9]|2[0-3]):[0-5][0-9]", message = "La hora va con formato HH:mm") String hora) {}
}
