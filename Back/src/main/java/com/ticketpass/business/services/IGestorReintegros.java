package com.ticketpass.business.services;

import com.ticketpass.data.entity.Venta;

public interface IGestorReintegros {
    void encolar(Venta venta, String motivo);
    Venta solicitar(String email, Long ventaId);
    void procesar(Long ventaId);
}
