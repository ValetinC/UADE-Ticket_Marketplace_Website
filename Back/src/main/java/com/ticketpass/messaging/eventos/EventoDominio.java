package com.ticketpass.messaging.eventos;

/** Evento de negocio publicado en el topico. El tipo viaja como propiedad del mensaje JMS. */
public interface EventoDominio {
    default String tipo() { return getClass().getSimpleName(); }
}
