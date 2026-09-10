package com.ticketpass.business.factory;

import com.ticketpass.business.notification.NotificationSender;
import java.util.Map;
import org.springframework.stereotype.Component;

@Component
public class NotificationFactory {
    private final Map<String, NotificationSender> senders;
    public NotificationFactory(Map<String, NotificationSender> senders) { this.senders = senders; }
    public NotificationSender crear(String tipo) { var sender = senders.get(tipo.toLowerCase()); if (sender == null) throw new IllegalArgumentException("Tipo de notificación no soportado"); return sender; }
}
