package com.ticketpass.dto;

import com.ticketpass.data.entity.Venta;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record VentaResponse(Long id, Long eventoId, String evento, LocalDate fechaEvento, String horaEvento, String venue, String ciudad,
                            String sector, int cantidad, BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total,
                            String metodoPago, String referenciaPago, LocalDateTime fecha) {
    public static VentaResponse from(Venta v) {
        var e = v.getEvento();
        return new VentaResponse(v.getId(), e.getId(), e.getTitulo(), e.getFecha(), e.getHora(), e.getVenue(), e.getCiudad(),
            v.getSector(), v.getCantidad(), v.getPrecioUnitario(), v.getCargoServicio(), v.getTotal(),
            v.getMetodoPago(), v.getReferenciaPago(), v.getFecha());
    }
}
