import { useState } from "react";
import { IconoDevolucion, IconoVacio } from "../components/Iconos";
import type { Page, Ticket } from "../types";

interface Props {
  tickets: Ticket[] | null;
  error: string | null;
  onPedirReintegro: (ventaId: string) => Promise<void>;
  onNavigate: (page: Page) => void;
}

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;
const fecha = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" }) : "");

/**
 * Devoluciones reales: las entradas no se devuelven, salvo que el evento se suspenda o se reprograme (lo pide el
 * comprador) o se cancele (reintegro automatico). Los pedidos se procesan desde la cola de reintegros.
 */
export default function Devoluciones({ tickets, error, onPedirReintegro, onNavigate }: Props) {
  const [pidiendo, setPidiendo] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const lista = tickets ?? [];
  const disponibles = lista.filter((t) => t.estadoVenta === "CONFIRMADA" && (t.situacionEvento === "SUSPENDIDO" || t.situacionEvento === "REPROGRAMADO"));
  const reintegros = lista.filter((t) => t.estadoVenta !== "CONFIRMADA").sort((a, b) => Number(b.id) - Number(a.id));

  async function pedir(t: Ticket) {
    if (!window.confirm(`¿Pedir el reintegro de ${pesos(t.price)} de la compra ${t.orderId}? Las entradas de esa compra dejan de valer.`)) return;
    setPidiendo(t.id);
    setAviso("");
    try {
      await onPedirReintegro(t.id);
      setAviso(`Listo: pediste el reintegro de la compra ${t.orderId}. Te avisamos por mail cuando esté hecho.`);
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "No se pudo pedir el reintegro.");
    } finally {
      setPidiendo(null);
    }
  }

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="max-w-4xl mx-auto px-4">
        <p className="text-sm font-semibold mb-2" style={{ color: "var(--tp-accent)" }}>Mi cuenta</p>
        <h1 className="font-display m-0 mb-6" style={{ fontSize: "clamp(56px, 9vw, 140px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Devoluciones</h1>
        <div className="mb-10 p-5 rounded-2xl max-w-[70ch]" style={{ background: "var(--tp-surface)" }}>
          <p className="m-0 text-base leading-relaxed">
            Las entradas no tienen devolución, salvo que el evento <strong>se suspenda o se reprograme</strong> (podés pedir el reintegro acá o en Mis Tickets)
            o <strong>se cancele</strong> (el reintegro es automático). La plata vuelve por el mismo medio de pago y te avisamos por mail.
          </p>
        </div>

        {error && <p role="alert" style={{ color: "var(--tp-danger)" }}>{error}</p>}
        {aviso && <p aria-live="polite" className="m-0 mb-6 text-sm font-medium">{aviso}</p>}

        <h2 className="font-display m-0 mb-4" style={{ fontSize: 36, lineHeight: 0.9, color: "var(--tp-display)" }}>Podés pedir el reintegro</h2>
        {tickets === null ? <p>Cargando…</p> : disponibles.length === 0 ? (
          <p className="mb-10" style={{ color: "var(--tp-text-2)" }}>Ninguna de tus compras es de un evento suspendido o reprogramado.</p>
        ) : (
          <ul className="list-none m-0 mb-10 p-0 flex flex-col gap-3">
            {disponibles.map((t) => (
              <li key={t.id} className="p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4" style={{ background: "var(--tp-surface)" }}>
                <div>
                  <p className="m-0 font-bold">{t.eventTitle}</p>
                  <p className="m-0 text-sm" style={{ color: "var(--tp-text-2)" }}>
                    {t.situacionEvento === "SUSPENDIDO" ? "Suspendido · fecha a confirmar" : `Reprogramado para el ${t.eventDate}`} · Compra {t.orderId} · {t.quantity ?? 1} {(t.quantity ?? 1) === 1 ? "entrada" : "entradas"}
                  </p>
                </div>
                <button type="button" disabled={pidiendo === t.id} onClick={() => pedir(t)} className="rounded-[10px] px-5 py-3 font-bold border-0 cursor-pointer disabled:cursor-wait" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                  {pidiendo === t.id ? "Pidiendo…" : `Pedir reintegro de ${pesos(t.price)}`}
                </button>
              </li>
            ))}
          </ul>
        )}

        <h2 className="font-display m-0 mb-4" style={{ fontSize: 36, lineHeight: 0.9, color: "var(--tp-display)" }}>Mis reintegros</h2>
        {tickets !== null && reintegros.length === 0 ? (
          <div className="text-center py-12" style={{ color: "var(--tp-text-2)" }}>
            <IconoVacio><IconoDevolucion tamano={34} /></IconoVacio>
            <p className="text-lg" style={{ color: "var(--tp-text)" }}>No tenés reintegros</p>
            <button type="button" onClick={() => onNavigate("mis-tickets")} className="mt-2 text-sm font-semibold bg-transparent border-0 cursor-pointer underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>Ver Mis Tickets</button>
          </div>
        ) : (
          <ul className="list-none m-0 p-0 flex flex-col gap-3">
            {reintegros.map((t) => {
              const hecho = t.estadoVenta === "REINTEGRADA";
              return (
                <li key={t.id} className="p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4" style={{ background: "var(--tp-surface)" }}>
                  <div className="min-w-0">
                    <p className="m-0 font-bold">{t.eventTitle}</p>
                    <p className="m-0 text-sm" style={{ color: "var(--tp-text-2)" }}>
                      Compra {t.orderId} · {t.situacionEvento === "CANCELADO" ? "Evento cancelado (automático)" : "Pedido por vos"}
                    </p>
                    {hecho && t.referenciaReintegro && <p className="m-0 mt-1 font-mono text-xs break-all">Ref. {t.referenciaReintegro} · {fecha(t.fechaReintegro)}</p>}
                  </div>
                  <div className="text-right">
                    <p className="m-0 font-bold">{pesos(t.price)}</p>
                    <span className="inline-block mt-1 rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ background: "var(--tp-bg)", color: hecho ? "var(--tp-text)" : "var(--tp-accent)" }}>
                      {hecho ? "Reintegrado" : "En proceso"}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
