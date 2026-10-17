package com.ticketpass.business.services;

import com.ticketpass.business.ReglaNegocioException;
import com.ticketpass.dto.EventoRequest;
import java.math.BigDecimal;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;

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
    /** Cartelera publica: solo eventos activos. */
    public List<EventoResponse> listar(String categoria) { return (categoria == null || categoria.isBlank() ? eventos.findByActivoTrue() : eventos.findByCategoriaIgnoreCaseAndActivoTrue(categoria)).stream().map(EventoResponse::from).toList(); }

    /** Detalle publico: un evento dado de baja responde 404 como si no existiera. */
    public Evento buscar(Long id) { return eventos.findById(id).filter(Evento::isActivo).orElseThrow(() -> noEncontrado(id)); }

    public Evento buscarIncluyendoBajas(Long id) { return eventos.findById(id).orElseThrow(() -> noEncontrado(id)); }

    @Transactional
    public Evento crear(EventoRequest r) {
        var evento = new Evento(r.titulo().trim(), r.artista().trim(), r.venue().trim(), r.ciudad().trim(), r.fecha(), r.hora(), r.categoria(), r.precio(), r.stock(),
            r.descripcion(), r.imagenId(), BigDecimal.ZERO, 0);
        evento.setAsientosNumerados(r.asientosNumerados());
        evento.setActivo(r.activo() == null || r.activo());
        return eventos.save(evento);
    }

    @Transactional
    public Evento actualizar(Long id, EventoRequest r) {
        var evento = buscarIncluyendoBajas(id);
        evento.actualizar(r.titulo().trim(), r.artista().trim(), r.venue().trim(), r.ciudad().trim(), r.fecha(), r.hora(), r.categoria(), r.precio(), r.stock(),
            r.descripcion(), r.imagenId(), r.asientosNumerados());
        if (r.activo() != null) evento.setActivo(r.activo());
        return evento;
    }

    /** Baja logica: el evento deja de venderse; las entradas ya vendidas siguen siendo validas. */
    @Transactional
    public void darDeBaja(Long id) { buscarIncluyendoBajas(id).setActivo(false); }

    private static ReglaNegocioException noEncontrado(Long id) {
        return new ReglaNegocioException(HttpStatus.NOT_FOUND, "evento-no-encontrado", "Evento no encontrado", "No existe el evento " + id + ".");
    }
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
