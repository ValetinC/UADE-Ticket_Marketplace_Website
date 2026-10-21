import type { EstadoVenta, Event, Notification, Review, SectorEvento, SituacionEvento, Ticket } from "./types";
import { eventoFinalizado } from "./fechas";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api/v1";

export interface AsientoResponse {
  id: string;
  sector: string;
  fila: string;
  numero: number;
  disponible: boolean;
}

export class ApiError extends Error {
  /** tipo: ultimo tramo del "type" de Problem Details (ej. "email-no-verificado"), si lo hay */
  constructor(public status: number, message: string, public tipo?: string) {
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
    let tipo: string | undefined;
    try {
      const json = JSON.parse(body);
      message = json.detail ?? json.message ?? json.error ?? body;
      if (typeof json.type === "string") tipo = json.type.split("/").pop();
    } catch {
      // la respuesta no es JSON: se usa el texto tal cual
    }
    throw new ApiError(response.status, message, tipo);
  }
  // 202 sin cuerpo (por ejemplo, reenviar el codigo)
  if (response.status === 204 || response.headers.get("content-length") === "0") return undefined as T;
  const texto = await response.text();
  return (texto ? JSON.parse(texto) : undefined) as T;
}

/**
 * Mensaje para mostrar ante un error de la API. Un 404 en una ruta que el front conoce suele significar que el
 * backend en ejecucion es una version anterior (el front se actualiza solo; el backend hay que reiniciarlo).
 */
export function mensajeDeError(e: unknown, generico: string) {
  if (e instanceof ApiError) {
    if (e.status === 404 && !e.tipo) return "El backend no tiene esta función todavía: reinicialo para que tome la versión nueva (Ctrl + C y mvn spring-boot:run).";
    return e.message || generico;
  }
  return "No se pudo conectar con el servidor. Verificá que el backend esté encendido.";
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
  fechaEvento:string,
  horaEvento:string,
  venue:string,
  ciudad:string,
  sector:string|null,
  cantidad:number,
  precioUnitario:number,
  cargoServicio:number,
  total:number,
  metodoPago:string,
  referenciaPago:string,
  fecha:string,
  asientos: string[],
  estado: EstadoVenta,
  referenciaReintegro: string | null,
  fechaReintegro: string | null,
  situacionEvento: SituacionEvento,
  motivoSituacion: string | null,
  fechaOriginalEvento: string | null,
  horaOriginalEvento: string | null,
}

export interface Usuario {
  id: number;
  nombre: string;
  email: string;
  rol: string;
  fechaRegistro: string | null;
}

export function obtenerPerfil(auth: string | null) {
  return request<Usuario>("/usuarios/me", { method: "GET", headers: { Authorization: `Bearer ${auth}` } });
}

export function actualizarNombre(auth: string | null, nombre: string) {
  return request<Usuario>("/usuarios/me", { method: "PATCH", headers: { Authorization: `Bearer ${auth}` }, body: JSON.stringify({ nombre }) });
}

export function login(email: string, password: string) {
  return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
}

export interface RegistroPendiente {
  email: string;
  correoEnviado: boolean;
  minutosValidez: number;
}

/** Crea la cuenta sin validar: el backend envia un codigo de 6 digitos al email. */
export function register(nombre: string, email: string, password: string) {
  return request<RegistroPendiente>("/auth/registro", { method: "POST", body: JSON.stringify({ nombre, email, password }) });
}

/** Valida el email con el codigo; si es correcto devuelve la sesion. */
export function verificarEmail(email: string, codigo: string) {
  return request<AuthResponse>("/auth/verificar", { method: "POST", body: JSON.stringify({ email, codigo }) });
}

export function reenviarCodigo(email: string) {
  return request<void>("/auth/reenviar-codigo", { method: "POST", body: JSON.stringify({ email }) });
}

export interface Suscripciones {
  noticias: boolean;
  promociones: boolean;
  sorteos: boolean;
}

export function obtenerSuscripciones(auth: string | null) {
  return request<Suscripciones>("/usuarios/me/suscripciones", { method: "GET", headers: { Authorization: `Bearer ${auth}` } });
}

export function actualizarSuscripciones(auth: string | null, s: Suscripciones) {
  return request<Suscripciones>("/usuarios/me/suscripciones", { method: "PUT", headers: { Authorization: `Bearer ${auth}` }, body: JSON.stringify(s) });
}

export function comprar(auth:string|null, eventoId: string, cantidad: number, metodoPago:string, sector:string, asientos: string[] = []){
  return request<VentaResponse>("/ventas", {method: "POST",headers:{Authorization: `Bearer ${auth}`}, body: JSON.stringify({eventoId,cantidad,metodoPago,sector,asientos})})
}


