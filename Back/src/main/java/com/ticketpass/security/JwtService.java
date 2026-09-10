package com.ticketpass.security;

import com.ticketpass.data.entity.Usuario;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class JwtService {
    private final String secret;
    private final long expirationMs;
    public JwtService(@Value("${app.jwt.secret}") String secret, @Value("${app.jwt.expiration-ms}") long expirationMs) { this.secret = secret; this.expirationMs = expirationMs; }
    public String generar(Usuario usuario) {
        Date ahora = new Date();
        return Jwts.builder().subject(usuario.getEmail()).claim("rol", usuario.getRol().name()).issuedAt(ahora)
            .expiration(new Date(ahora.getTime() + expirationMs)).signWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).compact();
    }
    public String extraerEmail(String token) { return Jwts.parser().verifyWith(Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8))).build().parseSignedClaims(token).getPayload().getSubject(); }
}
