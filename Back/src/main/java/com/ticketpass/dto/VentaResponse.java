package com.ticketpass.dto;

import com.ticketpass.data.entity.Venta;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record VentaResponse(Long id, Long eventoId, String evento, LocalDate fechaEvento, String horaEvento, String venue, String ciudad,
                            String sector, int cantidad, BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total,
                            String metodoPago, String referenciaPago, LocalDateTime fecha, List<String> asientos,
                            String estado, String referenciaReintegro, LocalDateTime fechaReintegro,
                            String situacionEvento, String motivoSituacion, LocalDate fechaOriginalEvento, String horaOriginalEvento) {
    public static VentaResponse from(Venta v) {
        var e = v.getEvento();
        return new VentaResponse(v.getId(), e.getId(), e.getTitulo(), e.getFecha(), e.getHora(), e.getVenue(), e.getCiudad(),
            v.getSector(), v.getCantidad(), v.getPrecioUnitario(), v.getCargoServicio(), v.getTotal(),
            v.getMetodoPago(), v.getReferenciaPago(), v.getFecha(), v.getAsientos(),
            v.getEstado().name(), v.getReferenciaReintegro(), v.getFechaReintegro(),
            e.getSituacion().name(), e.getMotivoSituacion(), e.getFechaOriginal(), e.getHoraOriginal());
    }
}
