package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioUsuarios;
import com.ticketpass.dto.ActualizarPerfilRequest;
import com.ticketpass.dto.SuscripcionesDto;
import com.ticketpass.dto.UsuarioResponse;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/** Perfil del usuario autenticado. El email identifica al usuario en el JWT, por eso no se puede cambiar aca. */
@RestController
@RequestMapping("/api/v1/usuarios/me")
public class UsuarioController {
    private final ServicioUsuarios usuarios;
    public UsuarioController(ServicioUsuarios usuarios) { this.usuarios = usuarios; }

    @GetMapping
    public UsuarioResponse obtener(Authentication auth) { return UsuarioResponse.from(usuarios.buscarPorEmail(auth.getName())); }

    @PatchMapping
    public UsuarioResponse actualizar(Authentication auth, @Valid @RequestBody ActualizarPerfilRequest request) {
        return UsuarioResponse.from(usuarios.actualizarNombre(auth.getName(), request.nombre()));
    }

    @GetMapping("/suscripciones")
    public SuscripcionesDto suscripciones(Authentication auth) { return SuscripcionesDto.from(usuarios.buscarPorEmail(auth.getName())); }

    /** Reemplaza las suscripciones. Si se activa alguna nueva, la confirmacion por correo sale de forma asincronica. */
    @PutMapping("/suscripciones")
    public SuscripcionesDto actualizarSuscripciones(Authentication auth, @RequestBody SuscripcionesDto request) {
        var cambio = usuarios.actualizarSuscripciones(auth.getName(), request.noticias(), request.promociones(), request.sorteos());
        return SuscripcionesDto.from(cambio.usuario());
    }
}
