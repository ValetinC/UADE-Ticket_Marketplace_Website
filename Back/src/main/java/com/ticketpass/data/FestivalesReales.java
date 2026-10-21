package com.ticketpass.data;

import com.ticketpass.data.entity.Evento;
import java.time.LocalDate;
import java.util.List;

/**
 * Datos reales de los festivales de ejemplo (fechas, recintos, line-ups, logos y afiches oficiales, fotos de ediciones
 * anteriores). Relevados en octubre de 2026 de los sitios oficiales y de la prensa.
 *
 * Las imagenes no se guardan en el proyecto: se enlazan desde el sitio oficial de cada festival y, las fotos de
 * ediciones anteriores, desde Wikimedia Commons (licencias Creative Commons, con su autor en el epigrafe).
 */
final class FestivalesReales {
    private FestivalesReales() {}

    /** semilla: titulo original del evento de ejemplo, para encontrarlo en bases ya cargadas. */
    record Festival(String semilla, String titulo, String artista, String venue, String ciudad, String fecha, String hora,
                    String descripcion, String imagen, String logo, String afiche, String lineup, String galeria, String sitio) {
        void aplicarA(Evento e) {
            e.actualizar(titulo, artista, venue, ciudad, LocalDate.parse(fecha), hora, e.getCategoria(), e.getPrecio(), e.getStock(),
                descripcion, imagen, e.isAsientosNumerados());
            e.setContenido(logo, afiche, lineup, galeria, sitio);
        }
    }

    private static final String COMMONS = "https://upload.wikimedia.org/wikipedia/commons/";

