package com.ticketpass.messaging.eventos;

import java.math.BigDecimal;

public record PagoAprobado(Long compraId, String metodoPago, String referenciaPago, BigDecimal importe) implements EventoDominio {
    public static final String TIPO = "PagoAprobado";
}
