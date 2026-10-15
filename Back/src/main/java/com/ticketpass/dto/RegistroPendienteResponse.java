package com.ticketpass.dto;

/** Respuesta del registro: la cuenta queda creada pero hay que validar el email con el codigo enviado. */
public record RegistroPendienteResponse(String email, boolean correoEnviado, int minutosValidez) {}
