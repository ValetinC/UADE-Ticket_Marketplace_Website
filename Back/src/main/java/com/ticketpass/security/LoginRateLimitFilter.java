package com.ticketpass.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class LoginRateLimitFilter extends OncePerRequestFilter {
    private static final int MAX_ATTEMPTS = 10;
    private static final long WINDOW_MILLIS = Duration.ofMinutes(1).toMillis();
    private final Cache<String, AttemptWindow> attempts = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterAccess(Duration.ofMinutes(2))
        .build();
    private final ObjectMapper objectMapper;

    public LoginRateLimitFilter(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !request.getRequestURI().endsWith("/api/v1/auth/login");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long now = System.currentTimeMillis();
        AtomicBoolean limited = new AtomicBoolean();
        AtomicLong retryAfterSeconds = new AtomicLong();
        attempts.asMap().compute(request.getRemoteAddr(), (ip, window) -> {
            if (window == null || now - window.startedAtMillis() >= WINDOW_MILLIS) {
                return new AttemptWindow(now, 1);
            }
            if (window.attempts() >= MAX_ATTEMPTS) {
                limited.set(true);
                retryAfterSeconds.set(Math.max(1, (window.startedAtMillis() + WINDOW_MILLIS - now + 999) / 1000));
                return window;
            }
            return new AttemptWindow(window.startedAtMillis(), window.attempts() + 1);
        });

        if (!limited.get()) {
            chain.doFilter(request, response);
            return;
        }

        var problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS,
            "Demasiados intentos de inicio de sesion. Espera antes de volver a intentar.");
        problem.setType(URI.create("https://ticketpass.com/problemas/limite-de-intentos"));
        problem.setTitle("Demasiados intentos");
        problem.setInstance(URI.create(request.getRequestURI()));
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader("Retry-After", Long.toString(retryAfterSeconds.get()));
        response.setContentType("application/problem+json");
        objectMapper.writeValue(response.getOutputStream(), problem);
    }

    private record AttemptWindow(long startedAtMillis, int attempts) {}
}
