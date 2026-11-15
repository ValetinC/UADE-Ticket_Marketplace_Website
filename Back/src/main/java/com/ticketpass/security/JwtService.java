package com.ticketpass.security;

import com.ticketpass.data.entity.Usuario;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Date;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private final String secret;
    private final long expirationMs;
    public JwtService(@Value("${app.jwt.secret:}") String secret, @Value("${app.jwt.expiration-ms}") long expirationMs) {
        this.secret = secretoValido(secret);
        this.expirationMs = expirationMs;
    }

    /** Sin secreto configurado se genera uno al azar (sirve para un clon limpio); uno corto se rechaza al arrancar. */
    private static String secretoValido(String secret) {
        if (secret == null || secret.isBlank()) {
            var bytes = new byte[48];
            new SecureRandom().nextBytes(bytes);
            log.warn("No hay JWT_SECRET ni Back/secretos.properties: se usa una clave al azar y las sesiones se cierran al reiniciar.");
            return Base64.getEncoder().encodeToString(bytes);
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32)
            throw new IllegalStateException("app.jwt.secret debe tener al menos 32 caracteres (ver Back/secretos.properties.example).");
        return secret;
    }
    public String generar(Usuario usuario) {
        Date ahora = new Date();
        return Jwts.builder().subject(usuario.getEmail()).claim("rol", usuario.getRol().name()).issuedAt(ahora)
            .expiration(new Date(ahora.getTime() + expirationMs)).signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }
    public String extraerEmail(String token) { return Jwts.parser().verifyWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).build().parseSignedClaims(token).getPayload().getSubject(); }
}
