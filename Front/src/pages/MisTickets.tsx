import { useState } from "react";
import { IconoEntrada, IconoVacio } from "../components/Iconos";
import { QRCodeSVG } from "qrcode.react";
import type { Ticket, Page } from "../types";
import { describirAsiento, describirAsientos } from "../asientos";
import AvisoSituacion from "../components/AvisoSituacion";

interface Props {
  tickets: Ticket[] | null;
  error: string | null;
  onNavigate: (page: Page) => void;
  onPedirReintegro: (ventaId: string) => Promise<void>;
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

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;
/** Una compra se puede devolver si el evento se suspendio o se reprogramo y la compra sigue confirmada. */
const puedeReintegrar = (c: Ticket) => c.estadoVenta === "CONFIRMADA" && (c.situacionEvento === "SUSPENDIDO" || c.situacionEvento === "REPROGRAMADO");

function agruparPorEvento(tickets: Ticket[]): GrupoEvento[] {
  const grupos = new Map<string, GrupoEvento>();
  for (const t of tickets) {
    const grupo = grupos.get(t.eventId);
    if (grupo) {
      grupo.compras.push(t);
      // El grupo esta activo si al menos una compra lo esta
      if (t.status === "activo" || (t.status === "usado" && grupo.status === "devuelto")) grupo.status = t.status;
    }
    else grupos.set(t.eventId, { eventId: t.eventId, eventTitle: t.eventTitle, venue: t.venue, eventDate: t.eventDate, eventTime: t.eventTime, status: t.status, compras: [t] });
  }
  // Dentro de cada evento, la compra mas antigua primero (el backend las devuelve de la mas reciente a la mas antigua)
  for (const g of grupos.values()) g.compras.sort((a, b) => Number(a.id) - Number(b.id));
  return [...grupos.values()];
}

function entradasDe(grupo: GrupoEvento): Entrada[] {
  // Solo las compras confirmadas tienen entradas validas (las reintegradas o en proceso quedan anuladas)
  return grupo.compras.filter((compra) => compra.estadoVenta === "CONFIRMADA").flatMap((compra) => {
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

function EventoCard({ grupo, onPedirReintegro }: { grupo: GrupoEvento; onPedirReintegro: (ventaId: string) => Promise<void> }) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const situ = grupo.compras[0];

  async function pedir(c: Ticket) {
    if (!window.confirm(`¿Pedir el reintegro de ${pesos(c.price)} de la compra ${c.orderId}? Las entradas de esa compra dejan de valer.`)) return;
    setPidiendo(c.id);
    setAviso("");
    try {
      await onPedirReintegro(c.id);
      setAviso("Pediste el reintegro: te avisamos por mail cuando esté hecho.");
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "No se pudo pedir el reintegro.");
    } finally {
      setPidiendo(null);
    }
  }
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

        {situ.situacionEvento !== "NORMAL" && (
          <div className="mb-4">
            <AvisoSituacion
              situacion={situ.situacionEvento}
              motivo={situ.motivoSituacion}
              fecha={grupo.eventDate}
              hora={grupo.eventTime}
              fechaOriginal={situ.fechaOriginalEvento}
              horaOriginal={situ.horaOriginalEvento}
              detalle={situ.situacionEvento === "CANCELADO"
                ? "Te devolvemos el dinero automáticamente por el mismo medio de pago."
                : grupo.compras.some(puedeReintegrar) ? "Tus entradas siguen siendo válidas. Si no podés ir, pedí el reintegro." : undefined}
            />
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
            <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Fecha</p>
            <p className="text-xs font-semibold text-[var(--tp-text)]">{situ.situacionEvento === "SUSPENDIDO" ? "A confirmar" : <>{grupo.eventDate}{grupo.eventTime && ` · ${grupo.eventTime}`}</>}</p>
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
                {c.estadoVenta === "REINTEGRO_PENDIENTE" && <p className="m-0 mt-1 text-xs font-semibold" style={{ color: "var(--tp-accent)" }}>Reintegro en proceso · estas entradas ya no son válidas</p>}
                {c.estadoVenta === "REINTEGRADA" && <p className="m-0 mt-1 text-xs font-semibold" style={{ color: "var(--tp-text)" }}>Reintegrado{c.referenciaReintegro ? ` · Ref. ${c.referenciaReintegro}` : ""}</p>}
                {puedeReintegrar(c) && (
                  <button type="button" disabled={pidiendo === c.id} onClick={() => pedir(c)} className="mt-2 rounded-full px-3 py-1 text-xs font-semibold cursor-pointer bg-transparent disabled:cursor-wait" style={{ border: "1.5px solid var(--tp-accent)", color: "var(--tp-accent)" }}>
                    {pidiendo === c.id ? "Pidiendo…" : `Pedir reintegro de ${pesos(c.price)}`}
                  </button>
                )}
              </div>
              <p className={`text-[var(--tp-text)] flex-shrink-0 ${grupo.compras.length === 1 ? "font-bold" : "text-sm"}`}>${c.price.toLocaleString("es-AR")}</p>
            </div>
          ))}
          {aviso && <p aria-live="polite" className="m-0 text-xs font-medium">{aviso}</p>}
          {grupo.compras.length > 1 && (
            <div className="flex justify-between border-t pt-3" style={{ borderColor: "var(--tp-line)" }}>
              <p className="text-xs" style={{ color: "var(--tp-text-3)" }}>Total pagado</p>
              <p className="font-bold text-[var(--tp-text)]">${totalPagado.toLocaleString("es-AR")}</p>
            </div>
          )}
        </div>
      </div>

      {grupo.status === "activo" && entradas.length > 0 && verQr && entrada && (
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

      {grupo.status === "activo" && entradas.length > 0 && (
        <div className="border-t px-5 py-3" style={{ borderColor: "var(--tp-line)" }}>
          <button onClick={() => setVerQr((v) => !v)} className="text-sm font-semibold bg-transparent border-0 cursor-pointer p-0" style={{ color: "var(--tp-accent)" }}>
            {verQr ? "Ocultar QR" : entradas.length > 1 ? `Ver QR (${entradas.length} entradas)` : "Ver QR"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function MisTickets({ tickets, error, onNavigate, onPedirReintegro }: Props) {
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
                  {activos.map((g) => <EventoCard key={g.eventId} grupo={g} onPedirReintegro={onPedirReintegro} />)}
                </div>
              </div>
            )}
            {historial.length > 0 && (
              <div>
                <h2 className="font-semibold text-lg mb-4" style={{ color: "var(--tp-text-2)" }}>Historial</h2>
                <div className="space-y-4">
                  {historial.map((g) => <EventoCard key={g.eventId} grupo={g} onPedirReintegro={onPedirReintegro} />)}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
