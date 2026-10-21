import { useState } from "react";
import type { Page, SeccionAdmin } from "../types";
import type { Notification } from "../types";
import type { Tema } from "../tema";
import BotonTema from "./BotonTema";
import Logo from "./Logo";

interface Props {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  cartCount: number;
  notifications: Notification[];
  onMarkNotificationsRead: () => void;
  onAbrirNotificacion: (n: Notification) => void;
  /** Al desplegar la campanita se vuelven a pedir, para mostrar lo mas reciente. */
  onAbrirBandeja: () => void;
  inicial: string;
  tema: Tema;
  onCambiarTema: () => void;
  /** cliente: compra. admin: navega su panel. vista-previa: el admin mira el sitio como un usuario, sin comprar. */
  modo?: "cliente" | "admin" | "vista-previa";
  seccionAdmin?: SeccionAdmin;
  onSeccionAdmin?: (s: SeccionAdmin) => void;
  onVerComoUsuario?: () => void;
}

const SECCIONES_ADMIN: { label: string; seccion: SeccionAdmin }[] = [
  { label: "Resumen", seccion: "resumen" },
  { label: "Eventos", seccion: "eventos" },
  { label: "Reseñas", seccion: "resenas" },
  { label: "Correos", seccion: "correos" },
  { label: "Mensajería", seccion: "mensajeria" },
];

/** "hace 5 min", "hace 3 h", "ayer" o la fecha. */
export function haceCuanto(iso: string) {
  const minutos = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutos < 1) return "Recién";
  if (minutos < 60) return `Hace ${minutos} min`;
  if (minutos < 24 * 60) return `Hace ${Math.round(minutos / 60)} h`;
  if (minutos < 48 * 60) return "Ayer";
  return new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

const CIRCULO = { width: 50, height: 50, borderRadius: 9999, background: "var(--tp-accent)", color: "var(--tp-on-accent)" } as const;

