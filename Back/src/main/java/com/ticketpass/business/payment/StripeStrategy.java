package com.ticketpass.business.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component("stripe")
public class StripeStrategy implements PaymentStrategy {
    public String pagar(BigDecimal importe) { return "STRIPE-" + importe.toPlainString(); }
}
