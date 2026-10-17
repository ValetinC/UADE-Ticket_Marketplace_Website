import { useEffect, useState } from "react";
import type { Page, Review, Devolucion, CartItem, Notification, Ticket } from "./types";
import { INITIAL_REVIEWS, INITIAL_DEVOLUCIONES, MY_TICKETS, NOTIFICATIONS } from "./data";
import Navbar from "./components/Navbar";
import IntroTicket from "./components/IntroTicket";
import { aplicarTema, temaInicial, type Tema } from "./tema";
import Home from "./pages/Home";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import Cart from "./pages/Cart";
import MisTickets from "./pages/MisTickets";
import Resenas from "./pages/Resenas";
import Devoluciones from "./pages/Devoluciones";
import Perfil from "./pages/Perfil";
import Auth from "./pages/Auth";
import Admin from "./pages/Admin";
import * as api from "./api";


let reviewCounter = 10;
let devCounter = 10;

/** Pagina a la que se va despues de iniciar sesion: el mail de compra enlaza con ?ver=mis-tickets.
 *  Se lee una sola vez al cargar y se limpia la URL. */
const PAGINA_AL_ENTRAR: Page = (() => {
  const destino = new URLSearchParams(window.location.search).get("ver");
  if (destino) window.history.replaceState(null, "", window.location.pathname);
  return destino === "mis-tickets" ? "mis-tickets" : "home";
})();

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [destinoAlEntrar, setDestinoAlEntrar] = useState<Page>(PAGINA_AL_ENTRAR);
  const [tema, setTema] = useState<Tema>(temaInicial);
  useEffect(() => aplicarTema(tema), [tema]);
  const cambiarTema = () => setTema((t) => (t === "oscuro" ? "claro" : "oscuro"));
  const [usuario, setUsuario] = useState<api.Usuario | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [devoluciones, setDevoluciones] = useState<Devolucion[]>(INITIAL_DEVOLUCIONES);
  const [notifications, setNotifications] = useState<Notification[]>(NOTIFICATIONS);
  // null mientras se cargan las compras del usuario desde el backend
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || (page !== "mis-tickets" && page !== "perfil")) return;
    setTickets(null);
    setTicketsError(null);
    api.fetchMisTickets(localStorage.getItem("ticketpass_token"))
      .then(setTickets)
      .catch(() => { setTickets([]); setTicketsError("No pudimos cargar tus tickets. Intentá de nuevo en unos minutos."); });
  }, [page, isAuthenticated]);

  async function handleLogin(email: string, password: string) {
    const session = await api.login(email, password);
    localStorage.setItem("ticketpass_token", session.token);
    await cargarUsuario(session);
    setIsAuthenticated(true);
    setPage(session.rol === "ADMIN" ? "admin" : destinoAlEntrar);
    setDestinoAlEntrar("home");
  }

  // El registro no inicia sesion: primero hay que validar el email con el codigo
  function handleRegister(name: string, email: string, password: string) {
    return api.register(name, email, password);
  }

  async function handleVerificar(email: string, codigo: string) {
    const session = await api.verificarEmail(email, codigo);
    localStorage.setItem("ticketpass_token", session.token);
    await cargarUsuario(session);
    setIsAuthenticated(true);
    setPage(session.rol === "ADMIN" ? "admin" : destinoAlEntrar);
    setDestinoAlEntrar("home");
  }

  function handleCheckout(carritoItem: CartItem, payMethod: string) {
    return api.comprar(localStorage.getItem("ticketpass_token"), carritoItem.eventId, carritoItem.quantity, payMethod, carritoItem.sectionId, carritoItem.seats);
  }

  async function cargarUsuario(session: api.AuthResponse) {
    // Con el login ya se conoce nombre y email; el perfil agrega la fecha de registro
    setUsuario({ id: session.usuarioId, nombre: session.nombre, email: session.email, rol: session.rol, fechaRegistro: null });
    try {
      setUsuario(await api.obtenerPerfil(session.token));
    } catch {
      // si falla, se queda con los datos del login
    }
  }

  async function handleCambiarNombre(nombre: string) {
    if (!usuario) return;
    const actualizado = await api.actualizarNombre(localStorage.getItem("ticketpass_token"), nombre);
    setUsuario(actualizado);
    // Las resenas ya escritas por el usuario pasan a mostrar el nombre nuevo
    setReviews((prev) => prev.map((r) => r.usuarioId === String(actualizado.id) ? { ...r, usuarioNombre: actualizado.nombre } : r));
  }

  function handleLogout() {
    localStorage.removeItem("ticketpass_token");
    setUsuario(null);
    setIsAuthenticated(false);
    setPage("login");
  }

  function navigate(p: Page, eventId?: string) {
    if (eventId) setSelectedEventId(eventId);
    setPage(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Cart
  function addToCart(item: CartItem) {
    setCart((prev) => {
      const existing = prev.find((i) => i.eventId === item.eventId && i.section === item.section);
      if (existing) return prev.map((i) => {
        if (i.eventId !== item.eventId || i.section !== item.section) return i;
        if (item.seats) {
          const seats = [...new Set([...(i.seats ?? []), ...item.seats])];
          return { ...i, seats, quantity: seats.length };
        }
        return { ...i, quantity: i.quantity + item.quantity };
      });
      return [...prev, item];
    });
    addNotification({ tipo: "compra", titulo: "Entrada agregada al carrito", mensaje: `${item.title} — ${item.section} fue agregada a tu carrito.` });
  }

  function removeFromCart(eventId: string, section?: string) {
    setCart((prev) => prev.filter((i) => !(i.eventId === eventId && (section === undefined || i.section === section))));
  }

  // Reseñas
  function crearResena(r: Omit<Review, "id" | "fecha" | "likes" | "reportada" | "valoraciones">) {
    const newR: Review = { ...r, id: `r${++reviewCounter}`, fecha: new Date().toISOString().split("T")[0], likes: 0, reportada: false, valoraciones: [] };
    setReviews((prev) => [newR, ...prev]);
  }

  function editarResena(resenaId: string, usuarioId: string, comentario: string, rating: number) {
    setReviews((prev) => prev.map((r) => r.id === resenaId && r.usuarioId === usuarioId ? { ...r, comentario, rating } : r));
  }

  function eliminarResena(resenaId: string, usuarioId: string) {
    setReviews((prev) => prev.filter((r) => !(r.id === resenaId && r.usuarioId === usuarioId)));
  }

  function reportarResena(resenaId: string, _motivo: string) {
    setReviews((prev) => prev.map((r) => r.id === resenaId ? { ...r, reportada: true } : r));
  }

  function valorarResena(usuarioId: string, resenaId: string, valor: "util" | "no-util") {
    setReviews((prev) => prev.map((r) => {
      if (r.id !== resenaId) return r;
      const exists = r.valoraciones.find((v) => v.usuarioId === usuarioId);
      // Tocar de nuevo el mismo voto lo quita; tocar el otro lo cambia
      if (exists?.valor === valor) return { ...r, valoraciones: r.valoraciones.filter((v) => v.usuarioId !== usuarioId) };
      if (exists) return { ...r, valoraciones: r.valoraciones.map((v) => v.usuarioId === usuarioId ? { ...v, valor } : v) };
      return { ...r, valoraciones: [...r.valoraciones, { usuarioId, valor }] };
    }));
  }

  // Devoluciones
  function solicitarDevolucion(usuarioId: string, ventaId: string, productoId: string, motivo: string) {
    const ticket = MY_TICKETS.find((t) => t.orderId === ventaId);
    const newD: Devolucion = {
      id: `d${++devCounter}`,
      usuarioId,
      ventaId,
      productoId,
      productoNombre: ticket ? `${ticket.eventTitle} — ${ticket.section}` : productoId,
      motivo,
      estado: "pendiente",
      metodo: null,
      fechaSolicitud: new Date().toISOString().split("T")[0],
      fechaResolucion: null,
      motivoResolucion: null,
    };
    setDevoluciones((prev) => [newD, ...prev]);
    addNotification({ tipo: "devolucion", titulo: "Solicitud de devolución recibida", mensaje: `Tu solicitud para ${newD.productoNombre} está siendo procesada.` });
  }

  function metodoDevolucion(devolucionId: string, metodo: "creditos" | "reintegro" | "cambio") {
    setDevoluciones((prev) => prev.map((d) => d.id === devolucionId ? { ...d, metodo, estado: "en-revision" } : d));
  }

  function resolverDevolucion(devolucionId: string, motivo: string, accion: "aceptar" | "rechazar") {
    setDevoluciones((prev) => prev.map((d) => d.id === devolucionId ? {
      ...d,
      estado: accion === "aceptar" ? "aceptada" : "rechazada",
      fechaResolucion: new Date().toISOString().split("T")[0],
      motivoResolucion: motivo || (accion === "aceptar" ? "Devolución aprobada." : "Devolución rechazada."),
    } : d));
    addNotification({ tipo: "devolucion", titulo: accion === "aceptar" ? "Devolución aprobada" : "Devolución rechazada", mensaje: accion === "aceptar" ? "Tu devolución fue aprobada. El reintegro será procesado en breve." : "Tu solicitud de devolución fue rechazada." });
  }

  // Notifications
  function addNotification(n: Omit<Notification, "id" | "fecha" | "leida">) {
    setNotifications((prev) => [{ ...n, id: `n${Date.now()}`, fecha: new Date().toISOString().split("T")[0], leida: false }, ...prev]);
  }

  function markNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, leida: true })));
  }

  return (
    <div
      className="min-h-screen"
      style={{
        background: "var(--tp-bg)",
        color: "var(--tp-text)",
      }}
    >
      <IntroTicket />
      {!isAuthenticated ? (
        <Auth
          tema={tema}
          onCambiarTema={cambiarTema}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onVerificar={handleVerificar}
        />
      ) : (
        <>
          <Navbar
            currentPage={page}
            onNavigate={navigate}
            cartCount={cart.reduce(
              (s, i) => s + i.quantity,
              0
            )}
            notifications={notifications}
            inicial={(usuario?.nombre ?? "U").charAt(0).toUpperCase()}
            tema={tema}
            onCambiarTema={cambiarTema}
            esAdmin={usuario?.rol === "ADMIN"}
            onMarkNotificationsRead={
              markNotificationsRead
            }
          />

          {page === "home" && (
            <Home
              onNavigate={navigate}
              onAddToCart={addToCart}
            />
          )}

          {page === "events" && (
            <Events onNavigate={navigate} />
          )}

          {page === "event-detail" && (
            <EventDetail
              eventId={selectedEventId}
              onNavigate={navigate}
              onAddToCart={addToCart}
              cartItems={cart}
              reviews={reviews}
              onAddReview={crearResena}
              onValorateReview={valorarResena}
              onReportReview={reportarResena}
              usuario={usuario}
            />
          )}

          {page === "cart" && (
            <Cart
              cart={cart}
              onNavigate={navigate}
              onRemoveFromCart={removeFromCart}
              onClearCart={() => setCart([])}
              onConfirm={handleCheckout}
            />
          )}

          {page === "mis-tickets" && (
            <MisTickets
              tickets={tickets}
              error={ticketsError}
              onNavigate={navigate}
            />
          )}

          {page === "resenas" && (
            <Resenas
              usuario={usuario}
              reviews={reviews}
              onNavigate={navigate}
              onAddReview={crearResena}
              onEditReview={editarResena}
              onDeleteReview={eliminarResena}
              onReportReview={reportarResena}
              onValorateReview={valorarResena}
            />
          )}

          {page === "devoluciones" && (
            <Devoluciones
              devoluciones={devoluciones}
              onSolicitar={solicitarDevolucion}
              onSetMetodo={metodoDevolucion}
              onResolver={resolverDevolucion}
              onNavigate={navigate}
            />
          )}


          {page === "admin" && usuario?.rol === "ADMIN" && <Admin />}

          {page === "perfil" && (
            <Perfil
              tickets={tickets ?? []}
              usuario={usuario}
              onCambiarNombre={handleCambiarNombre}
              notifications={notifications}
              onNavigate={navigate}
              onLogout={handleLogout}
            />
          )}
        </>
      )}
    </div>
  );
}