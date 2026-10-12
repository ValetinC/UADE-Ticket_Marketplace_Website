package com.ticketpass.business.services;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.data.repository.VentaRepository;
import com.ticketpass.dto.EventoResponse;
import com.ticketpass.dto.AsientoResponse;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class ServicioEventos {
    private final EventoRepository eventos;
    private final VentaRepository ventas;
    public ServicioEventos(EventoRepository eventos, VentaRepository ventas) { this.eventos = eventos; this.ventas = ventas; }
    public List<EventoResponse> listar(String categoria) { return (categoria == null || categoria.isBlank() ? eventos.findAll() : eventos.findByCategoriaIgnoreCase(categoria)).stream().map(EventoResponse::from).toList(); }
    public Evento buscar(Long id) { return eventos.findById(id).orElseThrow(() -> new IllegalArgumentException("Evento no encontrado")); }
    public List<AsientoResponse> asientosDisponibles(Long id) {
        var evento = buscar(id);
        if (!evento.isAsientosNumerados()) return List.of();
        Set<String> ocupados = ventas.findByEventoId(id).stream()
            .flatMap(venta -> venta.getAsientos().stream())
            .collect(Collectors.toSet());
        if (evento.getStock() == 0) ocupados.addAll(MapaAsientos.generar());
        return MapaAsientos.generar().stream().map(asiento -> {
            String[] partes = asiento.split("-");
            int numero = Integer.parseInt(partes[partes.length - 1]);
            String fila = partes[partes.length - 2];
            String sector = String.join("-", java.util.Arrays.copyOf(partes, partes.length - 2));
            return new AsientoResponse(asiento, sector, fila, numero, !ocupados.contains(asiento));
        }).toList();
    }
}
