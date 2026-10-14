package com.ticketpass.business.services;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.ticketpass.business.pricing.Sector;
import java.util.HashSet;
import org.junit.jupiter.api.Test;

class MapaAsientosTest {
    @Test
    void generaAsientosUnicosParaAmbosSectores() {
        var asientos = MapaAsientos.generar();

        assertEquals(96, asientos.size());
        assertEquals(96, new HashSet<>(asientos).size());
        assertEquals(48, asientos.stream().filter(id -> id.startsWith("platea-baja-")).count());
        assertEquals(48, asientos.stream().filter(id -> id.startsWith("platea-alta-")).count());
    }

    @Test
    void validaQueElAsientoCorrespondaAlSectorComprado() {
        assertTrue(MapaAsientos.perteneceASector("platea-baja-A-01", Sector.PLATEA_BAJA));
        assertFalse(MapaAsientos.perteneceASector("platea-alta-A-01", Sector.PLATEA_BAJA));
    }
}