export function fetchAsientos(eventId: string) {
  return request<AsientoResponse[]>(`/eventos/${eventId}/asientos`);
}

export function fetchCompras(auth:string|null){
  return request <VentaResponse[]>("/ventas/mis-compras", {method: "GET",headers:{Authorization: `Bearer ${auth}`}})
}

/** Cada venta es un ticket: el estado sale de la fecha del evento (no hay asientos ni check-in en el sistema). */
export async function fetchMisTickets(auth: string | null): Promise<Ticket[]> {
  const ventas = await fetchCompras(auth);
  return ventas.map((v) => ({
    id: String(v.id),
    eventId: String(v.eventoId),
    eventTitle: v.evento,
    eventDate: v.fechaEvento ?? "",
    eventTime: v.horaEvento ?? undefined,
    venue: [v.venue, v.ciudad].filter(Boolean).join(", "),
    section: v.sector ?? "General",
    price: Number(v.total),
    // Devuelto: reintegrado, en proceso o de un evento cancelado. Usado: el evento ya paso.
    status: v.estado !== "CONFIRMADA" || v.situacionEvento === "CANCELADO" ? "devuelto" : eventoFinalizado(v.fechaEvento) ? "usado" : "activo",
    purchaseDate: v.fecha.slice(0, 10),
    orderId: `#${v.id}`,
    quantity: v.cantidad,
    paymentRef: v.referenciaPago,
    seats: v.asientos ?? [],
    estadoVenta: v.estado ?? "CONFIRMADA",
    referenciaReintegro: v.referenciaReintegro,
    fechaReintegro: v.fechaReintegro,
    situacionEvento: v.situacionEvento ?? "NORMAL",
    motivoSituacion: v.motivoSituacion,
    fechaOriginalEvento: v.fechaOriginalEvento,
    horaOriginalEvento: v.horaOriginalEvento,
  }));
}

/** Pide la devolucion de una compra (evento suspendido o reprogramado). El backend responde 202: se procesa por la cola. */
export function pedirReintegro(auth: string | null, ventaId: string) {
  return request<VentaResponse>(`/ventas/${ventaId}/reintegro`, { method: "POST", headers: { Authorization: `Bearer ${auth}` } });
}

export interface ApiEvent {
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
  asientosNumerados: boolean;
  situacion: SituacionEvento;
  motivoSituacion: string | null;
  fechaOriginal: string | null;
  horaOriginal: string | null;
  logoUrl: string | null;
  lineupUrl: string | null;
  lineup: string | null;
  galeria: string | null;
  sitioOficial: string | null;
  sectores: SectorEvento[];
}

function mapEvent(event: ApiEvent): Event {
  return {
    id: String(event.id), title: event.titulo, artist: event.artista, venue: event.venue,
    city: event.ciudad, date: event.fecha, time: event.hora, category: event.categoria,
    imageId: event.imagenId, price: event.precio, stock: event.stock,
    rating: event.rating, reviewCount: event.cantidadResenas, description: event.descripcion ?? "", tags: [],
    hasAssignedSeats: event.asientosNumerados,
    situacion: event.situacion ?? "NORMAL", motivoSituacion: event.motivoSituacion, fechaOriginal: event.fechaOriginal, horaOriginal: event.horaOriginal,
    logoUrl: event.logoUrl, lineupUrl: event.lineupUrl, lineup: event.lineup, galeria: event.galeria, sitioOficial: event.sitioOficial,
    sectores: (event.sectores ?? []).map((s) => ({ ...s, precio: Number(s.precio) })),
  };
}

