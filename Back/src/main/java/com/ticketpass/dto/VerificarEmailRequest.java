package com.ticketpass.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record VerificarEmailRequest(@Email @NotBlank String email, @NotBlank @Pattern(regexp = " *[0-9]{6} *", message = "El código tiene 6 dígitos") String codigo) {}
