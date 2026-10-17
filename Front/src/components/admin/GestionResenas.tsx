import { useEffect, useState } from "react";
import { ApiError, mensajeDeError, borrarRespuestaResena, listarResenasAdmin, moderarResena, responderResena, type FiltroResenasAdmin } from "../../api";
import type { Review } from "../../types";
import { textoMotivo } from "../AccionesResena";
import Estrellas from "../resenas/Estrellas";

const FILTROS: { id: FiltroResenasAdmin; texto: string }[] = [
  { id: "sin-respuesta", texto: "Sin responder" },
  { id: "reportadas", texto: "Reportadas" },
  { id: "ocultas", texto: "Ocultas" },
  { id: "todas", texto: "Todas" },
];

/** Responder reseñas en nombre de TicketPass y moderar las reportadas (ocultar, mostrar, descartar el reporte). */
export default function GestionResenas() {
  const [filtro, setFiltro] = useState<FiltroResenasAdmin>("sin-respuesta");
  const [resenas, setResenas] = useState<Review[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setResenas(null);
    setError("");
    listarResenasAdmin(filtro).then(setResenas).catch((e) => { setResenas([]); setError(mensajeDeError(e, "No se pudieron cargar las reseñas.")); });
  }, [filtro]);

  // Tras un cambio, la reseña puede dejar de pertenecer al filtro (por ejemplo, ya respondida): se quita de la lista
  function actualizar(r: Review) {
    const sigue = filtro === "todas" || (filtro === "sin-respuesta" && !r.respuesta && !r.oculta) || (filtro === "reportadas" && r.reportada) || (filtro === "ocultas" && r.oculta);
    setResenas((prev) => (prev ?? []).flatMap((x) => (x.id !== r.id ? [x] : sigue ? [r] : [])));
  }

  return (
    <section aria-labelledby="titulo-resenas-admin">
      <h2 id="titulo-resenas-admin" className="sr-only">Reseñas</h2>
      <p className="m-0 mb-6 text-base max-w-[60ch]">Las respuestas se publican debajo de cada reseña como "Respuesta de TicketPass". Las ocultas dejan de verse en el sitio.</p>
      <div className="flex flex-wrap gap-2 mb-6" role="group" aria-label="Filtrar reseñas">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="rounded-full px-4 py-2 text-sm font-medium cursor-pointer"
            style={{ background: filtro === f.id ? "var(--tp-text)" : "transparent", color: filtro === f.id ? "var(--tp-bg)" : "var(--tp-text)", border: `1.5px solid ${filtro === f.id ? "var(--tp-text)" : "var(--tp-line)"}` }}>
            {f.texto}
          </button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>{error}</p>
      ) : resenas === null ? <p>Cargando…</p> : resenas.length === 0 ? (
        <p style={{ color: "var(--tp-text-2)" }}>{filtro === "sin-respuesta" ? "Todas las reseñas tienen respuesta." : "No hay reseñas en este filtro."}</p>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col gap-3">
          {resenas.map((r) => <ResenaAdmin key={r.id} resena={r} onActualizada={actualizar} />)}
        </ul>
      )}
    </section>
  );
}

function ResenaAdmin({ resena: r, onActualizada }: { resena: Review; onActualizada: (r: Review) => void }) {
  const [respondiendo, setRespondiendo] = useState(!r.respuesta);
  const [texto, setTexto] = useState(r.respuesta ?? "");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function hacer(accion: () => Promise<Review>) {
    setError("");
    setOcupado(true);
    try {
      const actualizada = await accion();
      setTexto(actualizada.respuesta ?? "");
      setRespondiendo(!actualizada.respuesta);
      onActualizada(actualizada);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo conectar con el servidor.");
    } finally {
      setOcupado(false);
    }
  }

  const enlace = "text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0 disabled:opacity-50";
  return (
    <li className="rounded-[16px] p-5" style={{ background: "var(--tp-surface)", border: r.reportada ? "2px solid var(--tp-danger)" : "2px solid transparent", opacity: r.oculta ? 0.7 : 1 }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-sm"><strong>{r.autor}</strong> <span style={{ color: "var(--tp-text-2)" }}>sobre</span> <strong>{r.evento}</strong></p>
        <div className="flex items-center gap-2"><Estrellas valor={r.rating} tamano={16} /><span className="text-xs" style={{ color: "var(--tp-text-2)" }}>{r.fecha}</span></div>
      </div>
      <p className="m-0 mt-2 text-sm leading-relaxed">{r.comentario}</p>
      <div className="flex flex-wrap gap-2 mt-2">
        <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>Le sirvió a {r.utiles} · No le sirvió a {r.noUtiles}</span>
        {r.reportada && <span className="text-xs font-semibold" style={{ color: "var(--tp-danger)" }}>Reportada: {textoMotivo(r.motivoReporte)}</span>}
        {r.oculta && <span className="text-xs font-semibold">Oculta para el público</span>}
      </div>

      <div className="mt-4">
        {respondiendo ? (
          <>
            <label htmlFor={`respuesta-${r.id}`} className="block text-xs font-semibold uppercase tracking-[0.06em] mb-1.5" style={{ color: "var(--tp-accent)" }}>Respuesta de TicketPass</label>
            <textarea id={`respuesta-${r.id}`} value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={1000} placeholder="Escribí una respuesta pública…"
              className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-y" style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)", color: "var(--tp-text)" }} />
            <div className="flex gap-3 mt-2">
              <button type="button" disabled={ocupado || !texto.trim()} onClick={() => hacer(() => responderResena(r.id, texto))} className="px-4 py-2 rounded-lg text-sm font-semibold border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                {r.respuesta ? "Guardar respuesta" : "Responder"}
              </button>
              {r.respuesta && <button type="button" onClick={() => { setRespondiendo(false); setTexto(r.respuesta ?? ""); }} className={enlace} style={{ color: "var(--tp-text-2)" }}>Cancelar</button>}
            </div>
          </>
        ) : (
          <div className="pl-4 py-1" style={{ borderLeft: "3px solid var(--tp-accent)" }}>
            <p className="m-0 text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--tp-accent)" }}>Respuesta de TicketPass</p>
            <p className="m-0 mt-1 text-sm">{r.respuesta}</p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-4 mt-4">
        {!respondiendo && <button type="button" onClick={() => setRespondiendo(true)} className={enlace} style={{ color: "var(--tp-accent)" }}>Editar respuesta</button>}
        {r.respuesta && <button type="button" disabled={ocupado} onClick={() => hacer(() => borrarRespuestaResena(r.id))} className={enlace} style={{ color: "var(--tp-text-2)" }}>Borrar respuesta</button>}
        {r.reportada && <button type="button" disabled={ocupado} onClick={() => hacer(() => moderarResena(r.id, { descartarReporte: true }))} className={enlace} style={{ color: "var(--tp-text)" }}>Descartar reporte</button>}
        <button type="button" disabled={ocupado} onClick={() => hacer(() => moderarResena(r.id, { oculta: !r.oculta }))} className={enlace} style={{ color: r.oculta ? "var(--tp-text)" : "var(--tp-danger)" }}>
          {r.oculta ? "Volver a mostrar" : "Ocultar"}
        </button>
      </div>
      {error && <p role="alert" className="m-0 mt-2 text-xs font-medium" style={{ color: "var(--tp-danger)" }}>{error}</p>}
    </li>
  );
}
