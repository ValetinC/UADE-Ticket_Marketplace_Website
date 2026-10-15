import { useState } from "react";
import { ApiError, type Usuario } from "../api";
import type { Ticket, Notification, Page } from "../types";
import SuscripcionesCorreo from "../components/SuscripcionesCorreo";

interface Props {
  tickets: Ticket[];
  notifications: Notification[];
  onNavigate: (page: Page) => void;
  onLogout: () => void;
  usuario: Usuario | null;
  onCambiarNombre: (nombre: string) => Promise<void>;
}

function mesYAnio(fecha: string | null | undefined) {
  if (!fecha) return "—";
  const texto = new Date(`${fecha}T00:00:00`).toLocaleDateString("es-AR", { month: "long", year: "numeric" });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function Perfil({ tickets, notifications, onNavigate, onLogout, usuario, onCambiarNombre }: Props) {
  const nombre = usuario?.nombre ?? "";
  const [editando, setEditando] = useState(false);
  const [nombreNuevo, setNombreNuevo] = useState(nombre);
  const [guardando, setGuardando] = useState(false);
  const [errorNombre, setErrorNombre] = useState<string | null>(null);

  async function guardarNombre() {
    const limpio = nombreNuevo.trim();
    if (!limpio) { setErrorNombre("El nombre no puede quedar vacío."); return; }
    if (limpio.length > 60) { setErrorNombre("El nombre puede tener hasta 60 caracteres."); return; }
    setGuardando(true);
    setErrorNombre(null);
    try {
      await onCambiarNombre(limpio);
      setEditando(false);
    } catch (e) {
      setErrorNombre(e instanceof ApiError && e.status < 500 ? e.message : "No pudimos guardar el nombre. Intentá de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  const active = tickets.filter((t) => t.status === "activo").length;
  const spent = tickets.reduce((s, t) => s + t.price, 0);
  const unread = notifications.filter((n) => !n.leida).length;

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)" }}>
      <div className="max-w-4xl mx-auto px-4">
        {/* Profile header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-10">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
            {(nombre || "U").charAt(0).toUpperCase()}
          </div>
          <div className="flex-1">
            <h1 className="font-display" style={{ fontSize: "clamp(56px, 7vw, 110px)", lineHeight: 0.88, color: "var(--tp-display)" }}>{nombre}</h1>
            <p style={{ color: "var(--tp-text-2)" }}>{usuario?.email}</p>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "var(--tp-surface)", color: "var(--tp-text)", border: "1px solid color-mix(in srgb, var(--tp-accent) 30%, transparent)" }}>
              Comprador verificado
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors hover:bg-[var(--tp-surface)]"
            style={{ borderColor: "var(--tp-danger)", color: "var(--tp-danger)" }}
          >
            Cerrar sesión
          </button>
        </div>

        {/* Account details */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg text-[var(--tp-text)]">Datos de cuenta</h2>
            <span className="text-xs" style={{ color: "var(--tp-text-3)" }}>Cuenta activa</span>
          </div>
          <div className="rounded-2xl border divide-y" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
            <div className="px-5 py-4" style={{ borderColor: "var(--tp-line)" }}>
              {editando ? (
                <div className="flex flex-col gap-2">
                  <label htmlFor="nombre" className="text-sm" style={{ color: "var(--tp-text-2)" }}>Nombre</label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="nombre"
                      value={nombreNuevo}
                      maxLength={60}
                      autoFocus
                      onChange={(e) => setNombreNuevo(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") guardarNombre(); if (e.key === "Escape") setEditando(false); }}
                      className="flex-1 px-4 py-2.5 rounded-xl text-sm outline-none text-[var(--tp-text)]"
                      style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)" }}
                    />
                    <button onClick={guardarNombre} disabled={guardando} className="px-4 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-60" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                      {guardando ? "Guardando..." : "Guardar"}
                    </button>
                    <button onClick={() => { setEditando(false); setErrorNombre(null); }} className="px-4 py-2.5 rounded-xl text-sm" style={{ color: "var(--tp-text-2)" }}>
                      Cancelar
                    </button>
                  </div>
                  {errorNombre && <p className="text-xs" style={{ color: "var(--tp-danger)" }}>{errorNombre}</p>}
                  <p className="text-xs" style={{ color: "var(--tp-text-3)" }}>Es el nombre que se muestra en tus reseñas.</p>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <span className="text-sm" style={{ color: "var(--tp-text-2)" }}>Nombre</span>
                  <span className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[var(--tp-text)]">{nombre}</span>
                    <button onClick={() => { setNombreNuevo(nombre); setEditando(true); }} className="text-xs font-semibold" style={{ color: "var(--tp-accent)" }}>
                      Editar
                    </button>
                  </span>
                </div>
              )}
            </div>
            {[
              { label: "Correo electrónico", value: usuario?.email ?? "" },
              { label: "Miembro desde", value: mesYAnio(usuario?.fechaRegistro) },
            ].map((item) => (
              <div key={item.label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-5 py-4" style={{ borderColor: "var(--tp-line)" }}>
                <span className="text-sm" style={{ color: "var(--tp-text-2)" }}>{item.label}</span>
                <span className="text-sm font-medium text-[var(--tp-text)]">{item.value}</span>
              </div>
            ))}
          </div>
        </section>

        {usuario && <SuscripcionesCorreo email={usuario.email} />}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "Tickets activos", value: active, color: "var(--tp-text)" },
            { label: "Total gastado", value: `$${spent.toLocaleString("es-AR")}`, color: "var(--tp-accent)" },
            { label: "Eventos asistidos", value: tickets.filter((t) => t.status === "usado").length, color: "var(--tp-accent)" },
            { label: "Notificaciones", value: unread, color: "var(--tp-danger)" },
          ].map((s) => (
            <div key={s.label} className="p-5 rounded-2xl border" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
              <p className="text-xs mb-2" style={{ color: "var(--tp-text-3)" }}>{s.label}</p>
              <p className="font-display font-bold text-2xl" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <h2 className="font-semibold text-lg text-[var(--tp-text)] col-span-full">Accesos rápidos</h2>
          {[
            { label: "Mis Tickets", desc: "Ver y gestionar tus entradas", icon: "🎟", page: "mis-tickets" as Page },
            { label: "Reseñas", desc: "Publicar y gestionar reseñas", icon: "⭐", page: "resenas" as Page },
            { label: "Devoluciones", desc: "Solicitar y consultar devoluciones", icon: "↩️", page: "devoluciones" as Page },
            { label: "Explorar eventos", desc: "Descubrí nuevos eventos", icon: "🎭", page: "events" as Page },
          ].map((item) => (
            <button
              key={item.page}
              onClick={() => onNavigate(item.page)}
              className="p-5 rounded-2xl border text-left transition-all duration-200 hover:-translate-y-0.5"
              style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}
            >
              <span className="text-2xl block mb-3">{item.icon}</span>
              <p className="font-semibold text-[var(--tp-text)]">{item.label}</p>
              <p className="text-sm mt-1" style={{ color: "var(--tp-text-2)" }}>{item.desc}</p>
            </button>
          ))}
        </div>

        {/* Recent notifications */}
        <div>
          <h2 className="font-semibold text-lg text-[var(--tp-text)] mb-4">Notificaciones recientes</h2>
          {notifications.length === 0 ? (
            <div className="p-6 rounded-2xl border text-center" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
              <p className="text-sm text-[var(--tp-text)]">No tienes notificaciones nuevas</p>
              <p className="text-xs mt-1" style={{ color: "var(--tp-text-2)" }}>Te avisaremos cuando haya novedades sobre tus entradas.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="p-4 rounded-xl border flex items-start gap-3" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)", opacity: n.leida ? 0.6 : 1 }}>
                <span className="text-xl">{n.tipo === "compra" ? "🎟" : n.tipo === "pago" ? "💳" : n.tipo === "envio" ? "📦" : n.tipo === "devolucion" ? "↩️" : "⚡"}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-[var(--tp-text)]">{n.titulo}</p>
                  <p className="text-xs mt-1" style={{ color: "var(--tp-text-2)" }}>{n.mensaje}</p>
                  <p className="text-xs mt-1" style={{ color: "var(--tp-text-3)" }}>{n.fecha}</p>
                </div>
                {!n.leida && <div className="w-2 h-2 rounded-full mt-1" style={{ background: "var(--tp-accent)" }} />}
              </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
