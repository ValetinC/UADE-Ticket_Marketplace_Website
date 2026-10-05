package com.ticketpass.messaging.eventos;

import java.math.BigDecimal;

/** Incluye el email del comprador para que los consumidores no necesiten consultar la base de usuarios. */
public record CompraRealizada(Long compraId, Long usuarioId, String email, Long eventoId, String evento, int cantidad, BigDecimal importe, String referenciaPago) implements EventoDominio {
    public static final String TIPO = "CompraRealizada";
}
