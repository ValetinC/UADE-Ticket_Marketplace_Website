package com.ticketpass.business.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component("creditos")
public class CreditosStrategy implements PaymentStrategy {
    public String pagar(BigDecimal importe) { return PaymentStrategy.nuevaReferencia("CR"); }
}
