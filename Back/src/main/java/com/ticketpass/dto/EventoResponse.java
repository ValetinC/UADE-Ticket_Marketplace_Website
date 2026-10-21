package com.ticketpass.dto;

import com.ticketpass.data.entity.Evento;
import java.math.BigDecimal;
import java.time.LocalDate;

public record EventoResponse(Long id, String titulo, String artista, String venue, String ciudad, LocalDate fecha, String hora, String categoria, BigDecimal precio, int stock, String descripcion, String imagenId, BigDecimal rating, Integer cantidadResenas, boolean asientosNumerados,
                             String situacion, String motivoSituacion, LocalDate fechaOriginal, String horaOriginal,
                             String logoUrl, String lineupUrl, String lineup, String galeria, String sitioOficial,
                             java.util.List<com.ticketpass.dto.SectorDtos.SectorResponse> sectores) {
    public static EventoResponse from(Evento e) { return new EventoResponse(e.getId(), e.getTitulo(), e.getArtista(), e.getVenue(), e.getCiudad(), e.getFecha(), e.getHora(), e.getCategoria(), e.getPrecio(), e.getStock(), e.getDescripcion(), e.getImagenId(), e.getRating(), e.getCantidadResenas(), e.isAsientosNumerados(),
        e.getSituacion().name(), e.getMotivoSituacion(), e.getFechaOriginal(), e.getHoraOriginal(),
        e.getLogoUrl(), e.getLineupUrl(), e.getLineup(), e.getGaleria(), e.getSitioOficial(),
        e.getSectores().stream().map(com.ticketpass.dto.SectorDtos.SectorResponse::from).toList()); }
}
