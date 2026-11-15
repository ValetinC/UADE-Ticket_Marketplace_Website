package com.ticketpass.presentacion;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.data.entity.TransicionInvalida;
import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import java.util.LinkedHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Traduce las excepciones a respuestas Problem Details (RFC 9457): ningun error del cliente sale como 500. */
@RestControllerAdvice
public class ManejadorErrores {
    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ProblemDetail> reglaNegocio(ReglaNegocioException e, HttpServletRequest request) {
        return problema(e.getStatus(), e.getTipo(), e.getTitulo(), e.getMessage(), request);
    }

    /** Patron State: el evento no admite ese cambio en su situacion actual (por ejemplo, cancelar algo ya cancelado). */
    @ExceptionHandler(TransicionInvalida.class)
    public ResponseEntity<ProblemDetail> transicionInvalida(TransicionInvalida e, HttpServletRequest request) {
        var respuesta = problema(HttpStatus.CONFLICT, "cambio-no-permitido", "Cambio no permitido", e.getMessage(), request);
        respuesta.getBody().setProperty("situacion", e.getSituacion().name());
        respuesta.getBody().setProperty("accion", e.getAccion());
        return respuesta;
    }

    /** Bean Validation (@Valid): 400 con el detalle de cada campo en "errores". */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> validacion(MethodArgumentNotValidException e, HttpServletRequest request) {
        var errores = new LinkedHashMap<String, String>();
        e.getBindingResult().getFieldErrors().forEach(f -> errores.putIfAbsent(f.getField(), f.getDefaultMessage()));
        var respuesta = problema(HttpStatus.BAD_REQUEST, "datos-invalidos", "Datos invalidos", String.join(" ", errores.values()), request);
        respuesta.getBody().setProperty("errores", errores);
        return respuesta;
    }

    /** Validaciones de negocio simples (stock insuficiente, sector inexistente, etc.): son culpa del pedido, no del servidor. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ProblemDetail> solicitudInvalida(IllegalArgumentException e, HttpServletRequest request) {
        return problema(HttpStatus.BAD_REQUEST, "solicitud-invalida", "Solicitud invalida", e.getMessage(), request);
    }

    private static ResponseEntity<ProblemDetail> problema(HttpStatus status, String tipo, String titulo, String detalle, HttpServletRequest request) {
        var problema = ProblemDetail.forStatusAndDetail(status, detalle);
        problema.setType(URI.create("https://ticketpass.com/problemas/" + tipo));
        problema.setTitle(titulo);
        problema.setInstance(URI.create(request.getRequestURI()));
        return ResponseEntity.status(status).body(problema);
    }
}
