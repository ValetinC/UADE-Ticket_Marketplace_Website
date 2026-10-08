import type { Event } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
  });
  if (!response.ok) {
    const body = await response.text();
    let message = body;
    try {
      const json = JSON.parse(body);
      message = json.detail ?? json.message ?? json.error ?? body;
    } catch {
      // la respuesta no es JSON: se usa el texto tal cual
    }
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export interface AuthResponse {
  token: string;
  usuarioId: number;
  nombre: string;
  email: string;
  rol: string;
}

export interface VentaResponse{
  id:number,
  eventoId: number,
  evento:string,
  sector:string,
  cantidad:number,
  precioUnitario:number,
  cargoServicio:number,
  total:number,
  metodoPago:string,
  referenciaPago:string,
  fecha:Date
}

export function login(email: string, password: string) {
  return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export function register(nombre: string, email: string, password: string) {
  return request<AuthResponse>("/auth/registro", { method: "POST", body: JSON.stringify({ nombre, email, password }) });
}

export function comprar(auth:string|null, eventoId: string, cantidad: number, metodoPago:string, sector:string){
  return request<VentaResponse>("/ventas", {method: "POST",headers:{Authorization: `Bearer ${auth}`}, body: JSON.stringify({eventoId,cantidad,metodoPago,sector})})
}


/** Actualmente sin funcion Debido a discrepancias entre datos en DB y datos mostrados en la pagina MisTickets
 * que requieren reescritura del codigo en cada capa
 *    CAMPOS DISCREPANTES DISPONIBLES: {eventId,eventTitle,eventDate,venue} disponibles en el objeto EVENT de VentaResponse, 
 *    CAMPOS FALTANTES: seat, section, orderId, status
*/
export function fetchCompras(auth:string|null){  
  return request <VentaResponse[]>("/ventas/mis-compras", {method: "GET",headers:{Authorization: `Bearer ${auth}`}})
}

interface ApiEvent {
  id: number;
  titulo: string;
  artista: string;
  venue: string;
  ciudad: string;
  fecha: string;
  hora: string;
  categoria: Event["category"];
  precio: number;
  stock: number;
  descripcion: string;
  imagenId: string;
  rating: number;
  cantidadResenas: number;
}

function mapEvent(event: ApiEvent): Event {
  return {
    id: String(event.id), title: event.titulo, artist: event.artista, venue: event.venue,
    city: event.ciudad, date: event.fecha, time: event.hora, category: event.categoria,
    imageId: event.imagenId, price: event.precio, stock: event.stock,
    rating: event.rating, reviewCount: event.cantidadResenas, description: event.descripcion ?? "", tags: [],
  };
}

export async function fetchEvents(): Promise<Event[]> {
  const events = await request<ApiEvent[]>("/eventos");
  return events.map(mapEvent);
}

export async function fetchEvent(id: string): Promise<Event> {
  return mapEvent(await request<ApiEvent>(`/eventos/${id}`));
}
