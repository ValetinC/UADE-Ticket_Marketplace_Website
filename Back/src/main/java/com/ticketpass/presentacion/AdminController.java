package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioAdmin;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.dto.AdminDtos.Mensajeria;
import com.ticketpass.dto.AdminDtos.Reintento;
import com.ticketpass.dto.AdminDtos.Resumen;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** Panel de administracion. Todo el controlador exige el rol ADMIN (ademas de la regla /api/v1/admin/** de SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {
    private final EventoRepository eventos;
    private final ServicioAdmin admin;
    public AdminController(EventoRepository eventos, ServicioAdmin admin) { this.eventos = eventos; this.admin = admin; }

    @GetMapping("/resumen")
    public Resumen resumen() { return admin.resumen(); }

    /** Estado de la mensajeria: suscripciones del topico, DLQ, outbox y notificaciones SOAP. */
    @GetMapping("/mensajeria")
    public Mensajeria mensajeria() { return admin.mensajeria(); }

    /** Devuelve a su cola los mensajes de la DLQ (por ejemplo, cuando el servidor de correo vuelve a funcionar). */
    @PostMapping("/mensajeria/dlq/reintentar")
    public Reintento reintentarDlq() { return admin.reintentarDlq(); }

    @DeleteMapping("/eventos/{id}")
    public void eliminarEvento(@PathVariable Long id) { eventos.deleteById(id); }
}
