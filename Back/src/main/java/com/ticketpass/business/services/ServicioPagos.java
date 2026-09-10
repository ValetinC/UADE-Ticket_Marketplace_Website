package com.ticketpass.business.services;

import com.ticketpass.business.payment.PaymentStrategy;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ServicioPagos {
    private final Map<String, PaymentStrategy> estrategias;
    public ServicioPagos(Map<String, PaymentStrategy> estrategias) { this.estrategias = estrategias; }
    public String procesar(String metodo, BigDecimal importe) { var strategy = estrategias.get(metodo.toLowerCase()); if (strategy == null) throw new IllegalArgumentException("Método de pago no soportado"); return strategy.pagar(importe); }
}
