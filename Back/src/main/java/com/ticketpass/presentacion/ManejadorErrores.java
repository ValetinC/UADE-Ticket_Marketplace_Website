package com.ticketpass.presentacion;

import com.ticketpass.business.ReglaNegocioException;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce las excepciones de negocio a respuestas Problem Details (RFC 9457). */
@RestControllerAdvice
public class ManejadorErrores {
    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ProblemDetail> reglaNegocio(ReglaNegocioException e, HttpServletRequest request) {
        var problema = ProblemDetail.forStatusAndDetail(e.getStatus(), e.getMessage());
        problema.setType(URI.create("https://ticketpass.com/problemas/" + e.getTipo()));
        problema.setTitle(e.getTitulo());
        problema.setInstance(URI.create(request.getRequestURI()));
        return ResponseEntity.status(e.getStatus()).body(problema);
    }
}
