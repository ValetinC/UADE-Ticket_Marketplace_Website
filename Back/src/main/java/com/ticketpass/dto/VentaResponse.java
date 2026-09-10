package com.ticketpass.dto;

import com.ticketpass.data.entity.Venta;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VentaResponse(Long id, Long eventoId, String evento, int cantidad, BigDecimal total, String metodoPago, String referenciaPago, LocalDateTime fecha) {
    public static VentaResponse from(Venta v) { return new VentaResponse(v.getId(), v.getEvento().getId(), v.getEvento().getTitulo(), v.getCantidad(), v.getTotal(), v.getMetodoPago(), v.getReferenciaPago(), v.getFecha()); }
}
