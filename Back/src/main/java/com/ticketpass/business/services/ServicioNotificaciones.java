package com.ticketpass.business.services;

import com.ticketpass.business.factory.NotificationFactory;
import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

@Service
public class ServicioNotificaciones {
    private final NotificationFactory factory;
    public ServicioNotificaciones(NotificationFactory factory) { this.factory = factory; }
    @PostConstruct public void iniciar() { }
    public void enviar(String tipo, String destino, String mensaje) { factory.crear(tipo).enviar(destino, mensaje); }
    @PreDestroy public void cerrar() { }
}
