package com.ticketpass.presentacion;

import com.ticketpass.business.correo.ServicioCorreo;
import com.ticketpass.business.services.ServicioUsuarios;
import com.ticketpass.dto.ActualizarPerfilRequest;
import com.ticketpass.dto.SuscripcionesDto;
import com.ticketpass.dto.UsuarioResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.mail.MailException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Perfil del usuario autenticado. El email identifica al usuario en el JWT, por eso no se puede cambiar aca. */
@RestController
@RequestMapping("/api/v1/usuarios/me")
public class UsuarioController {
    private static final Logger log = LoggerFactory.getLogger(UsuarioController.class);
    private final ServicioUsuarios usuarios;
    private final ServicioCorreo correo;
    public UsuarioController(ServicioUsuarios usuarios, ServicioCorreo correo) { this.usuarios = usuarios; this.correo = correo; }

    @GetMapping
    public UsuarioResponse obtener(Authentication auth) { return UsuarioResponse.from(usuarios.buscarPorEmail(auth.getName())); }

    @PatchMapping
    public UsuarioResponse actualizar(Authentication auth, @Valid @RequestBody ActualizarPerfilRequest request) {
        return UsuarioResponse.from(usuarios.actualizarNombre(auth.getName(), request.nombre()));
    }

    @GetMapping("/suscripciones")
    public SuscripcionesDto suscripciones(Authentication auth) { return SuscripcionesDto.from(usuarios.buscarPorEmail(auth.getName())); }

    /** Reemplaza las suscripciones. Si se activa alguna nueva, se confirma por correo (sin bloquear el cambio si el envio falla). */
    @PutMapping("/suscripciones")
    public SuscripcionesDto actualizarSuscripciones(Authentication auth, @RequestBody SuscripcionesDto request) {
        var cambio = usuarios.actualizarSuscripciones(auth.getName(), request.noticias(), request.promociones(), request.sorteos());
        if (!cambio.nuevas().isEmpty()) {
            try { correo.enviarConfirmacionSuscripcion(cambio.usuario(), cambio.nuevas()); }
            catch (MailException e) { log.warn("No se pudo confirmar la suscripcion de {}: {}", auth.getName(), e.getMessage()); }
        }
        return SuscripcionesDto.from(cambio.usuario());
    }
}
