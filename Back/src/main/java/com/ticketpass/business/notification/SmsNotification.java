package com.ticketpass.business.notification;

import org.springframework.stereotype.Component;

@Component("sms")
public class SmsNotification implements NotificationSender { public void enviar(String destinatario, String mensaje) { System.out.println("SMS a " + destinatario + ": " + mensaje); } }
