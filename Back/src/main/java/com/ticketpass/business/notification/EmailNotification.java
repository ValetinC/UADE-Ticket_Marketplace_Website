package com.ticketpass.business.notification;

import org.springframework.stereotype.Component;

@Component("email")
public class EmailNotification implements NotificationSender { public void enviar(String destinatario, String mensaje) { System.out.println("Email a " + destinatario + ": " + mensaje); } }