    static final List<Festival> TODOS = List.of(
        new Festival("Festival Lollapalooza Argentina", "Lollapalooza Argentina 2027",
            "Travis Scott, Charli XCX, The Killers, TINI + más", "Hipódromo de San Isidro", "Buenos Aires", "2027-03-12", "12:00",
            "Tres días, más de 100 bandas y 5 escenarios en el Hipódromo de San Isidro: la edición 2027 del festival más grande de la Argentina.",
            COMMONS + "thumb/c/c1/Lollapalooza_Argentina_%2813906903826%29.jpg/1280px-Lollapalooza_Argentina_%2813906903826%29.jpg",
            "https://cdn.prod.website-files.com/61648208fbba11601a19f03a/61648208fbba11062a19f0ce_logo-lolla-b5ed578f.png",
            "https://cdn.prod.website-files.com/61648208fbba11601a19f03a/6ac79a90d999fcb08308a973_FEED.avif",
            """
            12, 13 y 14 de marzo: Travis Scott, Charli XCX, The Killers, TINI, David Guetta, Queens of the Stone Age, The Neighbourhood, Rawayana, Fontaines D.C., Sombr
            Además: The Prodigy, Dillom, Malcolm Todd, Dominic Fike, Cage the Elephant, Geese, RAYE, Lola Young, Four Tet, Leon Bridges, Boys Noize, The Avalanches, Boy Harsher, Tiga, Amaia, Francisca Valenzuela, Natalia Lacunza, Daniela Spalla, Kchiporros, Usted Señalemelo, Un Poco de Ruido, Las Sombras, La Ramona y más de 60 artistas""",
            """
            %1$sthumb/7/7c/Lollapalooza_Argentina_%%2813903072793%%29.jpg/1280px-Lollapalooza_Argentina_%%2813903072793%%29.jpg | Lollapalooza Argentina 2014 | leonardo samrani · CC BY 2.0
            %1$s9/93/Doja_Cat_Lollapalooza_Argentina_2022.jpg | Doja Cat en Lollapalooza Argentina 2022 | Santi Miramon · CC BY 3.0
            %1$sthumb/a/a4/Lollapalooza_Argentina_%%2814014242826%%29.jpg/1280px-Lollapalooza_Argentina_%%2814014242826%%29.jpg | Lollapalooza Argentina 2014 | leonardo samrani · CC BY 2.0
            %1$sthumb/6/68/Lollapalooza_Argentina_%%2814020489373%%29.jpg/1280px-Lollapalooza_Argentina_%%2814020489373%%29.jpg | Lollapalooza Argentina 2014 | leonardo samrani · CC BY 2.0
            %1$sthumb/0/0b/Lollapalooza_Argentina_%%2813977576093%%29.jpg/1280px-Lollapalooza_Argentina_%%2813977576093%%29.jpg | Lollapalooza Argentina 2014 | leonardo samrani · CC BY 2.0""".formatted(COMMONS),
            "https://www.lollapaloozaar.com/"),

        new Festival("Cosquín Rock 2027", "Cosquín Rock 2027",
            "Divididos, Ciro y los Persas, Jack Johnson, Los Fabulosos Cadillacs + más", "Aeródromo Santa María de Punilla", "Córdoba", "2027-02-06", "14:00",
            "Sábado 6 y domingo 7 de febrero en las sierras de Córdoba, con más de 100 artistas: la edición 2027 del festival de rock más convocante del país.",
            COMMONS + "thumb/c/cf/Cosqu%C3%ADn_Rock.jpg/1280px-Cosqu%C3%ADn_Rock.jpg",
            "https://cosquinrock.net/wp-content/uploads/2026/08/CR27_Logo-principal_variantes_FINAL-1024x857.png",
            null,
            """
            6 y 7 de febrero: Divididos, Ciro y los Persas, No Te Va Gustar, Los Fabulosos Cadillacs, Jack Johnson, Babasónicos, Tan Biónica, Wos, Illya Kuryaki and the Valderramas, Jorge Drexler
            Además: 2 Minutos, Alapar, Abril Olivera, Ale Kurz, Autos Robados, Bacanas, BB Asul, Blair, Blues Motel, Botafogo, Búfalos Sedientos, Cada Cual, Camionero, Capital Cities, Catupecu Machu, César Valdomir, Chapa & Castelo, Cruzando el Charco, Cuatro al Hilo, Daniela Spalla, Delfina Campos, Dellacasa, El Kuelgue, El Mató a un Policía Motorizado, El Plan de la Mariposa, El Zar, Escalopez, Florian, Franco Cinelli, Gauchito Club, Gente Negra, Guasones, Gustavo Cordera, Héctor Couto, Ilan Amores, Jay de Lys, Juan Ingaramo, Justi Riga, Kapanga, Kat Riggins, Koino Yokan, La Chancha Muda, La Cumparsita Rock, La Delio Valdez, La Forastería, La Grecia, La H No Murió, La Kermesse Redonda, La Mississippi, La Virgenxita, Las Pastillas del Abuelo, Las Pelotas, Lisandro Aristimuño, Locche, Los Besos, Los Cafres, Los Espíritus, Los Gardelitos, Los Neuropibes, Los Pérez García, Lulú Matheu, Manu Desrets, Manu Martínez, Mar Monzón, Mariano Mellino, Marilina Bertoldi, Marino's Band, Martín Huergo, Mateo Dufour, Memphis la Blusera, Mixo, MRTNA, Nacho Bolognani, Najles, Nick Curly, Nicola, Nonpalidece, Peces Raros, Perras on the Beach, Piti Fernández, Pizza, Q'Lokura, Ramma, Ramita Puzzo, Ratones Paranoicos, Reybruja, Richie Hawtin, Ryan, Salas Velatorias, Sandra Vázquez, Siloé, Silvestre y la Naranja, Só, Sour District, The Ginger Hearts, The Rhythm Gamblers, Tiky Sironi & Agus Prieto, Un Poco de Ruido, Usted Señalemelo, Victoria Whynot, Viejo Motor, Wayra Iglesias, Winona Riders, Zaren, Zoe Gotusso""",
            """
            %1$sthumb/c/cf/Cosqu%%C3%%ADn_Rock.jpg/1280px-Cosqu%%C3%%ADn_Rock.jpg | Cosquín Rock 2020 | Arianza1 · CC BY-SA 4.0
            %1$sd/dc/Charly_Garc%%C3%%ADa_%%26_the_Prostitution_at_Cosqu%%C3%%ADn_Rock_12.02.2011_%%285449191415%%29.jpg | Charly García en Cosquín Rock 2011 | dandrez · CC BY-SA 2.0
            %1$se/ea/Las_Pelotas_en_2011.jpg | Las Pelotas en Cosquín Rock 2011 | Damian Zanini · CC BY-SA 2.0
            %1$sb/bd/Charly_Garc%%C3%%ADa_%%26_the_Prostitution_at_Cosqu%%C3%%ADn_Rock_12.02.2011_%%285449192811%%29.jpg | Charly García en Cosquín Rock 2011 | dandrez · CC BY-SA 2.0
            %1$sc/ce/Jos%%C3%%A9_Palazzo_-_Cosqu%%C3%%ADn_Rock_2011.jpg | José Palazzo, creador del festival, en 2011 | Damian Zanini · CC BY-SA 2.0""".formatted(COMMONS),
            "https://cosquinrock.net/"),

        new Festival("Creamfields Buenos Aires", "Creamfields Buenos Aires 2026",
            "Charlotte de Witte, Fisher, Hugel, Sven Väth + más", "Parque de la Ciudad", "Buenos Aires", "2026-11-14", "14:00",
            "La edición 18 del festival de música electrónica más grande del país. Exclusivo para mayores de 18 años.",
            COMMONS + "0/0c/CreamfieldsBA2012.jpg",
            "https://creamfields.com/wp-content/uploads/2026/04/cf-favicon-300x300.png",
            null,
            """
            Internacionales: Charlotte de Witte, Fisher, Hugel, The Blessed Madonna, Sven Väth, Kölsch, Anfisa Letyago, Loud Luxury, SOSA, Innellea, Nic Fanciulli, Enrico Sangiuliano, Faithless Sound System
            Argentinos: DJs Pareja, Carca, Festa Bros, Guido Sartoris, Miguel Silver, Momo Trosman""",
            """
            %1$s0/0c/CreamfieldsBA2012.jpg | Creamfields BA 2012 | Kafka993 · CC BY-SA 4.0
            %1$sthumb/c/ce/Creamfieldsba.jpg/1280px-Creamfieldsba.jpg | Creamfields BA | Gisela Giardino · CC BY-SA 2.0
            %1$sthumb/5/56/Leo_Garcia_-_Creamfields_2004_1.jpg/1280px-Leo_Garcia_-_Creamfields_2004_1.jpg | Leo García en Creamfields 2004 | Franco Daniel Amati · CC BY 2.0
            %1$sb/bc/Luisnievacream.jpj.jpg | Creamfields BA | Lucianobenz · CC BY-SA 3.0""".formatted(COMMONS),
            null),

        new Festival("Primavera Sound Buenos Aires", "Primavera Sound Buenos Aires 2026",
            "Gorillaz, The Strokes, FKA twigs, Lily Allen + más", "Club Ciudad de Buenos Aires", "Buenos Aires", "2026-11-28", "15:00",
            "Sábado 28 y domingo 29 de noviembre en Club Ciudad, con Gorillaz y The Strokes como cabezas de cartel.",
            COMMONS + "thumb/e/e0/SASHA_SATHYA_en_PRIMAVERA_SOUND_BUENOS_AIRES_2022.jpg/1280px-SASHA_SATHYA_en_PRIMAVERA_SOUND_BUENOS_AIRES_2022.jpg",
            "https://assets.primaverasound.com/ps/images/logos/ps_logo_web.svg",
            "https://assets-img.primaverasound.com/2000x0/psweb/xhpe5wux62tinnjb69d1_1785855396989.jpg",
            """
            Sábado 28 de noviembre: Gorillaz, Yung Lean, CMAT, Danny L Harle, Nation of Language, Cara Delevingne, Ecco2k, Marilina Bertoldi, Jaime Sin Tierra, John Talabot, Juliana Gattas, Los Thuthanaka, Metrika, Model/Actriz, Nick León, Ambik, Babeblade, Chechi de Marcos, LISA SCHA, María Wolff, El Nota, wiranda johansen
            Domingo 29 de noviembre: The Strokes, FKA twigs, Lily Allen, Courtney Barnett, underscores, Juana Molina, Santiago Motorizado, Smerz, Juana Aguirre, Machine Girl, Mannequin Pussy, Sophia Stel, This Is Lorelei, Candelabro, Fin del Mundo, Pizza, Sunlid, Yeyo""",
            """
            %1$sthumb/e/e0/SASHA_SATHYA_en_PRIMAVERA_SOUND_BUENOS_AIRES_2022.jpg/1280px-SASHA_SATHYA_en_PRIMAVERA_SOUND_BUENOS_AIRES_2022.jpg | Sasha Sathya en Primavera Sound Buenos Aires 2022 | JMonteagudo · CC BY-SA 4.0
            %1$sthumb/f/f0/PrimaveraBarcW1Jun22_%%28100_of_318%%29_%%2852164011159%%29.jpg/1280px-PrimaveraBarcW1Jun22_%%28100_of_318%%29_%%2852164011159%%29.jpg | Primavera Sound Barcelona 2022 | Raph_PH · CC BY 2.0
            %1$sthumb/9/91/PrimaveraBarcW1Jun22_%%28115_of_318%%29_%%2852163772298%%29.jpg/1280px-PrimaveraBarcW1Jun22_%%28115_of_318%%29_%%2852163772298%%29.jpg | Primavera Sound Barcelona 2022 | Raph_PH · CC BY 2.0
            %1$sthumb/e/eb/PrimaveraBarcW1Jun22_%%28133_of_318%%29_%%2852163770818%%29.jpg/1280px-PrimaveraBarcW1Jun22_%%28133_of_318%%29_%%2852163770818%%29.jpg | Primavera Sound Barcelona 2022 | Raph_PH · CC BY 2.0""".formatted(COMMONS),
            "https://www.primaverasound.com/es/buenos-aires")
    );
}
