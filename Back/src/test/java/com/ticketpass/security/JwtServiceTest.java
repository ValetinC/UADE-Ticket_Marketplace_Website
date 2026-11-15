package com.ticketpass.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.ticketpass.data.entity.Usuario;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.Test;

class JwtServiceTest {
    private static final long UN_DIA = 86_400_000;
    private final Usuario usuario = new Usuario("Ana", "ana@prueba.test", "x", Usuario.Rol.CLIENTE);

    @Test
    void sinSecretoConfiguradoGeneraUnoAlAzarYLosTokensFuncionan() {
        var jwt = new JwtService("", UN_DIA);
        assertEquals("ana@prueba.test", jwt.extraerEmail(jwt.generar(usuario)));
    }

    @Test
    void cadaArranqueSinSecretoUsaUnaClaveDistinta() {
        var token = new JwtService(null, UN_DIA).generar(usuario);
        assertThrows(JwtException.class, () -> new JwtService(null, UN_DIA).extraerEmail(token));
    }

    @Test
    void rechazaUnSecretoDeMenosDe32Caracteres() {
        assertThrows(IllegalStateException.class, () -> new JwtService("corto", UN_DIA));
    }
}
