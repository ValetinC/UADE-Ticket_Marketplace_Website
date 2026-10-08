import type { Ticket, Page } from "../types";

interface Props {
  tickets: Ticket[] | null;
  error: string | null;
  onNavigate: (page: Page) => void;
}

const statusStyle: Record<string, { label: string; color: string; bg: string }> = {
  activo: { label: "Activo", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
  usado: { label: "Finalizado", color: "#9090b0", bg: "rgba(74,74,106,0.2)" },
  devuelto: { label: "Devuelto", color: "#f43f5e", bg: "rgba(244,63,94,0.15)" },
};

export default function MisTickets({ tickets, error, onNavigate }: Props) {
  const activos = (tickets ?? []).filter((t) => t.status === "activo");
  const historial = (tickets ?? []).filter((t) => t.status !== "activo");

  function TicketCard({ ticket }: { ticket: Ticket }) {
    const st = statusStyle[ticket.status];
    return (
      <div className="rounded-2xl border overflow-hidden" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
        <div className="p-5">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-display font-bold text-lg text-white leading-tight">{ticket.eventTitle}</h3>
              <p className="text-sm mt-1" style={{ color: "#9090b0" }}>{ticket.venue}</p>
            </div>
            <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
              {st.label}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
              <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Fecha</p>
              <p className="text-xs font-semibold text-white">{ticket.eventDate}{ticket.eventTime && ` · ${ticket.eventTime}`}</p>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
              <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Sector</p>
              <p className="text-xs font-semibold text-white truncate">{ticket.section}</p>
            </div>
            <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
              <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Entradas</p>
              <p className="text-xs font-semibold text-white">{ticket.quantity ?? 1}</p>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "#1e1e32" }}>
            <div>
              <p className="text-xs" style={{ color: "#4a4a6a" }}>Compra {ticket.orderId} · {ticket.purchaseDate}</p>
              {ticket.paymentRef && <p className="font-mono text-xs text-white break-all">Ref. {ticket.paymentRef}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs" style={{ color: "#4a4a6a" }}>Precio pagado</p>
              <p className="font-bold text-white">${ticket.price.toLocaleString("es-AR")}</p>
            </div>
          </div>
        </div>

        {ticket.status === "activo" && (
          <div className="border-t px-5 py-3 flex items-center justify-between" style={{ borderColor: "#1e1e32", background: "rgba(124,58,237,0.05)" }}>
            <button className="text-sm font-semibold" style={{ color: "#a855f7" }}>
              Ver QR
            </button>
            <div className="flex gap-3">
              <button
                onClick={() => onNavigate("devoluciones")}
                className="text-sm transition-colors hover:text-rose-400"
                style={{ color: "#4a4a6a" }}
              >
                Solicitar devolución
              </button>
              <button className="text-sm" style={{ color: "#4a4a6a" }}>
                Transferir
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#080810" }}>
      <div className="max-w-4xl mx-auto px-4">
        <p className="text-sm font-semibold mb-2" style={{ color: "#a855f7" }}>Mi cuenta</p>
        <h1 className="font-display font-black text-4xl md:text-5xl text-white mb-10">Mis Tickets</h1>

        {error && (
          <div className="mb-6 p-4 rounded-xl text-sm" style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", color: "#fca5a5" }}>
            {error}
          </div>
        )}
        {tickets === null ? (
          <p className="text-center py-24" style={{ color: "#9090b0" }}>Cargando tus tickets...</p>
        ) : tickets.length === 0 ? (
          <div className="text-center py-24">
            <p className="text-6xl mb-6">🎟</p>
            <h2 className="font-display font-bold text-2xl text-white mb-3">No tenés tickets todavía</h2>
            <p className="mb-8" style={{ color: "#9090b0" }}>Explorá los eventos disponibles y comprá tus entradas.</p>
            <button onClick={() => onNavigate("events")} className="px-8 py-4 rounded-xl font-bold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
              Ver eventos
            </button>
          </div>
        ) : (
          <>
            {activos.length > 0 && (
              <div className="mb-10">
                <h2 className="font-semibold text-lg text-white mb-4">Próximos eventos</h2>
                <div className="space-y-4">
                  {activos.map((t) => <TicketCard key={t.id} ticket={t} />)}
                </div>
              </div>
            )}
            {historial.length > 0 && (
              <div>
                <h2 className="font-semibold text-lg mb-4" style={{ color: "#9090b0" }}>Historial</h2>
                <div className="space-y-4">
                  {historial.map((t) => <TicketCard key={t.id} ticket={t} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
