package com.ticketpass.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ActualizarPerfilRequest(@NotBlank @Size(max = 60) String nombre) {}
