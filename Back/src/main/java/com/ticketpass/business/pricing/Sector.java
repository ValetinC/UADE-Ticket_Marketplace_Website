package com.ticketpass.business.pricing;

import java.math.BigDecimal;

/**
 * Tipos de entrada que tenian todos los eventos antes de que el admin pudiera definirlos por evento. Se usan como
 * plantilla para migrar los eventos existentes: el precio es el precio base del evento por el multiplicador.
 */
public enum Sector {
    CAMPO_VIP("campo-vip", "Campo VIP", "1.4", "Acceso al área exclusiva frente al escenario"),
    CAMPO_GENERAL("campo-general", "Campo General", "1.0", "Área de campo con vista al escenario"),
    PLATEA_BAJA("platea-baja", "Platea Baja", "1.2", "Asientos numerados con excelente vista"),
    PLATEA_ALTA("platea-alta", "Platea Alta", "0.8", "Asientos numerados nivel superior");

    private final String id;
    private final String nombre;
    private final BigDecimal multiplicador;
    private final String descripcion;

    Sector(String id, String nombre, String multiplicador, String descripcion) {
        this.id = id; this.nombre = nombre; this.multiplicador = new BigDecimal(multiplicador); this.descripcion = descripcion;
    }

    public String getId() { return id; }
    public String getNombre() { return nombre; }
    public BigDecimal getMultiplicador() { return multiplicador; }
    public String getDescripcion() { return descripcion; }
}
