package com.ticketpass.dto;

import com.ticketpass.data.entity.SectorEvento;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;

/** Tipos de entrada de un evento. */
public final class SectorDtos {
    private SectorDtos() {}

    /**
     * id null = tipo nuevo. disponibles: entradas a la venta (solo para los no numerados; en los numerados salen de
     * filas x asientos por fila menos los ya vendidos).
     */
    public record SectorRequest(
        Long id,
        @NotBlank(message = "Cada tipo de entrada necesita un nombre") @Size(max = 60, message = "El nombre del tipo de entrada puede tener hasta 60 caracteres") String nombre,
        @Size(max = 160, message = "La descripción del tipo de entrada puede tener hasta 160 caracteres") String descripcion,
        @NotNull(message = "Cada tipo de entrada necesita un precio") @Positive(message = "El precio de cada tipo de entrada tiene que ser mayor a cero") BigDecimal precio,
        @PositiveOrZero(message = "Las entradas disponibles no pueden ser negativas") Integer disponibles,
        boolean numerado,
        @Min(value = 1, message = "Un sector numerado necesita al menos 1 fila") @Max(value = 26, message = "Un sector numerado puede tener hasta 26 filas (A a Z)") Integer filas,
        @Min(value = 1, message = "Cada fila necesita al menos 1 asiento") @Max(value = 40, message = "Cada fila puede tener hasta 40 asientos") Integer asientosPorFila) {}

    public record SectorResponse(Long id, String codigo, String nombre, String descripcion, BigDecimal precio, int disponibles,
                                 boolean numerado, Integer filas, Integer asientosPorFila) {
        public static SectorResponse from(SectorEvento s) {
            return new SectorResponse(s.getId(), s.getCodigo(), s.getNombre(), s.getDescripcion(), s.getPrecio(), s.getDisponibles(),
                s.isNumerado(), s.getFilas(), s.getAsientosPorFila());
        }
    }
}
