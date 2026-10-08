package com.ticketpass.dto;

import com.ticketpass.business.pricing.Sector;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record CompraRequest(@NotNull Long eventoId, @Min(1) int cantidad, @NotBlank String metodoPago, @NotBlank @Pattern(regexp = Sector.IDS) String sector) {}
