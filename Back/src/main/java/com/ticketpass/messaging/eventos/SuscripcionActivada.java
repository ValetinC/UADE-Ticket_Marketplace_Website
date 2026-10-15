package com.ticketpass.messaging.eventos;

import java.util.List;

/** El usuario activo uno o mas temas de correos (noticias, promociones, sorteos). */
public record SuscripcionActivada(Long usuarioId, String email, String nombre, List<String> temas) implements EventoDominio {
    public static final String TIPO = "SuscripcionActivada";
}
