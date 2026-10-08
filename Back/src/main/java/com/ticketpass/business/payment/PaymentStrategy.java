package com.ticketpass.business.payment;

import java.math.BigDecimal;
import java.util.UUID;

public interface PaymentStrategy {
    String pagar(BigDecimal importe);

    /** Cada pago tiene una referencia unica, como la que devolveria un proveedor real. */
    static String nuevaReferencia(String prefijo) { return prefijo + "-" + UUID.randomUUID().toString().toUpperCase(); }
}
