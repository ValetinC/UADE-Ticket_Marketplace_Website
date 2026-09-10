package com.ticketpass.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegistroRequest(@NotBlank String nombre, @Email @NotBlank String email, @Size(min = 6) String password) {}
