import { useState } from "react";
import type { Page } from "../types";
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
  inicial: string;
  tema: Tema;
  onCambiarTema: () => void;
  esAdmin?: boolean;
}

const CIRCULO = { width: 50, height: 50, borderRadius: 9999, background: "var(--tp-accent)", color: "var(--tp-on-accent)" } as const;

export default function Navbar({ currentPage, onNavigate, cartCount, notifications, onMarkNotificationsRead, inicial, tema, onCambiarTema, esAdmin = false }: Props) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const unread = notifications.filter((n) => !n.leida).length;

  // Una cuenta administradora no compra: en lugar de Mis Tickets y Devoluciones ve el panel
  const navItems: { label: string; page: Page }[] = esAdmin
    ? [
        { label: "Administración", page: "admin" },
        { label: "Inicio", page: "home" },
        { label: "Eventos", page: "events" },
        { label: "Reseñas", page: "resenas" },
      ]
    : [
        { label: "Inicio", page: "home" },
        { label: "Eventos", page: "events" },
        { label: "Mis Tickets", page: "mis-tickets" },
        { label: "Reseñas", page: "resenas" },
        { label: "Devoluciones", page: "devoluciones" },
      ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50" style={{ background: "var(--tp-bg)", borderBottom: "2px solid var(--tp-surface)" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 flex items-center justify-between gap-6 h-20">
        <div className="flex items-center gap-8 min-w-0">
          {/* Marca: la entrada con "TP" y la palabra TICKETPASS (en el celular, solo la entrada) */}
          <button type="button" onClick={() => onNavigate("home")} aria-label="TicketPass, ir al inicio" className="shrink-0 flex items-center bg-transparent border-0 p-0 cursor-pointer">
            <Logo variante="horizontal" alto={40} className="hidden sm:block" />
            <Logo variante="icono" alto={40} className="sm:hidden" />
          </button>

          <nav aria-label="Principal" className="hidden lg:flex items-center gap-6">
            {navItems.map((item) => {
              const activa = currentPage === item.page;
              return (
                <button
                  key={item.page}
                  type="button"
                  onClick={() => onNavigate(item.page)}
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
          <BotonTema tema={tema} onCambiar={onCambiarTema} />

          {/* Notificaciones */}
          <div className="relative">
            <button
              type="button"
              aria-label={unread > 0 ? `Notificaciones, ${unread} sin leer` : "Notificaciones"}
              onClick={() => { setShowNotifications(!showNotifications); setShowMenu(false); }}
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
                  <button type="button" onClick={onMarkNotificationsRead} className="text-sm font-medium bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "var(--tp-text)" }}>Marcar leídas</button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="px-5 py-3 flex gap-3" style={{ borderBottom: "1px solid var(--tp-line)", background: n.leida ? "transparent" : "var(--tp-bg)" }}>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold truncate" style={{ color: "var(--tp-text)" }}>{n.titulo}</p>
                        <p className="text-sm mt-0.5 leading-snug" style={{ color: "var(--tp-text-2)" }}>{n.mensaje}</p>
                        <p className="text-xs mt-1" style={{ color: "var(--tp-text-3)" }}>{n.fecha}</p>
                      </div>
                      {!n.leida && <span className="w-2.5 h-2.5 rounded-full mt-1.5 shrink-0" style={{ background: "var(--tp-accent)" }} aria-label="Sin leer" />}
                    </div>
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
              key={item.page}
              type="button"
              onClick={() => { onNavigate(item.page); setShowMenu(false); }}
              className="text-left py-3 font-display text-4xl bg-transparent border-0 cursor-pointer"
              style={{ color: currentPage === item.page ? "var(--tp-accent)" : "var(--tp-echo)", borderBottom: "2px solid var(--tp-surface)" }}
            >
              {item.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  );
}
