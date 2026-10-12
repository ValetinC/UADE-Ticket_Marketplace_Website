import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { Ticket, Page } from "../types";

interface Props {
  tickets: Ticket[] | null;
  error: string | null;
  onNavigate: (page: Page) => void;
}

/** Todas las compras de un mismo evento se muestran juntas en una tarjeta. */
interface GrupoEvento {
  eventId: string;
  eventTitle: string;
  venue: string;
  eventDate: string;
  eventTime?: string;
  status: Ticket["status"];
  compras: Ticket[];
}

/** Cada compra de N entradas genera N entradas individuales, cada una con su QR. */
interface Entrada {
  codigo: string;
  etiqueta: string;
  valorQr: string;
}

const statusStyle: Record<string, { label: string; color: string; bg: string }> = {
  activo: { label: "Activo", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
  usado: { label: "Finalizado", color: "#9090b0", bg: "rgba(74,74,106,0.2)" },
  devuelto: { label: "Devuelto", color: "#f43f5e", bg: "rgba(244,63,94,0.15)" },
};

function agruparPorEvento(tickets: Ticket[]): GrupoEvento[] {
  const grupos = new Map<string, GrupoEvento>();
  for (const t of tickets) {
    const grupo = grupos.get(t.eventId);
    if (grupo) grupo.compras.push(t);
    else grupos.set(t.eventId, { eventId: t.eventId, eventTitle: t.eventTitle, venue: t.venue, eventDate: t.eventDate, eventTime: t.eventTime, status: t.status, compras: [t] });
  }
  // Dentro de cada evento, la compra mas antigua primero (el backend las devuelve de la mas reciente a la mas antigua)
  for (const g of grupos.values()) g.compras.sort((a, b) => Number(a.id) - Number(b.id));
  return [...grupos.values()];
}

function entradasDe(grupo: GrupoEvento): Entrada[] {
  return grupo.compras.flatMap((compra) => {
    const cantidad = compra.quantity ?? 1;
    return Array.from({ length: cantidad }, (_, i) => {
      const numero = i + 1;
      const asiento = compra.seats?.[i];
      const ubicacionAsiento = asiento?.split("-").slice(-2);
      const etiquetaAsiento = asiento
        ? ` · Fila ${ubicacionAsiento?.[0]} · Asiento ${Number(ubicacionAsiento?.[1])}`
        : "";
      const codigo = `TP-${compra.id}-${numero}`;
      const etiqueta = cantidad > 1
        ? `${compra.section}${etiquetaAsiento} · Entrada ${numero} de ${cantidad} · Compra ${compra.orderId}`
        : `${compra.section}${etiquetaAsiento} · Compra ${compra.orderId}`;
      const valorQr = `TICKETPASS|${codigo}|evento=${grupo.eventId}|sector=${compra.section}|asiento=${asiento ?? ""}|ref=${compra.paymentRef ?? ""}`;
      return { codigo, etiqueta, valorQr };
    });
  });
}

function resumenSectores(compras: Ticket[]) {
  const porSector = new Map<string, number>();
  for (const c of compras) porSector.set(c.section, (porSector.get(c.section) ?? 0) + (c.quantity ?? 1));
  return [...porSector.entries()].map(([sector, cantidad]) => `${sector} ×${cantidad}`).join(" · ");
}

function EventoCard({ grupo, onNavigate }: { grupo: GrupoEvento; onNavigate: (page: Page) => void }) {
  const [verQr, setVerQr] = useState(false);
  const entradas = entradasDe(grupo);
  const [codigoSeleccionado, setCodigoSeleccionado] = useState(entradas[0]?.codigo ?? "");
  const entrada = entradas.find((e) => e.codigo === codigoSeleccionado) ?? entradas[0];
  const st = statusStyle[grupo.status];
  const totalPagado = grupo.compras.reduce((s, c) => s + c.price, 0);

  return (
    <div className="rounded-2xl border overflow-hidden" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-lg text-white leading-tight">{grupo.eventTitle}</h3>
            <p className="text-sm mt-1" style={{ color: "#9090b0" }}>{grupo.venue}</p>
          </div>
          <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
            {st.label}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
            <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Fecha</p>
            <p className="text-xs font-semibold text-white">{grupo.eventDate}{grupo.eventTime && ` · ${grupo.eventTime}`}</p>
          </div>
          <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
            <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Sector</p>
            <p className="text-xs font-semibold text-white">{resumenSectores(grupo.compras)}</p>
          </div>
          <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
            <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Entradas</p>
            <p className="text-xs font-semibold text-white">{entradas.length}</p>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3" style={{ borderColor: "#1e1e32" }}>
          {grupo.compras.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs" style={{ color: "#9090b0" }}>
                  Compra {c.orderId} · {c.purchaseDate} · {c.section} · {c.quantity ?? 1} {(c.quantity ?? 1) === 1 ? "entrada" : "entradas"}
                </p>
                {c.seats?.length ? <p className="mt-1 text-xs" style={{ color: "#c4b5fd" }}>Asientos: {c.seats.map((seat) => {
                  const [fila, numero] = seat.split("-").slice(-2);
                  return `Fila ${fila} · Asiento ${Number(numero)}`;
                }).join(", ")}</p> : null}
                {c.paymentRef && <p className="font-mono text-xs text-white break-all">Ref. {c.paymentRef}</p>}
              </div>
              <p className={`text-white flex-shrink-0 ${grupo.compras.length === 1 ? "font-bold" : "text-sm"}`}>${c.price.toLocaleString("es-AR")}</p>
            </div>
          ))}
          {grupo.compras.length > 1 && (
            <div className="flex justify-between border-t pt-3" style={{ borderColor: "#1e1e32" }}>
              <p className="text-xs" style={{ color: "#4a4a6a" }}>Total pagado</p>
              <p className="font-bold text-white">${totalPagado.toLocaleString("es-AR")}</p>
            </div>
          )}
        </div>
      </div>

      {grupo.status === "activo" && verQr && entrada && (
        <div className="border-t px-5 py-5 flex flex-col items-center gap-3" style={{ borderColor: "#1e1e32", background: "#0d0d18" }}>
          {entradas.length > 1 && (
            <select
              value={entrada.codigo}
              onChange={(e) => setCodigoSeleccionado(e.target.value)}
              className="w-full max-w-sm px-3 py-2 rounded-xl text-sm text-white outline-none"
              style={{ background: "#13131f", border: "1px solid #1e1e32" }}
              aria-label="Elegí la entrada para ver su QR"
            >
              {entradas.map((e) => <option key={e.codigo} value={e.codigo}>{e.etiqueta}</option>)}
            </select>
          )}
          <div className="p-3 rounded-xl" style={{ background: "#fff" }}>
            <QRCodeSVG value={entrada.valorQr} size={168} />
          </div>
          <p className="text-xs text-center" style={{ color: "#9090b0" }}>{entrada.etiqueta}</p>
          <p className="font-mono text-xs" style={{ color: "#a855f7" }}>{entrada.codigo}</p>
        </div>
      )}

      {grupo.status === "activo" && (
        <div className="border-t px-5 py-3 flex items-center justify-between" style={{ borderColor: "#1e1e32", background: "rgba(124,58,237,0.05)" }}>
          <button onClick={() => setVerQr((v) => !v)} className="text-sm font-semibold" style={{ color: "#a855f7" }}>
            {verQr ? "Ocultar QR" : entradas.length > 1 ? `Ver QR (${entradas.length} entradas)` : "Ver QR"}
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

export default function MisTickets({ tickets, error, onNavigate }: Props) {
  const grupos = agruparPorEvento(tickets ?? []);
  // Proximos: el evento mas cercano primero. Historial: el mas reciente primero.
  const activos = grupos.filter((g) => g.status === "activo").sort((a, b) => a.eventDate.localeCompare(b.eventDate));
  const historial = grupos.filter((g) => g.status !== "activo").sort((a, b) => b.eventDate.localeCompare(a.eventDate));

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
                  {activos.map((g) => <EventoCard key={g.eventId} grupo={g} onNavigate={onNavigate} />)}
                </div>
              </div>
            )}
            {historial.length > 0 && (
              <div>
                <h2 className="font-semibold text-lg mb-4" style={{ color: "#9090b0" }}>Historial</h2>
                <div className="space-y-4">
                  {historial.map((g) => <EventoCard key={g.eventId} grupo={g} onNavigate={onNavigate} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
