package com.ticketpass.business.pricing;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class CalculadoraPrecioTest {
    private final CalculadoraPrecio calculadora = new CalculadoraPrecio();

    @Test
    void sumaElCargoPorServicioAlPrecioDelTipoDeEntrada() {
        // Una entrada de $5.880: el frontend muestra $5.880 + $470 de servicio = $6.350
        var detalle = calculadora.calcular(new BigDecimal("5880.00"), 1);
        assertEquals(new BigDecimal("5880"), detalle.precioUnitario().stripTrailingZeros().setScale(0));
        assertEquals(new BigDecimal("470"), detalle.cargoServicio());
        assertEquals(new BigDecimal("6350"), detalle.total().stripTrailingZeros().setScale(0));
    }

    @Test
    void elCargoSeCalculaSobreElSubtotalDeTodasLasEntradas() {
        // 3 x $4.400 = 13.200 + 8% (1.056) = 14.256
        var detalle = calculadora.calcular(new BigDecimal("4400"), 3);
        assertEquals(new BigDecimal("1056"), detalle.cargoServicio());
        assertEquals(new BigDecimal("14256"), detalle.total().stripTrailingZeros().setScale(0));
    }

    @Test
    void redondeaAPesosEnterosComoElFrontend() {
        // $5.038,80 -> 5.039; 8% de 5.039 = 403,12 -> 403
        var detalle = calculadora.calcular(new BigDecimal("5038.80"), 1);
        assertEquals(new BigDecimal("5039"), detalle.precioUnitario().stripTrailingZeros().setScale(0));
        assertEquals(new BigDecimal("403"), detalle.cargoServicio());
    }
}
