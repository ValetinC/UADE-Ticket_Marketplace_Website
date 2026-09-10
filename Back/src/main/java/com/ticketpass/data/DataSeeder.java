package com.ticketpass.data;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.repository.EventoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class DataSeeder {
    @Bean CommandLineRunner seed(EventoRepository eventos) {
        return args -> {
            List<Evento> muestras = List.of(
                evento("Noche de Rock Total", "Los Arcos + Banda Sombra", "Estadio Movistar Arena", "Buenos Aires", "2026-09-12", "21:00", "concert", "8500", 342, "Dos bandas icónicas en un escenario épico.", "1540039155149-0d7908b85935", "4.7", 189),
                evento("Techno Dimensions", "DJ Vortex & Kollektiv", "Club Niceto", "Buenos Aires", "2026-09-20", "23:59", "concert", "4200", 89, "Viaje sonoro por el techno underground europeo y local.", "1470225620780-dba8ba36b745", "4.5", 67),
                evento("Boca vs River - Superclásico", "Boca Juniors vs River Plate", "Estadio Alberto J. Armando", "Buenos Aires", "2026-10-05", "17:00", "sports", "12000", 15, "El partido más apasionante del fútbol argentino.", "1574629810360-7efbbe195018", "4.9", 512),
                evento("Carmen - Ópera Clásica", "Orquesta Filarmónica + Ballet Nacional", "Teatro Colón", "Buenos Aires", "2026-10-15", "20:30", "theater", "18500", 203, "La obra maestra de Bizet en su máximo esplendor.", "1507003211169-0a1dd7228f2d", "4.8", 94),
                evento("Festival Lollapalooza Argentina", "Coldplay, Billie Eilish, Tame Impala + más", "Hipódromo de San Isidro", "Buenos Aires", "2026-11-28", "14:00", "festival", "22000", 1200, "El festival más grande de Latinoamérica vuelve con un lineup imposible de superar.", "1459749411175-04bf5292ceea", "4.6", 831),
                evento("Stand-Up: Comedia sin Filtros", "Sebastián Wainraich + invitados", "Teatro Gran Rex", "Buenos Aires", "2026-09-28", "21:30", "theater", "5500", 430, "Una noche de risas garantizadas con el mejor stand-up nacional.", "1522202176988-66273c2fd55f", "4.4", 156)
            );
            eventos.saveAll(muestras.stream().filter(evento -> !eventos.existsByTitulo(evento.getTitulo())).toList());
        };
    }

    private Evento evento(String titulo, String artista, String venue, String ciudad, String fecha, String hora, String categoria, String precio, int stock, String descripcion, String imagenId, String rating, int resenas) {
        return new Evento(titulo, artista, venue, ciudad, LocalDate.parse(fecha), hora, categoria, new BigDecimal(precio), stock, descripcion, imagenId, new BigDecimal(rating), resenas);
    }
}
