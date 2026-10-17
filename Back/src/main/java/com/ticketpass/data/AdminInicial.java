package com.ticketpass.data;

import com.ticketpass.data.entity.Usuario;
import com.ticketpass.data.repository.UsuarioRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Crea la cuenta administradora al arrancar, con los datos de app.admin.* (Back/admin.properties).
 * Si el email ya existe, la promueve a ADMIN y le pone la contrasena del archivo (el archivo manda: para
 * cambiar la contrasena del admin se edita ahi y se reinicia). Sin configuracion no hace nada.
 */
@Component
public class AdminInicial implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);
    private final UsuarioRepository usuarios;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String nombre;

    public AdminInicial(UsuarioRepository usuarios, PasswordEncoder passwordEncoder,
                        @Value("${app.admin.email:}") String email, @Value("${app.admin.password:}") String password,
                        @Value("${app.admin.nombre:Administracion}") String nombre) {
        this.usuarios = usuarios;
        this.passwordEncoder = passwordEncoder;
        this.email = email.trim();
        this.password = password;
        this.nombre = nombre;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (email.isEmpty() || password.isBlank()) {
            log.info("Sin cuenta administradora configurada (ver Back/admin.properties.example)");
            return;
        }
        if (password.length() < 6) {
            log.warn("La contrasena de app.admin.password debe tener al menos 6 caracteres; no se toca la cuenta administradora");
            return;
        }
        var existente = usuarios.findByEmail(email);
        if (existente.isPresent()) {
            var usuario = existente.get();
            if (usuario.getRol() != Usuario.Rol.ADMIN || !usuario.isEmailVerificado()) {
                usuario.setRol(Usuario.Rol.ADMIN);
                usuario.setEmailVerificado(true);
                log.info("La cuenta {} ahora es administradora", email);
            }
            if (!passwordEncoder.matches(password, usuario.getPassword())) {
                usuario.setPassword(passwordEncoder.encode(password));
                log.info("Contrasena de la cuenta administradora {} actualizada desde admin.properties", email);
            }
            return;
        }
        var admin = new Usuario(nombre, email, passwordEncoder.encode(password), Usuario.Rol.ADMIN);
        admin.setEmailVerificado(true);
        usuarios.save(admin);
        log.info("Cuenta administradora creada: {}", email);
    }
}
