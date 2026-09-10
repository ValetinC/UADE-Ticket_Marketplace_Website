import { EVENTS } from "./data";
import type { Event } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) },
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<T>;
}

export interface AuthResponse {
  token: string;
  usuarioId: number;
  nombre: string;
  email: string;
  rol: string;
}

export function login(email: string, password: string) {
  return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export function register(nombre: string, email: string, password: string) {
  return request<AuthResponse>("/auth/registro", { method: "POST", body: JSON.stringify({ nombre, email, password }) });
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
}

export async function fetchEvents(): Promise<Event[]> {
  const events = await request<ApiEvent[]>("/eventos");
  return events.map((event) => ({
    id: String(event.id), title: event.titulo, artist: event.artista, venue: event.venue,
    city: event.ciudad, date: event.fecha, time: event.hora, category: event.categoria,
    imageId: "1540039155149-0d7908b85935", price: event.precio, stock: event.stock,
    rating: 0, reviewCount: 0, description: event.descripcion ?? "", tags: [],
  }));
}

export function localEvents(): Event[] {
  return EVENTS;
}
