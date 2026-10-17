package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioAdmin;
import com.ticketpass.business.services.ServicioEventos;
import com.ticketpass.dto.AdminDtos.EventoAdmin;
import com.ticketpass.dto.AdminDtos.Mensajeria;
import com.ticketpass.dto.EventoRequest;
import com.ticketpass.dto.EventoResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.ResponseEntity;
import com.ticketpass.dto.AdminDtos.Reintento;
import com.ticketpass.dto.AdminDtos.Resumen;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Panel de administracion. Todo el controlador exige el rol ADMIN (ademas de la regla /api/v1/admin/** de SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final ServicioEventos eventos;
    private final ServicioAdmin admin;
    public AdminController(ServicioEventos eventos, ServicioAdmin admin) { this.eventos = eventos; this.admin = admin; }

    @GetMapping("/resumen")
    public Resumen resumen() { return admin.resumen(); }

    /** Estado de la mensajeria: suscripciones del topico, DLQ, outbox y notificaciones SOAP. */
    @GetMapping("/mensajeria")
    public Mensajeria mensajeria() { return admin.mensajeria(); }

    /** Devuelve a su cola los mensajes de la DLQ (por ejemplo, cuando el servidor de correo vuelve a funcionar). */
    @PostMapping("/mensajeria/dlq/reintentar")
    public Reintento reintentarDlq() { return admin.reintentarDlq(); }

    /** Todos los eventos, incluidos los dados de baja, con sus entradas vendidas. */
    @GetMapping("/eventos")
    public List<EventoAdmin> eventos() { return admin.eventos(); }

    @PostMapping("/eventos")
    public ResponseEntity<EventoResponse> crearEvento(@Valid @RequestBody EventoRequest request) {
        var creado = eventos.crear(request);
        return ResponseEntity.created(URI.create("/api/v1/eventos/" + creado.getId())).body(EventoResponse.from(creado));
    }

    @PutMapping("/eventos/{id}")
    public EventoResponse editarEvento(@PathVariable Long id, @Valid @RequestBody EventoRequest request) {
        return EventoResponse.from(eventos.actualizar(id, request));
    }

    /** Baja logica: el evento deja de venderse y de listarse; las entradas vendidas siguen siendo validas. */
    @DeleteMapping("/eventos/{id}")
    public ResponseEntity<Void> darDeBajaEvento(@PathVariable Long id) {
        eventos.darDeBaja(id);
        return ResponseEntity.noContent().build();
    }
}
