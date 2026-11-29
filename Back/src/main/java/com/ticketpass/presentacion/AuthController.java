package com.ticketpass.presentacion;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.business.services.ServicioUsuarios;
import com.ticketpass.business.services.IGestorUsuarios;
import com.ticketpass.data.entity.Usuario;
import com.ticketpass.dto.AuthResponse;
import com.ticketpass.dto.LoginRequest;
import com.ticketpass.dto.ReenviarCodigoRequest;
import com.ticketpass.dto.RegistroPendienteResponse;
import com.ticketpass.dto.RegistroRequest;
import com.ticketpass.dto.VerificarEmailRequest;
import com.ticketpass.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.*;

/**
 * Registro en dos pasos: /registro crea la cuenta y envia un codigo de 6 digitos al email;
 * /verificar lo valida y recien ahi entrega el JWT. Sin email validado no se puede iniciar sesion.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final IGestorUsuarios usuarios;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, IGestorUsuarios usuarios, JwtService jwtService) {
        this.authenticationManager = authenticationManager; this.usuarios = usuarios; this.jwtService = jwtService;
    }

    @PostMapping("/registro")
    public ResponseEntity<RegistroPendienteResponse> registrar(@Valid @RequestBody RegistroRequest request) {
        var emitido = usuarios.registrar(request);
        boolean enviado = usuarios.enviarCodigo(emitido);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
            .body(new RegistroPendienteResponse(emitido.usuario().getEmail(), enviado, ServicioUsuarios.MINUTOS_VALIDEZ_CODIGO));
    }

    @PostMapping("/verificar")
    public AuthResponse verificar(@Valid @RequestBody VerificarEmailRequest request) {
        return respuesta(usuarios.verificar(request.email(), request.codigo()));
    }

    /** Siempre responde 202, exista o no la cuenta, para no revelar que emails estan registrados. */
    @PostMapping("/reenviar-codigo")
    public ResponseEntity<Void> reenviarCodigo(@Valid @RequestBody ReenviarCodigoRequest request) {
        usuarios.nuevoCodigo(request.email()).ifPresent(usuarios::enviarCodigo);
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/login")
    public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(request.email(), request.password()));
        var usuario = usuarios.buscarPorEmail(request.email());
        // La contrasena es correcta, pero la cuenta todavia no valido su email
        if (!usuario.isEmailVerificado())
            throw new ReglaNegocioException(HttpStatus.FORBIDDEN, "email-no-verificado", "Email sin validar",
                "Validá tu correo con el código que te enviamos para poder ingresar.");
        return respuesta(usuario);
    }

    private AuthResponse respuesta(Usuario usuario) {
        return new AuthResponse(jwtService.generar(usuario), usuario.getId(), usuario.getNombre(), usuario.getEmail(), usuario.getRol().name());
    }
}
