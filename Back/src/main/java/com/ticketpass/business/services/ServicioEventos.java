package com.ticketpass.business.services;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import com.ticketpass.dto.EventoResponse;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class ServicioEventos {
    private final EventoRepository eventos;
    public ServicioEventos(EventoRepository eventos) { this.eventos = eventos; }
    public List<EventoResponse> listar(String categoria) { return (categoria == null || categoria.isBlank() ? eventos.findAll() : eventos.findByCategoriaIgnoreCase(categoria)).stream().map(EventoResponse::from).toList(); }
    public Evento buscar(Long id) { return eventos.findById(id).orElseThrow(() -> new IllegalArgumentException("Evento no encontrado")); }
}
