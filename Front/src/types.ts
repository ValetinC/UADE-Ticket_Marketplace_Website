export type Page = "login" | "home" | "events" | "event-detail" | "cart" | "mis-tickets" | "resenas" | "devoluciones" | "perfil" | "servicios";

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
  hasAssignedSeats?: boolean;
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
}

export interface Review {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  productoId: string;
  ventaId: string;
  comentario: string;
  rating: number;
  fecha: string;
  likes: number;
  reportada: boolean;
  valoraciones: { usuarioId: string; valor: "util" | "no-util" }[];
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

export interface Notification {
  id: string;
  tipo: "compra" | "pago" | "envio" | "devolucion" | "promo";
  titulo: string;
  mensaje: string;
  fecha: string;
  leida: boolean;
}
