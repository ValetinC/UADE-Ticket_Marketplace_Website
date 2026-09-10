package com.ticketpass.business.payment;

import java.math.BigDecimal;

public interface PaymentStrategy {
    String pagar(BigDecimal importe);
}
