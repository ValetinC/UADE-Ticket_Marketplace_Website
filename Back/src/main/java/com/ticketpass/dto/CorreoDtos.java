package com.ticketpass.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

/** Correos manuales del panel de administracion. */
public final class CorreoDtos {
    private CorreoDtos() {}

    /**
     * destino "persona": se usa email. destino "suscriptores": se usan los temas (noticias, promociones, sorteos) y le
     * llega a quien este suscripto a al menos uno. El boton es opcional, pero si tiene texto necesita la URL.
     */
    public record EnvioRequest(
        @NotBlank @Pattern(regexp = "persona|suscriptores", message = "El destino tiene que ser una persona o los suscriptores") String destino,
        @Email(message = "El correo del destinatario no es válido") String email,
        List<@Pattern(regexp = "noticias|promociones|sorteos", message = "Tema de suscripción inválido") String> temas,
        @NotBlank(message = "El asunto es obligatorio") @Size(max = 150, message = "El asunto puede tener hasta 150 caracteres") String asunto,
        @NotBlank(message = "El mensaje es obligatorio") @Size(max = 5000, message = "El mensaje puede tener hasta 5000 caracteres") String mensaje,
        @Size(max = 40, message = "El texto del botón puede tener hasta 40 caracteres") String textoBoton,
        @Size(max = 500) @Pattern(regexp = "^$|https?://.+", message = "El enlace del botón tiene que empezar con http:// o https://") String urlBoton) {}

    /** Datos para armar el envio: cuantos suscriptores hay por tema y las cuentas, para elegir un destinatario. */
    public record Audiencia(long noticias, long promociones, long sorteos, List<Destinatario> usuarios) {}

    public record Destinatario(String nombre, String email, boolean verificado, boolean noticias, boolean promociones, boolean sorteos) {}

    /** enviados: los que ya salieron; el resto esta en la cola (o fallo y espera reintento). */
    public record EnvioResponse(Long id, LocalDateTime fecha, String asunto, String destino, int destinatarios, int enviados, String autor) {}
}
