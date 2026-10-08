package com.ticketpass.business.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component("tarjeta")
public class TarjetaStrategy implements PaymentStrategy {
    public String pagar(BigDecimal importe) { return PaymentStrategy.nuevaReferencia("CC"); }
}
