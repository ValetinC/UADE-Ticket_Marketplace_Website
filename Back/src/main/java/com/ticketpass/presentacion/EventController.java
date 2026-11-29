package com.ticketpass.presentacion;

import com.ticketpass.business.services.ServicioEventos;
import com.ticketpass.business.services.IGestorEventos;
import com.ticketpass.dto.EventoResponse;
import com.ticketpass.dto.AsientoResponse;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/eventos")
public class EventController {
	private final IGestorEventos servicio;

	public EventController(IGestorEventos servicio) {
		this.servicio = servicio;
	}

	@GetMapping
	public List<EventoResponse> listar(@RequestParam(required = false) String categoria) {
		return servicio.listar(categoria);
	}

	@GetMapping("/{id}")
	public EventoResponse buscar(@PathVariable Long id) {
		return EventoResponse.from(servicio.buscar(id));
	}

	@GetMapping("/{id}/asientos")
	public List<AsientoResponse> asientos(@PathVariable Long id) {
		return servicio.asientosDisponibles(id);
	}
}
