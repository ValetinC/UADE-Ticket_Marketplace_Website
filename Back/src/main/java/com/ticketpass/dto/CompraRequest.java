package com.ticketpass.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.List;

public record CompraRequest(@NotNull Long eventoId, @Min(1) @Max(8) int cantidad, @NotBlank String metodoPago, @NotBlank @Pattern(regexp = "[a-z0-9-]{1,40}", message = "Tipo de entrada inválido") String sector, List<String> asientos) {}
