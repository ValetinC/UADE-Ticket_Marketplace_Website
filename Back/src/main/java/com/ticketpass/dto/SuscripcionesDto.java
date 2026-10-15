package com.ticketpass.dto;

import com.ticketpass.data.entity.Usuario;

/** Correos opcionales a los que el usuario se suscribe. Los de compra y validacion se envian siempre. */
public record SuscripcionesDto(boolean noticias, boolean promociones, boolean sorteos) {
    public static SuscripcionesDto from(Usuario u) { return new SuscripcionesDto(u.isSuscritoNoticias(), u.isSuscritoPromociones(), u.isSuscritoSorteos()); }
}
