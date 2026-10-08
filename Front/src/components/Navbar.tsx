import { useState } from "react";
import type { Page } from "../types";
import type { Notification } from "../types";

interface Props {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  cartCount: number;
  notifications: Notification[];
  onMarkNotificationsRead: () => void;
  inicial: string;
}

export default function Navbar({ currentPage, onNavigate, cartCount, notifications, onMarkNotificationsRead, inicial }: Props) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const unread = notifications.filter((n) => !n.leida).length;

  const navItems: { label: string; page: Page }[] = [
    { label: "Inicio", page: "home" },
    { label: "Eventos", page: "events" },
    { label: "Mis Tickets", page: "mis-tickets" },
    { label: "Reseñas", page: "resenas" },
    { label: "Devoluciones", page: "devoluciones" },
    { label: "Servicios", page: "servicios" },
  ];

  const iconMap: Record<string, string> = {
    compra: "🎟",
    pago: "💳",
    envio: "📦",
    devolucion: "↩️",
    promo: "⚡",
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b" style={{ borderColor: "#1e1e32", background: "rgba(8,8,16,0.92)", backdropFilter: "blur(16px)" }}>
      <div className="max-w-7xl mx-auto px-4 flex items-center justify-between h-16">
        {/* Logo */}
        <button onClick={() => onNavigate("home")} className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)" }}>
            T
          </div>
          <span className="font-display font-bold text-lg tracking-tight text-white">
            Tick<span style={{ color: "#a855f7" }}>et</span>Pass
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className="px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200"
              style={{
                color: currentPage === item.page ? "#a855f7" : "#9090b0",
                background: currentPage === item.page ? "rgba(124,58,237,0.12)" : "transparent",
              }}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => { setShowNotifications(!showNotifications); setShowMenu(false); }}
              className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
              style={{ background: showNotifications ? "rgba(124,58,237,0.2)" : "rgba(255,255,255,0.05)" }}
            >
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" style={{ color: "#9090b0" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
              </svg>
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold" style={{ background: "#f43f5e", color: "#fff", fontSize: "10px" }}>
                  {unread}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-11 w-80 rounded-xl border overflow-hidden shadow-2xl" style={{ background: "#0f0f1a", borderColor: "#1e1e32", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
                <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: "#1e1e32" }}>
                  <span className="text-sm font-semibold text-white">Notificaciones</span>
                  <button onClick={onMarkNotificationsRead} className="text-xs" style={{ color: "#a855f7" }}>Marcar leídas</button>
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {notifications.map((n) => (
                    <div key={n.id} className="px-4 py-3 border-b flex gap-3" style={{ borderColor: "#1e1e32", background: n.leida ? "transparent" : "rgba(124,58,237,0.06)" }}>
                      <span className="text-lg mt-0.5">{iconMap[n.tipo]}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-white truncate">{n.titulo}</p>
                        <p className="text-xs mt-0.5 leading-relaxed" style={{ color: "#9090b0" }}>{n.mensaje}</p>
                        <p className="text-xs mt-1" style={{ color: "#4a4a6a" }}>{n.fecha}</p>
                      </div>
                      {!n.leida && <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: "#a855f7" }} />}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Cart */}
          <button
            onClick={() => { onNavigate("cart"); setShowNotifications(false); }}
            className="relative w-9 h-9 rounded-lg flex items-center justify-center transition-colors"
            style={{ background: "rgba(255,255,255,0.05)" }}
          >
            <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" style={{ color: "#9090b0" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full text-xs flex items-center justify-center font-bold" style={{ background: "#7c3aed", color: "#fff", fontSize: "10px" }}>
                {cartCount}
              </span>
            )}
          </button>

          {/* Profile */}
          <button
            onClick={() => { onNavigate("perfil"); setShowNotifications(false); }}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold transition-colors"
            style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
          >
            {inicial}
          </button>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center"
            style={{ background: "rgba(255,255,255,0.05)" }}
            onClick={() => setShowMenu(!showMenu)}
          >
            <svg width="18" height="18" fill="none" stroke="#9090b0" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {showMenu && (
        <div className="md:hidden border-t px-4 py-3 flex flex-col gap-1" style={{ borderColor: "#1e1e32", background: "#0a0a14" }}>
          {navItems.map((item) => (
            <button
              key={item.page}
              onClick={() => { onNavigate(item.page); setShowMenu(false); }}
              className="text-left px-3 py-2 rounded-lg text-sm font-medium"
              style={{ color: currentPage === item.page ? "#a855f7" : "#9090b0", background: currentPage === item.page ? "rgba(124,58,237,0.12)" : "transparent" }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
