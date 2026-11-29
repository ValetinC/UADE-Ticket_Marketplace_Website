package com.ticketpass.business.services;

import com.ticketpass.business.payment.PaymentStrategy;
import java.math.BigDecimal;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class ServicioPagos implements IGestorPagos {
    private final Map<String, PaymentStrategy> estrategias;
    private final boolean reintegrosCaidos;
    public ServicioPagos(Map<String, PaymentStrategy> estrategias, @org.springframework.beans.factory.annotation.Value("${app.pagos.reintegros-caidos:false}") boolean reintegrosCaidos) {
        this.estrategias = estrategias;
        this.reintegrosCaidos = reintegrosCaidos;
    }
    /**
     * Reintegro por el mismo medio de pago. Con app.pagos.reintegros-caidos=true simula que el proveedor no
     * responde (para mostrar los reintentos y la DLQ de la cola de reintegros).
     */
    public String reintegrar(String metodo, String referenciaPago, BigDecimal importe) {
        if (reintegrosCaidos) throw new IllegalStateException("El proveedor de pagos no respondió (simulado con app.pagos.reintegros-caidos)");
        var strategy = estrategias.get(metodo.toLowerCase());
        if (strategy == null) throw new IllegalStateException("Método de pago no soportado para reintegros: " + metodo);
        return strategy.reintegrar(referenciaPago, importe);
    }
    public String procesar(String metodo, BigDecimal importe) { var strategy = estrategias.get(metodo.toLowerCase()); if (strategy == null) throw new IllegalArgumentException("Método de pago no soportado"); return strategy.pagar(importe); }
}