/** La imagen de un evento: un ID de foto de Unsplash (eventos de ejemplo) o una URL completa (cargada por el admin). */
export function urlImagen(imagen: string | null | undefined, ancho: number, alto: number) {
  if (!imagen) return "";
  if (/^https?:\/\//.test(imagen)) return imagen;
  return `https://images.unsplash.com/photo-${imagen}?w=${ancho}&h=${alto}&fit=crop&auto=format`;
}

export async function fetchEvents(): Promise<Event[]> {
  const events = await request<ApiEvent[]>("/eventos");
  return events.map(mapEvent);
}

export async function fetchEvent(id: string): Promise<Event> {
  return mapEvent(await request<ApiEvent>(`/eventos/${id}`));
}

// ---------- Administracion (requiere rol ADMIN) ----------

export interface PeriodoAdmin { compras: number; entradas: number; recaudacion: number }
export interface OcupacionEvento { id: number; titulo: string; fecha: string; venue: string; vendidas: number; capacidad: number; stock: number }
export interface ResumenAdmin {
  hoy: PeriodoAdmin;
  mes: PeriodoAdmin;
  usuarios: number;
  usuariosVerificados: number;
  suscriptos: number;
  resenasSinResponder: number;
  resenasReportadas: number;
  proximosEventos: OcupacionEvento[];
}

export interface ColaBroker { nombre: string; descripcion: string; pendientes: number; recibidos: number; consumidos: number; consumidores: number }
export interface MensajeFallido { id: number; tipo: string | null; colaOriginal: string | null; fecha: string; contenido: string | null; outboxId: number | null; motivo: string | null }
export interface EventoOutboxResumen { id: number; tipo: string; estado: string; intentos: number; creado: string; publicado: string | null; ultimoError: string | null }
export interface NotificacionSoap { codigo: string; destinatario: string; tipo: string; asunto: string | null; fecha: string }
export interface MensajeriaAdmin {
  topico: string;
  colas: ColaBroker[];
  dlq: { mensajes: number; ultimos: MensajeFallido[] };
  outbox: { pendientes: number; publicados: number; ultimos: EventoOutboxResumen[] };
  notificacionesSoap: NotificacionSoap[];
}

const conToken = (auth: string | null) => ({ Authorization: `Bearer ${auth}` });

export function obtenerResumenAdmin(auth: string | null) {
  return request<ResumenAdmin>("/admin/resumen", { method: "GET", headers: conToken(auth) });
}

export function obtenerMensajeria(auth: string | null) {
  return request<MensajeriaAdmin>("/admin/mensajeria", { method: "GET", headers: conToken(auth) });
}

export function reintentarDlq(auth: string | null) {
  return request<{ reintentados: number }>("/admin/mensajeria/dlq/reintentar", { method: "POST", headers: conToken(auth) });
}

export interface EventoAdmin { evento: ApiEvent; activo: boolean; vendidas: number; reintegrosPendientes: number; reintegradas: number; vendidasPorSector: Record<number, number> }

/** Un tipo de entrada en el formulario. clave: identificador local (los nuevos todavia no tienen id). */
export interface SectorForm {
  clave: string;
  id: number | null;
  nombre: string;
  descripcion: string;
  precio: number;
  disponibles: number;
  numerado: boolean;
  filas: number;
  asientosPorFila: number;
}

/** Datos del formulario de alta y edicion de eventos (mismos nombres que espera el backend). */
export interface EventoForm {
  titulo: string;
  artista: string;
  venue: string;
  ciudad: string;
  fecha: string;
  hora: string;
  categoria: Event["category"];
  descripcion: string;
  imagenId: string;
  activo: boolean;
  sectores: SectorForm[];
  logoUrl: string;
  lineupUrl: string;
  lineup: string;
  galeria: string;
  sitioOficial: string;
}

export function listarEventosAdmin(auth: string | null) {
  return request<EventoAdmin[]>("/admin/eventos", { method: "GET", headers: conToken(auth) });
}

/** Lo que espera el backend: cada tipo manda disponibles (si no es numerado) o filas y asientos (si lo es). */
function cuerpoEvento(datos: EventoForm) {
  return JSON.stringify({
    ...datos,
    sectores: datos.sectores.map((s) => ({
      id: s.id, nombre: s.nombre.trim(), descripcion: s.descripcion.trim(), precio: s.precio, numerado: s.numerado,
      disponibles: s.numerado ? null : s.disponibles, filas: s.numerado ? s.filas : null, asientosPorFila: s.numerado ? s.asientosPorFila : null,
    })),
  });
}

export function crearEvento(auth: string | null, datos: EventoForm) {
  return request<ApiEvent>("/admin/eventos", { method: "POST", headers: conToken(auth), body: cuerpoEvento(datos) });
}

export function editarEvento(auth: string | null, id: number, datos: EventoForm) {
  return request<ApiEvent>(`/admin/eventos/${id}`, { method: "PUT", headers: conToken(auth), body: cuerpoEvento(datos) });
}

export function darDeBajaEvento(auth: string | null, id: number) {
  return request<void>(`/admin/eventos/${id}`, { method: "DELETE", headers: conToken(auth) });
}

export function suspenderEvento(auth: string | null, id: number, motivo: string) {
  return request<ApiEvent>(`/admin/eventos/${id}/suspension`, { method: "POST", headers: conToken(auth), body: JSON.stringify({ motivo }) });
}

export function reprogramarEvento(auth: string | null, id: number, fecha: string, hora: string) {
  return request<ApiEvent>(`/admin/eventos/${id}/reprogramacion`, { method: "POST", headers: conToken(auth), body: JSON.stringify({ fecha, hora }) });
}

/** 202: el evento queda cancelado y los reintegros se procesan desde la cola. */
export function cancelarEvento(auth: string | null, id: number, motivo: string) {
  return request<ApiEvent>(`/admin/eventos/${id}/cancelacion`, { method: "POST", headers: conToken(auth), body: JSON.stringify({ motivo }) });
}

/** Solo para eventos dados de baja y sin entradas vendidas. */
export function eliminarEvento(auth: string | null, id: number) {
  return request<void>(`/admin/eventos/${id}?definitivo=true`, { method: "DELETE", headers: conToken(auth) });
}

// ---------- Reseñas ----------

const tokenActual = () => localStorage.getItem("ticketpass_token");
/** Con sesion, el backend marca cuales son mias y como las vote. */
const conSesion = (): Record<string, string> => (tokenActual() ? { Authorization: `Bearer ${tokenActual()}` } : {});

export function listarResenas(eventoId?: string | number) {
  return request<Review[]>(eventoId === undefined ? "/resenas" : `/eventos/${eventoId}/resenas`, { method: "GET", headers: conSesion() });
}

export function crearResena(eventoId: string | number, rating: number, comentario: string) {
  return request<Review>(`/eventos/${eventoId}/resenas`, { method: "POST", headers: conSesion(), body: JSON.stringify({ rating, comentario }) });
}

export function editarResena(id: number, rating: number, comentario: string) {
  return request<Review>(`/resenas/${id}`, { method: "PUT", headers: conSesion(), body: JSON.stringify({ rating, comentario }) });
}

export function eliminarResena(id: number) {
  return request<void>(`/resenas/${id}`, { method: "DELETE", headers: conSesion() });
}

export function reportarResena(id: number, motivo: string) {
  return request<void>(`/resenas/${id}/reportes`, { method: "POST", headers: conSesion(), body: JSON.stringify({ motivo }) });
}

export function valorarResena(id: number, valor: "util" | "no-util" | null) {
  return request<Review>(`/resenas/${id}/valoracion`, { method: "PUT", headers: conSesion(), body: JSON.stringify({ valor }) });
}

export type FiltroResenasAdmin = "todas" | "sin-respuesta" | "reportadas" | "ocultas";

export function listarResenasAdmin(filtro: FiltroResenasAdmin) {
  return request<Review[]>(`/admin/resenas?filtro=${filtro}`, { method: "GET", headers: conSesion() });
}

export function responderResena(id: number, texto: string) {
  return request<Review>(`/admin/resenas/${id}/respuesta`, { method: "PUT", headers: conSesion(), body: JSON.stringify({ texto }) });
}

export function borrarRespuestaResena(id: number) {
  return request<Review>(`/admin/resenas/${id}/respuesta`, { method: "DELETE", headers: conSesion() });
}

export function moderarResena(id: number, cambios: { oculta?: boolean; descartarReporte?: boolean }) {
  return request<Review>(`/admin/resenas/${id}`, { method: "PATCH", headers: conSesion(), body: JSON.stringify(cambios) });
}


// ---------------------------------------------------------------- Correos manuales (admin)

export type TemaSuscripcion = "noticias" | "promociones" | "sorteos";

export interface DestinatarioCorreo { nombre: string; email: string; verificado: boolean; noticias: boolean; promociones: boolean; sorteos: boolean }
export interface AudienciaCorreos { noticias: number; promociones: number; sorteos: number; usuarios: DestinatarioCorreo[] }
export interface EnvioCorreo { id: number; fecha: string; asunto: string; destino: string; destinatarios: number; enviados: number; autor: string }
export interface EnvioCorreoForm {
  destino: "persona" | "suscriptores";
  email: string;
  temas: TemaSuscripcion[];
  asunto: string;
  mensaje: string;
  textoBoton: string;
  urlBoton: string;
}

export function obtenerAudienciaCorreos() {
  return request<AudienciaCorreos>("/admin/correos/audiencia", { method: "GET", headers: conSesion() });
}

export function listarEnviosCorreo() {
  return request<EnvioCorreo[]>("/admin/correos", { method: "GET", headers: conSesion() });
}

/** El backend responde 202: el envio queda registrado y los correos salen por la cola. */
export function enviarCorreoManual(datos: EnvioCorreoForm) {
  return request<EnvioCorreo>("/admin/correos", { method: "POST", headers: conSesion(), body: JSON.stringify(datos) });
}

// ---------------------------------------------------------------- Notificaciones (campanita)

export interface BandejaNotificaciones { noLeidas: number; notificaciones: Notification[] }

export function obtenerNotificaciones() {
  return request<BandejaNotificaciones>("/usuarios/me/notificaciones", { method: "GET", headers: conSesion() });
}

export function marcarNotificacionesLeidas() {
  return request<BandejaNotificaciones>("/usuarios/me/notificaciones/leidas", { method: "POST", headers: conSesion() });
}

export function marcarNotificacionLeida(id: number) {
  return request<BandejaNotificaciones>(`/usuarios/me/notificaciones/${id}/leida`, { method: "POST", headers: conSesion() });
}
