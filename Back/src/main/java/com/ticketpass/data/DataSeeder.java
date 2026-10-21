package com.ticketpass.data;

import com.ticketpass.data.entity.Evento;
import com.ticketpass.data.entity.Resena;
import com.ticketpass.data.entity.SemillaAplicada;
import com.ticketpass.data.repository.ResenaRepository;
import com.ticketpass.data.repository.SemillaAplicadaRepository;
import com.ticketpass.data.repository.EventoRepository;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;

@Configuration
public class DataSeeder {
    private static final Set<String> EVENTOS_CON_ASIENTOS = Set.of(
        "Noche de Rock Total",
        "Boca vs River - Superclásico",
        "Carmen - Ópera Clásica",
        "Stand-Up: Comedia sin Filtros",
        "El Fantasma de la Ópera",
        "Sinfonía N.º 9 de Beethoven",
        "Ballet Contemporáneo: Cuerpos en Movimiento"
    );

    // Despues de los datos de ejemplo: los eventos que no tienen tipos de entrada reciben los 4 sectores de siempre
    @Bean @Order(3) CommandLineRunner migrarSectores(com.ticketpass.business.services.ServicioSectores sectores) {
        return args -> sectores.migrarEventosSinSectores();
    }

    // Despues de los eventos: las reseñas de ejemplo los necesitan
    @Bean @Order(2) CommandLineRunner seedResenas(EventoRepository eventos, ResenaRepository resenas) {
        return args -> {
            if (resenas.count() > 0) return;
            resenaEjemplo(eventos, resenas, "Noche de Rock Total", "Martina López", 5, "Experiencia increíble de principio a fin. El sonido estuvo perfecto y la producción visual fue impecable. Definitivamente volvería.", "2026-09-13", 34);
            resenaEjemplo(eventos, resenas, "Noche de Rock Total", "Tomás Ríos", 4, "Muy buen show aunque el acceso fue un poco caótico. Las bandas estuvieron al nivel de siempre.", "2026-09-13", 12);
            resenaEjemplo(eventos, resenas, "Noche de Rock Total", "Valentina Cruz", 4, "Sonido un poco bajo para el estadio en los primeros temas, pero después mejoró mucho. La energía del público fue increíble.", "2026-09-14", 8);
            resenaEjemplo(eventos, resenas, "Boca vs River - Superclásico", "Lucas Fernández", 5, "Un ambiente que no se vive en ningún otro lado. La entrada con QR fue rapidísima.", "2026-10-06", 21);
            resenaEjemplo(eventos, resenas, "Stand-Up: Comedia sin Filtros", "Camila Gómez", 3, "Algunos números muy buenos y otros flojos. La sala, impecable.", "2026-09-29", 5);
            resenaEjemplo(eventos, resenas, "Techno Dimensions", "Nicolás Paz", 4, "Gran line-up y muy buen sonido. Faltaba ventilación a la madrugada.", "2026-09-21", 9);
        };
    }

    private static void resenaEjemplo(EventoRepository eventos, ResenaRepository resenas, String evento, String autor, int rating, String comentario, String fecha, int utiles) {
        eventos.findBySemilla(evento).or(() -> eventos.findByTitulo(evento)).ifPresent(e -> {
            var r = new Resena(e, null, autor, rating, comentario);
            r.setFecha(LocalDate.parse(fecha));
            r.setUtilesIniciales(utiles);
            resenas.save(r);
        });
    }

