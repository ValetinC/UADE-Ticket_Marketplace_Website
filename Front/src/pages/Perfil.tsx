import type { Ticket, Notification, Page } from "../types";

interface Props {
  tickets: Ticket[];
  notifications: Notification[];
  onNavigate: (page: Page) => void;
  onLogout: () => void;
}

export default function Perfil({ tickets, notifications, onNavigate, onLogout }: Props) {
  const active = tickets.filter((t) => t.status === "activo").length;
  const spent = tickets.reduce((s, t) => s + t.price, 0);
  const unread = notifications.filter((n) => !n.leida).length;

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#080810" }}>
      <div className="max-w-4xl mx-auto px-4">
        {/* Profile header */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 mb-10">
          <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl font-bold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
            U
          </div>
          <div className="flex-1">
            <h1 className="font-display font-black text-3xl text-white">Usuario Actual</h1>
            <p style={{ color: "#9090b0" }}>usuario@ticketpass.com</p>
            <span className="inline-block mt-2 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.3)" }}>
              Comprador verificado
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors hover:bg-white/5"
            style={{ borderColor: "#3a2030", color: "#fb7185" }}
          >
            Cerrar sesión
          </button>
        </div>

        {/* Account details */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg text-white">Datos de cuenta</h2>
            <span className="text-xs" style={{ color: "#4a4a6a" }}>Cuenta activa</span>
          </div>
          <div className="rounded-2xl border divide-y" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
            {[
              { label: "Nombre", value: "Usuario Actual" },
              { label: "Correo electrónico", value: "usuario@ticketpass.com" },
              { label: "Miembro desde", value: "Enero de 2024" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 px-5 py-4" style={{ borderColor: "#1e1e32" }}>
                <span className="text-sm" style={{ color: "#9090b0" }}>{item.label}</span>
                <span className="text-sm font-medium text-white">{item.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[
            { label: "Tickets activos", value: active, color: "#10b981" },
            { label: "Total gastado", value: `$${spent.toLocaleString("es-AR")}`, color: "#a855f7" },
            { label: "Eventos asistidos", value: tickets.filter((t) => t.status === "usado").length, color: "#f59e0b" },
            { label: "Notificaciones", value: unread, color: "#f43f5e" },
          ].map((s) => (
            <div key={s.label} className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
              <p className="text-xs mb-2" style={{ color: "#4a4a6a" }}>{s.label}</p>
              <p className="font-display font-bold text-2xl" style={{ color: s.color }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10">
          <h2 className="font-semibold text-lg text-white col-span-full">Accesos rápidos</h2>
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
              style={{ background: "#13131f", borderColor: "#1e1e32" }}
            >
              <span className="text-2xl block mb-3">{item.icon}</span>
              <p className="font-semibold text-white">{item.label}</p>
              <p className="text-sm mt-1" style={{ color: "#9090b0" }}>{item.desc}</p>
            </button>
          ))}
        </div>

        {/* Recent notifications */}
        <div>
          <h2 className="font-semibold text-lg text-white mb-4">Notificaciones recientes</h2>
          {notifications.length === 0 ? (
            <div className="p-6 rounded-2xl border text-center" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
              <p className="text-sm text-white">No tienes notificaciones nuevas</p>
              <p className="text-xs mt-1" style={{ color: "#9090b0" }}>Te avisaremos cuando haya novedades sobre tus entradas.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.slice(0, 4).map((n) => (
              <div key={n.id} className="p-4 rounded-xl border flex items-start gap-3" style={{ background: "#13131f", borderColor: "#1e1e32", opacity: n.leida ? 0.6 : 1 }}>
                <span className="text-xl">{n.tipo === "compra" ? "🎟" : n.tipo === "pago" ? "💳" : n.tipo === "envio" ? "📦" : n.tipo === "devolucion" ? "↩️" : "⚡"}</span>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">{n.titulo}</p>
                  <p className="text-xs mt-1" style={{ color: "#9090b0" }}>{n.mensaje}</p>
                  <p className="text-xs mt-1" style={{ color: "#4a4a6a" }}>{n.fecha}</p>
                </div>
                {!n.leida && <div className="w-2 h-2 rounded-full mt-1" style={{ background: "#a855f7" }} />}
              </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
