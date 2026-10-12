package com.ticketpass.business.services;

import com.ticketpass.business.pricing.Sector;
import java.util.ArrayList;
import java.util.List;

public final class MapaAsientos {
    private static final List<Sector> SECTORES = List.of(Sector.PLATEA_BAJA, Sector.PLATEA_ALTA);
    private static final List<String> FILAS = List.of("A", "B", "C", "D", "E", "F");
    private static final int ASIENTOS_POR_FILA = 8;

    private MapaAsientos() {}

    public static List<String> generar() {
        List<String> asientos = new ArrayList<>();
        for (Sector sector : SECTORES) {
            String prefijo = sector.getId();
            for (String fila : FILAS) {
                for (int numero = 1; numero <= ASIENTOS_POR_FILA; numero++) {
                    asientos.add("%s-%s-%02d".formatted(prefijo, fila, numero));
                }
            }
        }
        return List.copyOf(asientos);
    }

    public static boolean perteneceASector(String asiento, Sector sector) {
        return asiento.startsWith(sector.getId() + "-");
    }
}
