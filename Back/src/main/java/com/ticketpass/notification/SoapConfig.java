package com.ticketpass.notification;

import jakarta.xml.ws.Endpoint;
import org.apache.cxf.Bus;
import org.apache.cxf.frontend.ClientProxy;
import org.apache.cxf.jaxws.EndpointImpl;
import org.apache.cxf.jaxws.JaxWsProxyFactoryBean;
import org.apache.cxf.transport.http.HTTPConduit;
import org.apache.cxf.transports.http.configuration.HTTPClientPolicy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SoapConfig {
    /** Publica el servidor SOAP en /services/NotificationService (WSDL: ?wsdl). */
    @Bean
    Endpoint notificationEndpoint(Bus bus, NotificationServiceImpl implementacion) {
        var endpoint = new EndpointImpl(bus, implementacion);
        endpoint.publish("/NotificationService");
        return endpoint;
    }

    /** Cliente SOAP que usa el NotificationWorker. Solo conoce el contrato y la URL, no la implementacion. */
    @Bean
    NotificationService notificationServiceClient(@Value("${app.soap.notification-url}") String url, @Value("${app.soap.timeout-ms}") long timeoutMs) {
        var factory = new JaxWsProxyFactoryBean();
        factory.setServiceClass(NotificationService.class);
        factory.setAddress(url);
        var cliente = (NotificationService) factory.create();

        var politica = new HTTPClientPolicy();
        politica.setConnectionTimeout(timeoutMs);
        politica.setReceiveTimeout(timeoutMs);
        ((HTTPConduit) ClientProxy.getClient(cliente).getConduit()).setClient(politica);
        return cliente;
    }
}
