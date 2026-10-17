package com.ticketpass.messaging.eventos;

import java.math.BigDecimal;

/** Pedido de devolucion de una compra. Va a la cola punto a punto de reintegros. */
public record ReintegroSolicitado(Long ventaId, String email, BigDecimal total, String metodoPago, String motivo) implements EventoDominio {
    public static final String TIPO = "ReintegroSolicitado";
}
