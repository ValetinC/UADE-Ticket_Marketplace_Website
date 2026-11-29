package com.ticketpass.business.services;

import java.math.BigDecimal;

public interface IGestorPagos {
    String reintegrar(String metodo, String referenciaPago, BigDecimal importe);
    String procesar(String metodo, BigDecimal importe);
}
