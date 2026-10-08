package com.ticketpass.business.services;

import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.repository.UsuarioRepository;
import com.ticketpass.dto.RegistroRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServicioUsuarios {
    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;

    public ServicioUsuarios(UsuarioRepository usuarios, PasswordEncoder passwordEncoder) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Usuario registrar(RegistroRequest request) {
        if (usuarios.existsByEmail(request.email())) throw new IllegalArgumentException("El email ya está registrado");
        return usuarios.save(new Usuario(request.nombre(), request.email(), passwordEncoder.encode(request.password()), Usuario.Rol.CLIENTE));
    }

    @Transactional
    public Usuario actualizarNombre(String email, String nombre) {
        var usuario = buscarPorEmail(email);
        usuario.setNombre(nombre.trim());
        return usuario;
    }

    public Usuario buscarPorEmail(String email) {
        return usuarios.findByEmail(email).orElseThrow(() -> new IllegalArgumentException("Credenciales inválidas"));
    }
}