export default function Navbar({ currentPage, onNavigate, cartCount, notifications, onMarkNotificationsRead, onAbrirNotificacion, onAbrirBandeja, inicial, tema, onCambiarTema, modo = "cliente", seccionAdmin, onSeccionAdmin, onVerComoUsuario }: Props) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const unread = notifications.filter((n) => !n.leida).length;

  const esAdmin = modo !== "cliente";
  // El admin navega su panel; en la vista previa ve el sitio publico (sin Mis Tickets ni Devoluciones: no compra)
  const navItems: { clave: string; label: string; activa: boolean; ir: () => void }[] =
    modo === "admin"
      ? SECCIONES_ADMIN.map((s) => ({ clave: s.seccion, label: s.label, activa: currentPage === "admin" && seccionAdmin === s.seccion, ir: () => onSeccionAdmin?.(s.seccion) }))
      : (modo === "vista-previa"
          ? [{ label: "Inicio", page: "home" as Page }, { label: "Eventos", page: "events" as Page }, { label: "Reseñas", page: "resenas" as Page }]
          : [
              { label: "Inicio", page: "home" as Page },
              { label: "Eventos", page: "events" as Page },
              { label: "Mis Tickets", page: "mis-tickets" as Page },
              { label: "Reseñas", page: "resenas" as Page },
              { label: "Devoluciones", page: "devoluciones" as Page },
            ]
        ).map((i) => ({ clave: i.page, label: i.label, activa: currentPage === i.page, ir: () => onNavigate(i.page) }));

  return (
    <header className="fixed top-0 left-0 right-0 z-50" style={{ background: "var(--tp-bg)", borderBottom: "2px solid var(--tp-surface)" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 flex items-center justify-between gap-6 h-20">
        <div className="flex items-center gap-8 min-w-0">
          {/* Marca: la entrada con "TP" y la palabra TICKETPASS (en el celular, solo la entrada) */}
          <button type="button" onClick={() => (modo === "admin" ? onSeccionAdmin?.("resumen") : onNavigate("home"))} aria-label={modo === "admin" ? "TicketPass, ir al resumen del panel" : "TicketPass, ir al inicio"} className="shrink-0 flex items-center bg-transparent border-0 p-0 cursor-pointer">
            <Logo variante="horizontal" alto={40} className="hidden sm:block" />
            <Logo variante="icono" alto={40} className="sm:hidden" />
          </button>

          <nav aria-label="Principal" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const activa = item.activa;
              return (
                <button
                  key={item.clave}
                  type="button"
                  onClick={item.ir}
                  aria-current={activa ? "page" : undefined}
                  className="bg-transparent border-0 cursor-pointer text-base font-medium hover:underline"
                  style={{ color: "var(--tp-text)", textDecorationLine: activa ? "underline" : undefined, textDecorationColor: "var(--tp-accent)", textDecorationThickness: 2, textUnderlineOffset: 6 }}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {modo === "admin" && (
            <button
              type="button"
              onClick={onVerComoUsuario}
              className="hidden md:inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold cursor-pointer bg-transparent hover:border-[var(--tp-accent)]"
              style={{ border: "1.5px solid var(--tp-line)", color: "var(--tp-text)" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
              Ver como usuario
            </button>
          )}
          <BotonTema tema={tema} onCambiar={onCambiarTema} />

          {/* Notificaciones */}
          <div className="relative">
            <button
              type="button"
              aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
              onClick={() => { if (!showNotifications) onAbrirBandeja(); setShowNotifications(!showNotifications); setShowMenu(false); }}
              className="relative w-11 h-11 flex items-center justify-center bg-transparent border-0 cursor-pointer hover:text-[var(--tp-accent)]"
              style={{ color: showNotifications ? "var(--tp-accent)" : "var(--tp-text)" }}
            >
              <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              {unread > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)", fontSize: 11 }}>
                  {unread}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-14 w-80 rounded-[20px] overflow-hidden" style={{ background: "var(--tp-surface)", border: "2px solid var(--tp-line)" }}>
                <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: "2px solid var(--tp-line)" }}>
                  <span className="font-display text-2xl" style={{ color: "var(--tp-display)" }}>Notificaciones</span>
                  {unread > 0 && <button type="button" onClick={onMarkNotificationsRead} className="text-sm font-medium bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "var(--tp-text)" }}>Marcar leídas</button>}
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.length === 0 && (
                    <p className="m-0 px-5 py-8 text-sm text-center" style={{ color: "var(--tp-text-2)" }}>No tenés notificaciones todavía. Te avisamos acá cuando compres, cambie un evento o haya novedades.</p>
                  )}
                  {notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => { onAbrirNotificacion(n); if (n.destino) setShowNotifications(false); }}
                      className="w-full text-left px-5 py-3 flex gap-3 border-0 cursor-pointer hover:brightness-110"
                      style={{ borderBottom: "1px solid var(--tp-line)", background: n.leida ? "transparent" : "var(--tp-bg)", color: "inherit", font: "inherit" }}
                    >
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold" style={{ color: "var(--tp-text)" }}>{n.titulo}</span>
                        <span className="block text-sm mt-0.5 leading-snug" style={{ color: "var(--tp-text-2)" }}>{n.mensaje}</span>
                        <span className="block text-xs mt-1" style={{ color: "var(--tp-text-3)" }}>{haceCuanto(n.fecha)}</span>
                      </span>
                      {!n.leida && <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: "var(--tp-accent)" }} aria-label="Sin leer" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Carrito */}
          {!esAdmin && <button
            type="button"
            aria-label={cartCount > 0 ? `Carrito, ${cartCount} entradas` : "Carrito"}
            onClick={() => { onNavigate("cart"); setShowNotifications(false); }}
            className="relative w-11 h-11 flex items-center justify-center bg-transparent border-0 cursor-pointer hover:text-[var(--tp-accent)]"
            style={{ color: currentPage === "cart" ? "var(--tp-accent)" : "var(--tp-text)" }}
          >
            <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full flex items-center justify-center font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)", fontSize: 11 }}>
                {cartCount}
              </span>
            )}
          </button>}

          {/* Perfil: segundo circulo rosa */}
          <button
            type="button"
            aria-label="Mi perfil"
            onClick={() => { onNavigate("perfil"); setShowNotifications(false); }}
            className="flex items-center justify-center border-0 cursor-pointer font-display text-2xl"
            style={CIRCULO}
          >
            {inicial}
          </button>

          {/* Menu en pantallas chicas */}
          <button
            type="button"
            aria-label="Abrir menú"
            aria-expanded={showMenu}
            className="lg:hidden w-11 h-11 flex items-center justify-center bg-transparent border-0 cursor-pointer"
            style={{ color: "var(--tp-text)" }}
            onClick={() => setShowMenu(!showMenu)}
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>

      {showMenu && (
        <nav aria-label="Principal" className="lg:hidden px-5 pb-6 flex flex-col" style={{ background: "var(--tp-bg)" }}>
          {navItems.map((item) => (
            <button
              key={item.clave}
              type="button"
              onClick={() => { item.ir(); setShowMenu(false); }}
              className="text-left py-3 font-display text-4xl bg-transparent border-0 cursor-pointer"
              style={{ color: item.activa ? "var(--tp-accent)" : "var(--tp-echo)", borderBottom: "2px solid var(--tp-surface)" }}
            >
              {item.label}
            </button>
          ))}
          {modo === "admin" && (
            <button type="button" onClick={() => { onVerComoUsuario?.(); setShowMenu(false); }} className="text-left py-3 font-display text-4xl bg-transparent border-0 cursor-pointer" style={{ color: "var(--tp-text)" }}>
              Ver como usuario
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
