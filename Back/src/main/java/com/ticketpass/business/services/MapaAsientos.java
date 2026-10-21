package com.ticketpass.business.services;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.entity.SectorEvento;
import java.util.ArrayList;
import java.util.List;

/** Asientos de los sectores numerados: "<codigo del sector>-<fila>-<numero>", por ejemplo "platea-baja-C-05". */
public final class MapaAsientos {
    private MapaAsientos() {}

    /** Las filas se nombran con letras: A, B, C... (hasta 26). */
    public static String fila(int indice) { return String.valueOf((char) ('A' + indice)); }

    public static List<String> generar(String codigo, int filas, int asientosPorFila) {
        List<String> asientos = new ArrayList<>();
        for (int f = 0; f < filas; f++)
            for (int numero = 1; numero <= asientosPorFila; numero++)
                asientos.add("%s-%s-%02d".formatted(codigo, fila(f), numero));
        return List.copyOf(asientos);
    }

    public static List<String> generar(SectorEvento sector) {
        return sector.isNumerado() ? generar(sector.getCodigo(), sector.getFilas(), sector.getAsientosPorFila()) : List.of();
    }

    /** Todos los asientos del evento, de todos sus sectores numerados. */
    public static List<String> generar(Evento evento) {
        return evento.getSectores().stream().flatMap(s -> generar(s).stream()).toList();
    }

    public static boolean perteneceASector(String asiento, String codigoSector) {
        return asiento.startsWith(codigoSector + "-");
    }
}
