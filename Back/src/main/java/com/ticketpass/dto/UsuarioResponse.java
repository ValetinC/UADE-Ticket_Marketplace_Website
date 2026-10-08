package com.ticketpass.dto;

import com.ticketpass.data.entity.Usuario;
import java.time.LocalDate;

public record UsuarioResponse(Long id, String nombre, String email, String rol, LocalDate fechaRegistro) {
    public static UsuarioResponse from(Usuario u) { return new UsuarioResponse(u.getId(), u.getNombre(), u.getEmail(), u.getRol().name(), u.getFechaRegistro()); }
}
