package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioAdmin;
import com.ticketpass.business.services.ServicioEventos;
import com.ticketpass.business.services.ServicioResenas;
import com.ticketpass.business.services.IGestorEventos;
import com.ticketpass.business.services.IGestorResenas;
import com.ticketpass.dto.ResenaDtos.ModeracionRequest;
import com.ticketpass.dto.ResenaDtos.ResenaResponse;
import com.ticketpass.dto.ResenaDtos.RespuestaRequest;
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
    private final IGestorEventos eventos;
    private final ServicioAdmin admin;
    private final IGestorResenas resenas;
    private final com.ticketpass.business.services.ServicioCorreosManuales correos;
    public AdminController(IGestorEventos eventos, ServicioAdmin admin, IGestorResenas resenas, com.ticketpass.business.services.ServicioCorreosManuales correos) {
        this.eventos = eventos; this.admin = admin; this.resenas = resenas; this.correos = correos;
    }

    /** Cuantos suscriptores hay por tema y las cuentas de clientes, para elegir a quien escribir. */
    @GetMapping("/correos/audiencia")
    public com.ticketpass.dto.CorreoDtos.Audiencia audienciaCorreos() { return correos.audiencia(); }

    /** Ultimos correos manuales, con cuantos ya salieron. */
    @GetMapping("/correos")
    public List<com.ticketpass.dto.CorreoDtos.EnvioResponse> historialCorreos() { return correos.historial(); }

    /** 202: el envio queda registrado y los correos salen por la cola, de a uno. */
    @PostMapping("/correos")
    public ResponseEntity<com.ticketpass.dto.CorreoDtos.EnvioResponse> enviarCorreo(@Valid @RequestBody com.ticketpass.dto.CorreoDtos.EnvioRequest pedido,
                                                                                   org.springframework.security.core.Authentication auth) {
        return ResponseEntity.accepted().body(correos.enviar(pedido, auth.getName()));
    }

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

    // ---------- Reseñas: responder y moderar ----------

    /** filtro: todas, sin-respuesta, reportadas u ocultas. */
    @GetMapping("/resenas")
    public List<ResenaResponse> resenas(@RequestParam(defaultValue = "todas") String filtro) {
        return resenas.listarAdmin(IGestorResenas.FiltroAdmin.valueOf(filtro.toUpperCase().replace('-', '_')));
    }

    /** Respuesta publica de TicketPass a una reseña (PUT: crea o reemplaza). */
    @PutMapping("/resenas/{id}/respuesta")
    public ResenaResponse responder(@PathVariable Long id, @Valid @RequestBody RespuestaRequest pedido) { return resenas.responder(id, pedido.texto()); }

    @DeleteMapping("/resenas/{id}/respuesta")
    public ResenaResponse borrarRespuesta(@PathVariable Long id) { return resenas.borrarRespuesta(id); }

    /** Ocultar o volver a mostrar una reseña y descartar su reporte. */
    @PatchMapping("/resenas/{id}")
    public ResenaResponse moderar(@PathVariable Long id, @RequestBody ModeracionRequest pedido) { return resenas.moderar(id, pedido); }

    /** Suspende el evento (fecha a confirmar): se frena la venta y se avisa a cada comprador. */
    @PostMapping("/eventos/{id}/suspension")
    public EventoResponse suspender(@PathVariable Long id, @Valid @RequestBody com.ticketpass.dto.CambioEventoRequest.Motivo pedido) {
        return EventoResponse.from(eventos.suspender(id, pedido.motivo()));
    }

    /** Fecha nueva: la venta se reabre, las entradas siguen valiendo y se avisa a cada comprador. */
    @PostMapping("/eventos/{id}/reprogramacion")
    public EventoResponse reprogramar(@PathVariable Long id, @Valid @RequestBody com.ticketpass.dto.CambioEventoRequest.NuevaFecha pedido) {
        return EventoResponse.from(eventos.reprogramar(id, pedido.fecha(), pedido.hora()));
    }

    /** Cancela el evento: 202 porque los reintegros se procesan despues, desde la cola de reintegros. */
    @PostMapping("/eventos/{id}/cancelacion")
    public ResponseEntity<EventoResponse> cancelar(@PathVariable Long id, @Valid @RequestBody com.ticketpass.dto.CambioEventoRequest.Motivo pedido) {
        return ResponseEntity.accepted().body(EventoResponse.from(eventos.cancelar(id, pedido.motivo())));
    }

    /**
     * Sin parametros: baja logica (deja de venderse y de listarse; las entradas vendidas siguen siendo validas).
     * Con ?definitivo=true: elimina un evento ya dado de baja y sin ventas (409 si no se cumple).
     */
    @DeleteMapping("/eventos/{id}")
    public ResponseEntity<Void> darDeBajaEvento(@PathVariable Long id, @RequestParam(defaultValue = "false") boolean definitivo) {
        if (definitivo) eventos.eliminarDefinitivo(id);
        else eventos.darDeBaja(id);
        return ResponseEntity.noContent().build();
    }
}
