package com.ticketpass.dto;

public record AuthResponse(String token, Long usuarioId, String nombre, String email, String rol) {}
