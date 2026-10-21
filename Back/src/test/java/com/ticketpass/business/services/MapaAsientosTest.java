package com.ticketpass.business.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashSet;
import org.junit.jupiter.api.Test;

class MapaAsientosTest {
    @Test
    void generaUnAsientoUnicoPorFilaYNumero() {
        var asientos = MapaAsientos.generar("platea-baja", 6, 8);

        assertEquals(48, asientos.size());
        assertEquals(48, new HashSet<>(asientos).size());
        assertEquals("platea-baja-A-01", asientos.get(0));
        assertEquals("platea-baja-F-08", asientos.get(47));
    }

    @Test
    void validaQueElAsientoCorrespondaAlSectorComprado() {
        assertTrue(MapaAsientos.perteneceASector("platea-baja-A-01", "platea-baja"));
        assertFalse(MapaAsientos.perteneceASector("platea-alta-A-01", "platea-baja"));
    }
}
