package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioResenas;
import com.ticketpass.business.services.IGestorResenas;
import com.ticketpass.dto.ResenaDtos.ReporteRequest;
import com.ticketpass.dto.ResenaDtos.ResenaRequest;
import com.ticketpass.dto.ResenaDtos.ResenaResponse;
import com.ticketpass.dto.ResenaDtos.ValoracionRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

/**
 * Reseñas. Leerlas es publico (GET /eventos/{id}/resenas); escribir es solo de clientes,
 * y cada uno edita o borra las suyas. La respuesta y la moderacion estan en AdminController.
 */
@RestController
@RequestMapping("/api/v1")
public class ResenaController {
    private final IGestorResenas resenas;
    public ResenaController(IGestorResenas resenas) { this.resenas = resenas; }

    @GetMapping("/eventos/{eventoId}/resenas")
    public List<ResenaResponse> delEvento(@PathVariable Long eventoId, Authentication auth) { return resenas.listar(eventoId, email(auth)); }

    @GetMapping("/resenas")
    public List<ResenaResponse> todas(Authentication auth) { return resenas.listar(null, email(auth)); }

    @PostMapping("/eventos/{eventoId}/resenas")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResponseEntity<ResenaResponse> crear(@PathVariable Long eventoId, @Valid @RequestBody ResenaRequest pedido, Authentication auth) {
        var creada = resenas.crear(auth.getName(), eventoId, pedido);
        return ResponseEntity.created(URI.create("/api/v1/resenas/" + creada.id())).body(creada);
    }

    @PutMapping("/resenas/{id}")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResenaResponse editar(@PathVariable Long id, @Valid @RequestBody ResenaRequest pedido, Authentication auth) { return resenas.editar(auth.getName(), id, pedido); }

    @DeleteMapping("/resenas/{id}")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResponseEntity<Void> eliminar(@PathVariable Long id, Authentication auth) {
        resenas.eliminar(auth.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/resenas/{id}/reportes")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResponseEntity<Void> reportar(@PathVariable Long id, @Valid @RequestBody ReporteRequest pedido, Authentication auth) {
        resenas.reportar(auth.getName(), id, pedido.motivo());
        return ResponseEntity.noContent().build();
    }

    /** PUT idempotente: deja el voto del usuario en el valor indicado (o lo quita con null). */
    @PutMapping("/resenas/{id}/valoracion")
    @PreAuthorize("hasRole('CLIENTE')")
    public ResenaResponse valorar(@PathVariable Long id, @Valid @RequestBody ValoracionRequest pedido, Authentication auth) {
        return resenas.valorar(auth.getName(), id, pedido.valor());
    }

    private static String email(Authentication auth) { return auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName()) ? null : auth.getName(); }
}
