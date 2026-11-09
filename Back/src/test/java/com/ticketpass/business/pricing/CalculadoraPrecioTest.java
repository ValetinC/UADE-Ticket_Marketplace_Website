package com.ticketpass.business.pricing;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class CalculadoraPrecioTest {
    private final CalculadoraPrecio calculadora = new CalculadoraPrecio();

    @Test
    void campoVipCoincideConLoQueMuestraElFrontend() {
        // Techno Dimensions ($4.200) en Campo VIP: el frontend muestra $5.880 + $470 de servicio = $6.350
        var detalle = calculadora.calcular(new BigDecimal("4200.00"), Sector.CAMPO_VIP, 1);
        assertEquals(new BigDecimal("5880"), detalle.precioUnitario().stripTrailingZeros().setScale(0));
        assertEquals(new BigDecimal("470"), detalle.cargoServicio());
        assertEquals(new BigDecimal("6350"), detalle.total().stripTrailingZeros().setScale(0));
    }

    @Test
    void elCargoSeCalculaSobreElSubtotalDeTodasLasEntradas() {
        // 3 x Platea Alta de $5.500: 3 x 4.400 = 13.200 + 8% (1.056) = 14.256
        var detalle = calculadora.calcular(new BigDecimal("5500.00"), Sector.PLATEA_ALTA, 3);
        assertEquals(new BigDecimal("1056"), detalle.cargoServicio());
        assertEquals(new BigDecimal("14256"), detalle.total().stripTrailingZeros().setScale(0));
    }

    @Test
    void redondeaAPesosEnterosComoElFrontend() {
        // 4.199 x 1,2 = 5.038,8 -> 5.039 (Math.round en el frontend); 8% de 5.039 = 403,12 -> 403
        var detalle = calculadora.calcular(new BigDecimal("4199"), Sector.PLATEA_BAJA, 1);
        assertEquals(new BigDecimal("5039"), detalle.precioUnitario().stripTrailingZeros().setScale(0));
        assertEquals(new BigDecimal("403"), detalle.cargoServicio());
    }

    @Test
    void calculaElPrecioDeTodosLosSectores() {
        assertEquals(new BigDecimal("5500"), calculadora.calcular(new BigDecimal("5500"), Sector.CAMPO_GENERAL, 1).precioUnitario());
        assertEquals(new BigDecimal("7700"), calculadora.calcular(new BigDecimal("5500"), Sector.CAMPO_VIP, 1).precioUnitario());
        assertEquals(new BigDecimal("6600"), calculadora.calcular(new BigDecimal("5500"), Sector.PLATEA_BAJA, 1).precioUnitario());
        assertEquals(new BigDecimal("4400"), calculadora.calcular(new BigDecimal("5500"), Sector.PLATEA_ALTA, 1).precioUnitario());
    }

    @Test
    void rechazaPrecioYCantidadFueraDeRango() {
        assertThrows(IllegalArgumentException.class,
            () -> calculadora.calcular(BigDecimal.ZERO, Sector.CAMPO_GENERAL, 1));
        assertThrows(IllegalArgumentException.class,
            () -> calculadora.calcular(new BigDecimal("1000"), null, 1));
        assertThrows(IllegalArgumentException.class,
            () -> calculadora.calcular(new BigDecimal("1000"), Sector.CAMPO_GENERAL, 0));
        assertThrows(IllegalArgumentException.class,
            () -> calculadora.calcular(new BigDecimal("1000"), Sector.CAMPO_GENERAL, -1));
    }

    @Test
    void resuelveSectoresSinDistinguirMayusculasYRechazaLosDesconocidos() {
        assertEquals(Sector.CAMPO_VIP, Sector.desdeId("CAMPO-VIP"));
        assertThrows(IllegalArgumentException.class, () -> Sector.desdeId("sector-inexistente"));
    }
}
