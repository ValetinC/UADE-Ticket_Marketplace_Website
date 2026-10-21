/**
 * Ficha de cada recinto de la cartelera. El backend solo guarda el nombre y la ciudad del evento,
 * asi que estos datos viven en el front. Solo se cargan datos publicos conocidos: los que no se
 * conocen con certeza (direccion o capacidad) quedan sin completar en lugar de inventarlos.
 */
export interface Recinto {
  tipo: string;
  direccion?: string;
  zona: string;
  capacidad?: string;
  descripcion: string;
}

const RECINTOS: Record<string, Recinto> = {
  "Estadio Movistar Arena": {
    tipo: "Estadio cubierto",
    direccion: "Humboldt 450",
    zona: "Villa Crespo, Ciudad de Buenos Aires",
    capacidad: "15.000 personas aprox.",
    descripcion: "Arena techada pensada para recitales y espectáculos, con buena acústica y visión desde todas las ubicaciones.",
  },
  "Club Niceto": {
    tipo: "Club nocturno",
    direccion: "Niceto Vega 5510",
    zona: "Palermo, Ciudad de Buenos Aires",
    descripcion: "Club de referencia de la noche porteña para fiestas y shows de música electrónica y bandas.",
  },
  "Estadio Alberto J. Armando": {
    tipo: "Estadio de fútbol",
    direccion: "Brandsen 805",
    zona: "La Boca, Ciudad de Buenos Aires",
    capacidad: "54.000 personas aprox.",
    descripcion: "La Bombonera, estadio de Boca Juniors, famoso por sus tribunas casi verticales.",
  },
  "Teatro Colón": {
    tipo: "Teatro lírico",
    direccion: "Cerrito 628",
    zona: "San Nicolás, Ciudad de Buenos Aires",
    capacidad: "2.500 espectadores sentados aprox.",
    descripcion: "Uno de los teatros de ópera más importantes del mundo, reconocido por su acústica.",
  },
  "Hipódromo de San Isidro": {
    tipo: "Predio al aire libre",
    direccion: "Av. Márquez 504",
    zona: "San Isidro, Provincia de Buenos Aires",
    descripcion: "Hipódromo que se transforma en predio de festivales, con varios escenarios y grandes espacios verdes.",
  },
  "Teatro Gran Rex": {
    tipo: "Teatro",
    direccion: "Av. Corrientes 857",
    zona: "San Nicolás, Ciudad de Buenos Aires",
    capacidad: "3.300 espectadores aprox.",
    descripcion: "Clásica sala de la calle Corrientes para recitales, comedia y espectáculos.",
  },
  "Club Ciudad de Buenos Aires": {
    tipo: "Predio deportivo al aire libre",
    zona: "Núñez, Ciudad de Buenos Aires",
    descripcion: "Club con amplios espacios verdes en el norte de la ciudad, sede de Primavera Sound Buenos Aires.",
  },
  "Parque Sarmiento": {
    tipo: "Parque al aire libre",
    direccion: "Av. Ricardo Balbín 4750",
    zona: "Saavedra, Ciudad de Buenos Aires",
    descripcion: "Parque público de gran extensión que se usa como predio para festivales.",
  },
  "Aeródromo Santa María de Punilla": {
    tipo: "Predio al aire libre",
    zona: "Santa María de Punilla, Córdoba",
    descripcion: "Predio en las sierras de Córdoba donde se monta el festival con varios escenarios.",
  },
  "Parque de la Ciudad": {
    tipo: "Predio al aire libre",
    direccion: "Av. Escalada y Av. Fernández de la Cruz",
    zona: "Villa Soldati, Ciudad de Buenos Aires",
    descripcion: "Gran predio del sur de la ciudad usado para festivales masivos.",
  },
  "Estadio Presidente Perón": {
    tipo: "Estadio de fútbol",
    zona: "Avellaneda, Provincia de Buenos Aires",
    descripcion: "El Cilindro, estadio de Racing Club.",
  },
  "Teatro Ópera": {
    tipo: "Teatro",
    direccion: "Av. Corrientes 860",
    zona: "San Nicolás, Ciudad de Buenos Aires",
    descripcion: "Histórica sala de la calle Corrientes, sede de grandes musicales.",
  },
  "Usina del Arte": {
    tipo: "Centro cultural",
    direccion: "Agustín R. Caffarena 1",
    zona: "La Boca, Ciudad de Buenos Aires",
    descripcion: "Antigua usina eléctrica convertida en centro cultural, con un auditorio para música sinfónica.",
  },
  "Teatro San Martín": {
    tipo: "Teatro",
    direccion: "Av. Corrientes 1530",
    zona: "San Nicolás, Ciudad de Buenos Aires",
    descripcion: "Complejo teatral público con salas para teatro, danza y música.",
  },
  "Thelonious Bar": {
    tipo: "Club de jazz",
    direccion: "Jerónimo Salguero 1884",
    zona: "Palermo, Ciudad de Buenos Aires",
    descripcion: "Club de jazz íntimo, con shows en vivo de cercanía.",
  },
};

/** Recintos conocidos, para sugerirlos al cargar un evento. */
export const NOMBRES_RECINTOS = Object.keys(RECINTOS);

/** La ficha del recinto, o una basica con el nombre y la ciudad si no esta cargado. */
export function recintoDe(nombre: string, ciudad: string): Recinto {
  return RECINTOS[nombre] ?? { tipo: "Recinto", zona: ciudad, descripcion: "" };
}

/** Enlace para abrir el recinto en Google Maps. */
export function enlaceMapa(nombre: string, recinto: Recinto) {
  const consulta = [nombre, recinto.direccion, recinto.zona].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(consulta)}`;
}
