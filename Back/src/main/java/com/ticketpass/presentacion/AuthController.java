package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioUsuarios;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.dto.AuthResponse;
import com.ticketpass.dto.LoginRequest;
import com.ticketpass.dto.RegistroRequest;
import com.ticketpass.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final ServicioUsuarios usuarios;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, ServicioUsuarios usuarios, JwtService jwtService) {
        this.authenticationManager = authenticationManager; this.usuarios = usuarios; this.jwtService = jwtService;
    }

    @PostMapping("/registro")
    public ResponseEntity<AuthResponse> registrar(@Valid @RequestBody RegistroRequest request) {
        Usuario usuario = usuarios.registrar(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(respuesta(usuario));
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        return respuesta(usuarios.buscarPorEmail(request.email()));
    }

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(jwtService.generar(usuario), usuario.getId(), usuario.getNombre(), usuario.getEmail(), usuario.getRol().name());
    }
}
