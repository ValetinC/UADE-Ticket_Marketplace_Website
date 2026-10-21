package com.ticketpass.messaging.eventos;

/**
 * Un correo escrito por el admin, para un destinatario. motivo: por que lo recibe (se muestra al pie del correo).
 * nombre puede ser null si el destinatario no tiene cuenta.
 */
public record CorreoManual(Long envioId, String email, String nombre, String asunto, String mensaje,
                           String textoBoton, String urlBoton, String motivo) implements EventoDominio {
    public static final String TIPO = "CorreoManual";
}
