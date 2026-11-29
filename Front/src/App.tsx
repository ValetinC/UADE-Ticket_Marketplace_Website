import { useEffect, useState } from "react";
import type { Page, CartItem, Notification, SeccionAdmin, Ticket } from "./types";
import BarraVistaPrevia from "./components/admin/BarraVistaPrevia";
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
  // Administracion: seccion del panel y "ver como usuario" (el sitio publico en solo lectura)
  const [seccionAdmin, setSeccionAdmin] = useState<SeccionAdmin>("resumen");
  const [vistaUsuario, setVistaUsuario] = useState(false);
  const [tema, setTema] = useState<Tema>(temaInicial);
  useEffect(() => aplicarTema(tema), [tema]);
  const cambiarTema = () => setTema((t) => (t === "oscuro" ? "claro" : "oscuro"));
  const [usuario, setUsuario] = useState<api.Usuario | null>(null);
  const [page, setPage] = useState<Page>("home");
  const [selectedEventId, setSelectedEventId] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  // null mientras se cargan las compras del usuario desde el backend
  const [tickets, setTickets] = useState<Ticket[] | null>(null);
  const [ticketsError, setTicketsError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || (page !== "mis-tickets" && page !== "perfil" && page !== "devoluciones" && page !== "resenas" && page !== "event-detail")) return;
    setTickets(null);
    setTicketsError(null);
    api.fetchMisTickets(localStorage.getItem("ticketpass_token"))
      .then(setTickets)
      .catch(() => { setTickets([]); setTicketsError("No pudimos cargar tus tickets. Intentá de nuevo en unos minutos."); });
  }, [page, isAuthenticated]);

  // Notificaciones del usuario: se piden al entrar y cada 15 s (las crea un consumidor del broker, asi que llegan
  // unos instantes despues de la compra, el cambio de un evento o el reintegro)
  async function cargarNotificaciones() {
    try { setNotifications((await api.obtenerNotificaciones()).notificaciones); } catch { /* se reintenta en el proximo ciclo */ }
  }

  useEffect(() => {
    if (!isAuthenticated) { setNotifications([]); return; }
    cargarNotificaciones();
    const ciclo = setInterval(cargarNotificaciones, 15000);
    const alVolver = () => { if (document.visibilityState === "visible") cargarNotificaciones(); };
    document.addEventListener("visibilitychange", alVolver);
    return () => { clearInterval(ciclo); document.removeEventListener("visibilitychange", alVolver); };
  }, [isAuthenticated]);

  /** Despues de una accion que genera una notificacion por el broker, se vuelve a pedir en unos segundos. */
  const refrescarNotificacionesEnBreve = () => { setTimeout(cargarNotificaciones, 1500); setTimeout(cargarNotificaciones, 5000); };

  async function marcarNotificacionesLeidas() {
    setNotifications((prev) => prev.map((n) => ({ ...n, leida: true })));
    try { setNotifications((await api.marcarNotificacionesLeidas()).notificaciones); } catch { /* queda marcada en pantalla */ }
  }

  /** Tocar una notificacion la marca leida y lleva a donde corresponde. */
  function abrirNotificacion(n: Notification) {
    if (!n.leida) {
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
      api.marcarNotificacionLeida(n.id).catch(() => {});
    }
    const destino = n.destino ?? "";
    if (destino.startsWith("evento:")) navigate("event-detail", destino.slice("evento:".length));
    else if (destino.startsWith("admin:")) { setSeccionAdmin(destino.slice("admin:".length) as SeccionAdmin); setVistaUsuario(false); navigate("admin"); }
    else if (destino === "mis-tickets" || destino === "devoluciones" || destino === "perfil") navigate(destino);
  }

  /** Pide el reintegro (202: se procesa desde la cola) y vuelve a cargar las compras para ver el nuevo estado. */
  async function pedirReintegro(ventaId: string) {
    const token = localStorage.getItem("ticketpass_token");
    await api.pedirReintegro(token, ventaId);
    refrescarNotificacionesEnBreve();
    setTickets(await api.fetchMisTickets(token));
  }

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
    return api.comprar(localStorage.getItem("ticketpass_token"), carritoItem.eventId, carritoItem.quantity, payMethod, carritoItem.sectionId, carritoItem.seats)
      .then((r) => { refrescarNotificacionesEnBreve(); return r; });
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
  }

  function handleLogout() {
    setVistaUsuario(false);
    setSeccionAdmin("resumen");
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
  }

  function removeFromCart(eventId: string, section?: string) {
    setCart((prev) => prev.filter((i) => !(i.eventId === eventId && (section === undefined || i.section === section))));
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
            modo={usuario?.rol !== "ADMIN" ? "cliente" : vistaUsuario ? "vista-previa" : "admin"}
            seccionAdmin={seccionAdmin}
            onSeccionAdmin={(s) => { setSeccionAdmin(s); navigate("admin"); }}
            onVerComoUsuario={() => { setVistaUsuario(true); navigate("home"); }}
            onMarkNotificationsRead={marcarNotificacionesLeidas}
            onAbrirNotificacion={abrirNotificacion}
            onAbrirBandeja={cargarNotificaciones}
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
              usuario={usuario}
              tickets={tickets}
              soloLectura={usuario?.rol === "ADMIN"}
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
              onPedirReintegro={pedirReintegro}
            />
          )}

          {page === "resenas" && (
            <Resenas onNavigate={navigate} soloLectura={usuario?.rol === "ADMIN"} tickets={tickets} />
          )}

          {page === "devoluciones" && (
            <Devoluciones tickets={tickets} error={ticketsError} onPedirReintegro={pedirReintegro} onNavigate={navigate} />
          )}


          {page === "admin" && usuario?.rol === "ADMIN" && <Admin seccion={seccionAdmin} />}

          {usuario?.rol === "ADMIN" && vistaUsuario && (
            <BarraVistaPrevia onVolver={() => { setVistaUsuario(false); navigate("admin"); }} />
          )}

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