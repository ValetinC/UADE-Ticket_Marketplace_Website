package com.ticketpass.business.services;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.util.HashSet;
import java.util.Set;
import org.junit.jupiter.api.Test;

class ServicioSectoresTest {
    @Test
    void elCodigoSaleDelNombreSinTildesNiEspacios() {
        assertEquals("platea-alta-norte", ServicioSectores.codigoUnico("Platea Alta Norte", new HashSet<>()));
        assertEquals("campo-vip-ultimas-filas", ServicioSectores.codigoUnico("  Campo VIP (últimas filas) ", new HashSet<>()));
    }

    @Test
    void noRepiteCodigosDentroDelEvento() {
        var usados = new HashSet<>(Set.of("campo"));
        assertEquals("campo-2", ServicioSectores.codigoUnico("Campo", usados));
        assertEquals("campo-3", ServicioSectores.codigoUnico("Campo", usados));
    }
}
