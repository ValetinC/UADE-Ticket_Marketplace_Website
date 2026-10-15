import { useState } from "react";
import { IconoEntrada, IconoVacio } from "../components/Iconos";
import { QRCodeSVG } from "qrcode.react";
import type { Ticket, Page } from "../types";
import { describirAsiento, describirAsientos } from "../asientos";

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
  activo: { label: "Activo", color: "var(--tp-text)", bg: "color-mix(in srgb, var(--tp-text) 15%, transparent)" },
  usado: { label: "Finalizado", color: "var(--tp-text-2)", bg: "color-mix(in srgb, var(--tp-text) 20%, transparent)" },
  devuelto: { label: "Devuelto", color: "var(--tp-danger)", bg: "color-mix(in srgb, var(--tp-danger) 15%, transparent)" },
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
      const etiquetaAsiento = asiento ? ` · ${describirAsiento(asiento)}` : "";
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
    <div className="rounded-2xl border overflow-hidden" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
      <div className="p-5">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-display leading-tight" style={{ fontSize: 40, lineHeight: 0.88, color: "var(--tp-display)" }}>{grupo.eventTitle}</h3>
            <p className="text-sm mt-1" style={{ color: "var(--tp-text-2)" }}>{grupo.venue}</p>
          </div>
          <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
            {st.label}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
            <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Fecha</p>
            <p className="text-xs font-semibold text-[var(--tp-text)]">{grupo.eventDate}{grupo.eventTime && ` · ${grupo.eventTime}`}</p>
          </div>
          <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
            <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Sector</p>
            <p className="text-xs font-semibold text-[var(--tp-text)]">{resumenSectores(grupo.compras)}</p>
          </div>
          <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
            <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Entradas</p>
            <p className="text-xs font-semibold text-[var(--tp-text)]">{entradas.length}</p>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3" style={{ borderColor: "var(--tp-line)" }}>
          {grupo.compras.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs" style={{ color: "var(--tp-text-2)" }}>
                  Compra {c.orderId} · {c.purchaseDate} · {c.section} · {c.quantity ?? 1} {(c.quantity ?? 1) === 1 ? "entrada" : "entradas"}
                </p>
                {describirAsientos(c.seats) && <p className="mt-1 text-sm font-medium" style={{ color: "var(--tp-text)" }}>Asientos: {describirAsientos(c.seats)}</p>}
                {c.paymentRef && <p className="font-mono text-xs text-[var(--tp-text)] break-all">Ref. {c.paymentRef}</p>}
              </div>
              <p className={`text-[var(--tp-text)] flex-shrink-0 ${grupo.compras.length === 1 ? "font-bold" : "text-sm"}`}>${c.price.toLocaleString("es-AR")}</p>
            </div>
          ))}
          {grupo.compras.length > 1 && (
            <div className="flex justify-between border-t pt-3" style={{ borderColor: "var(--tp-line)" }}>
              <p className="text-xs" style={{ color: "var(--tp-text-3)" }}>Total pagado</p>
              <p className="font-bold text-[var(--tp-text)]">${totalPagado.toLocaleString("es-AR")}</p>
            </div>
          )}
        </div>
      </div>

      {grupo.status === "activo" && verQr && entrada && (
        <div className="border-t px-5 py-5 flex flex-col items-center gap-3" style={{ borderColor: "var(--tp-line)", background: "var(--tp-bg)" }}>
          {entradas.length > 1 && (
            <select
              value={entrada.codigo}
              onChange={(e) => setCodigoSeleccionado(e.target.value)}
              className="w-full max-w-sm px-3 py-2 rounded-xl text-sm text-[var(--tp-text)] outline-none"
              style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}
              aria-label="Elegí la entrada para ver su QR"
            >
              {entradas.map((e) => <option key={e.codigo} value={e.codigo}>{e.etiqueta}</option>)}
            </select>
          )}
          <div className="p-3 rounded-xl" style={{ background: "#fff" }}>
            <QRCodeSVG value={entrada.valorQr} size={168} />
          </div>
          <p className="text-xs text-center" style={{ color: "var(--tp-text-2)" }}>{entrada.etiqueta}</p>
          <p className="font-mono text-xs" style={{ color: "var(--tp-accent)" }}>{entrada.codigo}</p>
        </div>
      )}

      {grupo.status === "activo" && (
        <div className="border-t px-5 py-3 flex items-center justify-between" style={{ borderColor: "var(--tp-line)", background: "transparent" }}>
          <button onClick={() => setVerQr((v) => !v)} className="text-sm font-semibold" style={{ color: "var(--tp-accent)" }}>
            {verQr ? "Ocultar QR" : entradas.length > 1 ? `Ver QR (${entradas.length} entradas)` : "Ver QR"}
          </button>
          <div className="flex gap-3">
            <button
              onClick={() => onNavigate("devoluciones")}
              className="text-sm transition-colors hover:text-[var(--tp-danger)]"
              style={{ color: "var(--tp-text-3)" }}
            >
              Solicitar devolución
            </button>
            <button className="text-sm" style={{ color: "var(--tp-text-3)" }}>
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
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)" }}>
      <div className="max-w-4xl mx-auto px-4">
        <p className="text-sm font-semibold mb-2" style={{ color: "var(--tp-accent)" }}>Mi cuenta</p>
        <h1 className="font-display mb-10" style={{ fontSize: "clamp(72px, 10vw, 160px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Mis Tickets</h1>

        {error && (
          <div className="mb-6 p-4 rounded-xl text-sm" style={{ background: "color-mix(in srgb, var(--tp-danger) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--tp-danger) 40%, transparent)", color: "var(--tp-danger)" }}>
            {error}
          </div>
        )}
        {tickets === null ? (
          <p className="text-center py-24" style={{ color: "var(--tp-text-2)" }}>Cargando tus tickets...</p>
        ) : tickets.length === 0 ? (
          <div className="text-center py-24">
            <IconoVacio><IconoEntrada tamano={34} /></IconoVacio>
            <h2 className="font-display mb-3" style={{ fontSize: 44, lineHeight: 0.88, color: "var(--tp-display)" }}>No tenés tickets todavía</h2>
            <p className="mb-8" style={{ color: "var(--tp-text-2)" }}>Explorá los eventos disponibles y comprá tus entradas.</p>
            <button onClick={() => onNavigate("events")} className="px-8 py-4 rounded-xl font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
              Ver eventos
            </button>
          </div>
        ) : (
          <>
            {activos.length > 0 && (
              <div className="mb-10">
                <h2 className="font-semibold text-lg text-[var(--tp-text)] mb-4">Próximos eventos</h2>
                <div className="space-y-4">
                  {activos.map((g) => <EventoCard key={g.eventId} grupo={g} onNavigate={onNavigate} />)}
                </div>
              </div>
            )}
            {historial.length > 0 && (
              <div>
                <h2 className="font-semibold text-lg mb-4" style={{ color: "var(--tp-text-2)" }}>Historial</h2>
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
