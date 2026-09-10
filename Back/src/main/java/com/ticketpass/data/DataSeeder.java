package com.ticketpass.data;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {
    @Bean CommandLineRunner seed(EventoRepository eventos) {
        return args -> {
            if (eventos.count() == 0) {
                eventos.save(new Evento("Noche de Rock Total", "Los Arcos + Banda Sombra", "Estadio Movistar Arena", "Buenos Aires", LocalDate.of(2026, 9, 12), "21:00", "concert", new BigDecimal("8500"), 342, "Dos bandas icónicas en un escenario épico."));
                eventos.save(new Evento("Techno Dimensions", "DJ Vortex & Kollektiv", "Club Niceto", "Buenos Aires", LocalDate.of(2026, 9, 20), "23:59", "concert", new BigDecimal("4200"), 89, "Viaje sonoro por el techno underground."));
                eventos.save(new Evento("Boca vs River - Superclásico", "Boca Juniors vs River Plate", "Estadio Alberto J. Armando", "Buenos Aires", LocalDate.of(2026, 10, 5), "17:00", "sports", new BigDecimal("12000"), 15, "El partido más apasionante del fútbol argentino."));
            }
        };
    }
}
