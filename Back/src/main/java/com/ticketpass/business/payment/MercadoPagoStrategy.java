package com.ticketpass.business.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component("mercadopago")
public class MercadoPagoStrategy implements PaymentStrategy {
    public String pagar(BigDecimal importe) { return PaymentStrategy.nuevaReferencia("MP"); }
}