    @Bean @Order(1) CommandLineRunner seed(EventoRepository eventos, SemillaAplicadaRepository aplicadas) {
        return args -> {
            List<Evento> muestras = List.of(
                evento("Noche de Rock Total", "Los Arcos + Banda Sombra", "Estadio Movistar Arena", "Buenos Aires", "2026-09-12", "21:00", "concert", "8500", 342, "Dos bandas icónicas en un escenario épico.", "1501386761578-eac5c94b800a", "4.7", 189),
                evento("Techno Dimensions", "DJ Vortex & Kollektiv", "Club Niceto", "Buenos Aires", "2026-09-20", "23:59", "concert", "4200", 89, "Viaje sonoro por el techno underground europeo y local.", "1470225620780-dba8ba36b745", "4.5", 67),
                evento("Boca vs River - Superclásico", "Boca Juniors vs River Plate", "Estadio Alberto J. Armando", "Buenos Aires", "2026-10-05", "17:00", "sports", "12000", 15, "El partido más apasionante del fútbol argentino.", "1574629810360-7efbbe195018", "4.9", 512),
                evento("Carmen - Ópera Clásica", "Orquesta Filarmónica + Ballet Nacional", "Teatro Colón", "Buenos Aires", "2026-10-15", "20:30", "theater", "18500", 203, "La obra maestra de Bizet en su máximo esplendor.", "1580809361436-42a7ec204889", "4.8", 94),
                evento("Festival Lollapalooza Argentina", "Coldplay, Billie Eilish, Tame Impala + más", "Hipódromo de San Isidro", "Buenos Aires", "2026-11-28", "14:00", "festival", "22000", 1200, "El festival más grande de Latinoamérica vuelve con un lineup imposible de superar.", "1459749411175-04bf5292ceea", "4.6", 831),
                evento("Stand-Up: Comedia sin Filtros", "Sebastián Wainraich + invitados", "Teatro Gran Rex", "Buenos Aires", "2026-09-28", "21:30", "theater", "5500", 430, "Una noche de risas garantizadas con el mejor stand-up nacional.", "1522202176988-66273c2fd55f", "4.4", 156),
                evento("Primavera Sound Buenos Aires", "Lineup internacional de indie, pop y electrónica", "Parque Sarmiento", "Buenos Aires", "2026-11-14", "15:00", "festival", "25000", 1500, "El festival barcelonés vuelve a Buenos Aires con dos escenarios y más de diez horas de música.", "1533174072545-7a4b6ad7a6c3", "4.7", 412),
                evento("Cosquín Rock 2027", "Lo mejor del rock nacional", "Aeródromo Santa María de Punilla", "Córdoba", "2027-02-13", "16:00", "festival", "28000", 2000, "El festival de rock más convocante del país, con tres escenarios en las sierras de Córdoba.", "1506157786151-b8491531f063", "4.8", 1024),
                evento("Creamfields Buenos Aires", "DJs internacionales de música electrónica", "Parque de la Ciudad", "Buenos Aires", "2026-11-07", "15:00", "festival", "24000", 1800, "Una jornada completa de música electrónica con los DJs más importantes de la escena mundial.", "1574391884720-bbc3740c59d1", "4.4", 356),
                evento("Racing vs Independiente - Clásico de Avellaneda", "Racing Club vs Club Atlético Independiente", "Estadio Presidente Perón", "Avellaneda", "2026-10-25", "17:30", "sports", "15000", 40, "El clásico más picante del fútbol argentino, a pocas cuadras de distancia.", "1459865264687-595d652de67e", "4.6", 287),
                evento("El Fantasma de la Ópera", "Elenco nacional + orquesta en vivo", "Teatro Ópera", "Buenos Aires", "2026-12-05", "20:00", "theater", "21000", 350, "El musical más exitoso de la historia vuelve a la calle Corrientes.", "1503095396549-807759245b35", "4.9", 198),
                evento("Sinfonía N.º 9 de Beethoven", "Orquesta Sinfónica Nacional + Coro Polifónico", "Usina del Arte", "Buenos Aires", "2026-11-21", "20:00", "theater", "12000", 500, "La Novena completa, con el Himno a la Alegría interpretado por más de cien músicos.", "1465847899084-d164df4dedc6", "4.8", 121),
                evento("Ballet Contemporáneo: Cuerpos en Movimiento", "Compañía Nacional de Danza Contemporánea", "Teatro San Martín", "Buenos Aires", "2026-12-12", "20:30", "theater", "9000", 280, "Un espectáculo de danza contemporánea que combina música en vivo y escenografía digital.", "1547153760-18fc86324498", "4.5", 64),
                evento("Noche de Jazz", "Quinteto de jazz + invitados", "Thelonious Bar", "Buenos Aires", "2026-10-30", "22:00", "concert", "6500", 60, "Standards clásicos y composiciones propias en el club de jazz más tradicional de Palermo.", "1415201364774-f6f0bb35f28f", "4.6", 73)
            );
            // Cada muestra se carga una sola vez y queda anotada por su titulo original (semilla): si el admin la
            // renombra, la da de baja o la elimina, el seeder no la vuelve a crear. Las bases anteriores a la
            // semilla se reconocen por el titulo.
            for (Evento muestra : muestras) {
                String semilla = muestra.getTitulo();
                if (aplicadas.existsById(semilla)) continue;
                var existente = eventos.findBySemilla(semilla).or(() -> eventos.findByTitulo(semilla).filter(e -> e.getSemilla() == null));
                if (existente.isPresent()) {
                    existente.get().setSemilla(semilla);
                    eventos.save(existente.get());
                } else {
                    muestra.setSemilla(semilla);
                    eventos.save(muestra);
                }
                aplicadas.save(new SemillaAplicada(semilla));
            }
            // Datos reales de los festivales: se aplican una sola vez, tambien sobre bases ya cargadas. Despues quedan
            // libres para que el admin los edite.
            for (var festival : FestivalesReales.TODOS) {
                String clave = "datos-reales-2026-10:" + festival.semilla();
                if (aplicadas.existsById(clave)) continue;
                eventos.findBySemilla(festival.semilla()).ifPresent(e -> { festival.aplicarA(e); eventos.save(e); });
                aplicadas.save(new SemillaAplicada(clave));
            }
        };
    }

    private Evento evento(String titulo, String artista, String venue, String ciudad, String fecha, String hora, String categoria, String precio, int stock, String descripcion, String imagenId, String rating, int resenas) {
        Evento evento = new Evento(titulo, artista, venue, ciudad, LocalDate.parse(fecha), hora, categoria, new BigDecimal(precio), stock, descripcion, imagenId, new BigDecimal(rating), resenas);
        evento.setAsientosNumerados(EVENTOS_CON_ASIENTOS.contains(titulo));
        return evento;
    }
}
