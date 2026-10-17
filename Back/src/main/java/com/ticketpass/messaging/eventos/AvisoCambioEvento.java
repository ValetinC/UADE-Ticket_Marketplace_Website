package com.ticketpass.messaging.eventos;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Aviso a un comprador de que su evento se suspendio, se reprogramo o se cancelo. Se publica uno por compra
 * (no uno por evento): asi cada mail se reintenta por separado y una falla no reenvia los que ya salieron.
 */
public record AvisoCambioEvento(Long ventaId, String email, String nombre, String cambio, Long eventoId, String evento,
                                LocalDate fechaAnterior, String horaAnterior, LocalDate fechaNueva, String horaNueva,
                                String motivo, int cantidad, BigDecimal total) implements EventoDominio {
    public static final String TIPO = "AvisoCambioEvento";
}
