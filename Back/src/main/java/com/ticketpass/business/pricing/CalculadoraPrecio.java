package com.ticketpass.business.pricing;

import java.math.BigDecimal;
import java.math.RoundingMode;
import org.springframework.stereotype.Component;

/**
 * Calcula el precio de una compra en el servidor (nunca se confia en el precio que manda el cliente).
 * Redondea a pesos enteros igual que el frontend: precio unitario = base x multiplicador del sector,
 * cargo por servicio = 8% del subtotal.
 */
@Component
public class CalculadoraPrecio {
    static final BigDecimal CARGO_SERVICIO = new BigDecimal("0.08");

    public Detalle calcular(BigDecimal precioBase, Sector sector, int cantidad) {
        var unitario = precioBase.multiply(sector.getMultiplicador()).setScale(0, RoundingMode.HALF_UP);
        var subtotal = unitario.multiply(BigDecimal.valueOf(cantidad));
        var cargo = subtotal.multiply(CARGO_SERVICIO).setScale(0, RoundingMode.HALF_UP);
        return new Detalle(unitario, cargo, subtotal.add(cargo));
    }

    public record Detalle(BigDecimal precioUnitario, BigDecimal cargoServicio, BigDecimal total) {}
}
