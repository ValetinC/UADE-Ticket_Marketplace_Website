package com.ticketpass.business.pricing;

import java.math.BigDecimal;
import java.util.Arrays;

/** Sectores de un evento. El precio de la entrada es el precio base del evento por el multiplicador del sector. */
public enum Sector {
    CAMPO_VIP("campo-vip", "Campo VIP", "1.4"),
    CAMPO_GENERAL("campo-general", "Campo General", "1.0"),
    PLATEA_BAJA("platea-baja", "Platea Baja", "1.2"),
    PLATEA_ALTA("platea-alta", "Platea Alta", "0.8");

    /** Valores aceptados en el request, para la validacion del DTO. */
    public static final String IDS = "campo-vip|campo-general|platea-baja|platea-alta";

    private final String id;
    private final String nombre;
    private final BigDecimal multiplicador;

    Sector(String id, String nombre, String multiplicador) { this.id = id; this.nombre = nombre; this.multiplicador = new BigDecimal(multiplicador); }

    public String getId() { return id; }
    public String getNombre() { return nombre; }
    public BigDecimal getMultiplicador() { return multiplicador; }

    public static Sector desdeId(String id) {
        return Arrays.stream(values()).filter(s -> s.id.equalsIgnoreCase(id)).findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Sector no soportado: " + id));
    }
}
