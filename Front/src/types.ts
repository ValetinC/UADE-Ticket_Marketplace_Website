export type SeccionAdmin = "resumen" | "eventos" | "resenas" | "correos" | "mensajeria";

export type Page = "login" | "home" | "events" | "event-detail" | "cart" | "mis-tickets" | "resenas" | "devoluciones" | "perfil" | "admin";

/** Tipo de entrada de un evento, definido por el admin. codigo: prefijo de los asientos si es numerado. */
export interface SectorEvento {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string | null;
  precio: number;
  disponibles: number;
  numerado: boolean;
  filas: number | null;
  asientosPorFila: number | null;
}

export interface Event {
  id: string;
  title: string;
  artist: string;
  venue: string;
  city: string;
  date: string;
  time: string;
  category: "concert" | "sports" | "theater" | "festival";
  imageId: string;
  price: number;
  stock: number;
  rating: number;
  reviewCount: number;
  description: string;
  tags: string[];
  /** Si algun tipo de entrada es numerado */
  hasAssignedSeats?: boolean;
  sectores: SectorEvento[];
  situacion?: SituacionEvento;
  motivoSituacion?: string | null;
  fechaOriginal?: string | null;
  horaOriginal?: string | null;
  /** Ficha del festival: logo, afiche del line-up, grilla ("Titulo: a, b" por linea), fotos ("url | epigrafe | credito") y sitio. */
  logoUrl?: string | null;
  lineupUrl?: string | null;
  lineup?: string | null;
  galeria?: string | null;
  sitioOficial?: string | null;
}

export interface Ticket {
  id: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  venue: string;
  section: string;
  seat?: string;
  price: number;
  status: "activo" | "usado" | "devuelto";
  purchaseDate: string;
  orderId: string;
  eventTime?: string;
  quantity?: number;
  paymentRef?: string;
  seats?: string[];
  /** Estado de la compra: CONFIRMADA, REINTEGRO_PENDIENTE (en la cola) o REINTEGRADA. */
  estadoVenta: EstadoVenta;
  referenciaReintegro?: string | null;
  fechaReintegro?: string | null;
  situacionEvento: SituacionEvento;
  motivoSituacion?: string | null;
  fechaOriginalEvento?: string | null;
  horaOriginalEvento?: string | null;
}

export type EstadoVenta = "CONFIRMADA" | "REINTEGRO_PENDIENTE" | "REINTEGRADA";
/** NORMAL, SUSPENDIDO (fecha a confirmar), REPROGRAMADO (nueva fecha) o CANCELADO. */
export type SituacionEvento = "NORMAL" | "SUSPENDIDO" | "REPROGRAMADO" | "CANCELADO";

/** Reseña tal como la devuelve el backend. */
export interface Review {
  id: number;
  eventoId: number;
  evento: string;
  autor: string;
  esMia: boolean;
  rating: number;
  comentario: string;
  fecha: string;
  utiles: number;
  noUtiles: number;
  miValoracion: "util" | "no-util" | null;
  reportada: boolean;
  motivoReporte: string | null;
  oculta: boolean;
  respuesta: string | null;
  fechaRespuesta: string | null;
}

export interface Devolucion {
  id: string;
  usuarioId: string;
  ventaId: string;
  productoId: string;
  productoNombre: string;
  motivo: string;
  estado: "pendiente" | "en-revision" | "aceptada" | "rechazada";
  metodo: "creditos" | "reintegro" | "cambio" | null;
  fechaSolicitud: string;
  fechaResolucion: string | null;
  motivoResolucion: string | null;
}

export interface CartItem {
  eventId: string;
  title: string;
  date: string;
  venue: string;
  quantity: number;
  price: number;
  section: string;
  sectionId: string;
  seats?: string[];
}

/** Notificacion de la campanita, guardada en el backend para cada usuario. destino: a donde lleva al tocarla. */
export interface Notification {
  id: number;
  tipo: "compra" | "evento" | "devolucion" | "resena" | "promo" | "cuenta" | "admin";
  titulo: string;
  mensaje: string;
  destino: string | null;
  /** Fecha y hora ISO */
  fecha: string;
  leida: boolean;
}
