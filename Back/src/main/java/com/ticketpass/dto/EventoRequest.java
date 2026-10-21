package com.ticketpass.dto;

import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
import java.time.LocalDate;
import com.ticketpass.dto.SectorDtos.SectorRequest;
import java.util.List;

/**
 * Alta o edicion de un evento desde el panel de administracion. activo es opcional (null = no cambia).
 * El precio "desde", el stock y si tiene asientos numerados salen de los tipos de entrada.
 */
public record EventoRequest(
    @NotBlank(message = "El titulo es obligatorio") @Size(max = 120) String titulo,
    @NotBlank(message = "El artista o line-up es obligatorio") @Size(max = 200) String artista,
    @NotBlank(message = "El recinto es obligatorio") String venue,
    @NotBlank(message = "La ciudad es obligatoria") String ciudad,
    @NotNull(message = "La fecha es obligatoria") LocalDate fecha,
    @NotBlank @Pattern(regexp = "([01][0-9]|2[0-3]):[0-5][0-9]", message = "La hora va con formato HH:mm") String hora,
    @NotBlank @Pattern(regexp = "concert|sports|theater|festival", message = "Categoria invalida") String categoria,
    @Size(max = 255) String descripcion,
    @Size(max = 500) String imagenId,
    Boolean activo,
    @Size(max = 500) String logoUrl,
    @Size(max = 500) String lineupUrl,
    @Size(max = 4000, message = "El line-up no puede superar los 4000 caracteres") String lineup,
    @Size(max = 4000, message = "La galeria no puede superar los 4000 caracteres") String galeria,
    @Size(max = 300) String sitioOficial,
    @NotEmpty(message = "El evento necesita al menos un tipo de entrada") @Size(max = 8, message = "Un evento puede tener hasta 8 tipos de entrada")
    List<@Valid SectorRequest> sectores) {}
