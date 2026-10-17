package com.ticketpass.business.payment;

import java.math.BigDecimal;
import java.util.UUID;

public interface PaymentStrategy {
    String pagar(BigDecimal importe);
    /** Devuelve un pago por el mismo medio. Simulado: el proveedor responde con una referencia de reintegro. */
    default String reintegrar(String referenciaPago, BigDecimal importe) { return nuevaReferencia("RE"); }

    /** Cada pago tiene una referencia unica, como la que devolveria un proveedor real. */
    static String nuevaReferencia(String prefijo) { return prefijo + "-" + UUID.randomUUID().toString().toUpperCase(); }
}
