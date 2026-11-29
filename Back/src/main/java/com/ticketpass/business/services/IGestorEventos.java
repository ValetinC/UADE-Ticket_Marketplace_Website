package com.ticketpass.business.services;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.dto.AsientoResponse;
import com.ticketpass.dto.EventoRequest;
import com.ticketpass.dto.EventoResponse;
import java.time.LocalDate;
import java.util.List;

public interface IGestorEventos {
    List<EventoResponse> listar(String categoria);
    Evento buscar(Long id);
    Evento buscarIncluyendoBajas(Long id);
    Evento crear(EventoRequest request);
    Evento actualizar(Long id, EventoRequest request);
    void darDeBaja(Long id);
    void eliminarDefinitivo(Long id);
    Evento suspender(Long id, String motivo);
    Evento reprogramar(Long id, LocalDate fecha, String hora);
    Evento cancelar(Long id, String motivo);
    List<AsientoResponse> asientosDisponibles(Long id);
}
