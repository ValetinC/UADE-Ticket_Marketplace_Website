package com.ticketpass.messaging.eventos;

import java.math.BigDecimal;

/** El proveedor de pagos devolvio el dinero. Se publica en el topico para avisarle al comprador. */
public record ReintegroRealizado(Long ventaId, String email, String nombre, String evento, BigDecimal total, String metodoPago, String referencia) implements EventoDominio {
    public static final String TIPO = "ReintegroRealizado";
}
