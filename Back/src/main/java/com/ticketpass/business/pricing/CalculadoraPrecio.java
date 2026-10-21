package com.ticketpass.business.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

/**
 * Calcula el precio de una compra en el servidor (nunca se confia en el precio que manda el cliente).
 * El precio de cada entrada es el del tipo de entrada elegido, que fija el admin; cargo por servicio = 8% del
 * subtotal, redondeado a pesos enteros igual que el frontend.
 */
@Component
public class CalculadoraPrecio {
    static final BigDecimal CARGO_SERVICIO = new BigDecimal("0.08");

    public Detalle calcular(BigDecimal precioEntrada, int cantidad) {
        var unitario = precioEntrada.setScale(0, RoundingMode.HALF_UP);
        var subtotal = unitario.multiply(BigDecimal.valueOf(cantidad));
        var cargo = subtotal.multiply(CARGO_SERVICIO).setScale(0, RoundingMode.HALF_UP);
        return new Detalle(unitario, cargo, subtotal.add(cargo));
    }

    public record Detalle(BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total) {}
}
