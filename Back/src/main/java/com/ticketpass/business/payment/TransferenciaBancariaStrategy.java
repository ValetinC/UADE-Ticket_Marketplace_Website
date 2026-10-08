package com.ticketpass.business.payment;

import java.math.BigDecimal;
import org.springframework.stereotype.Component;

@Component("transferencia")
public class TransferenciaBancariaStrategy implements PaymentStrategy {
    public String pagar(BigDecimal importe) { return PaymentStrategy.nuevaReferencia("TR"); }
}
