package com.ticketpass.soap;

import jakarta.xml.ws.Endpoint;
import org.apache.cxf.Bus;
import org.apache.cxf.jaxws.EndpointImpl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class SoapConfig {
    @Bean
    Endpoint notificationEndpoint(Bus bus, NotificationServiceImpl implementacion) {
        EndpointImpl endpoint = new EndpointImpl(bus, implementacion);
        endpoint.publish("/NotificationService");
        return endpoint;
    }
}
