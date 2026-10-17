import { useState } from "react";
import { ApiError, editarResena, eliminarResena, reportarResena, valorarResena } from "../../api";
import type { Review } from "../../types";
import { ReportarResena, ValoracionResena } from "../AccionesResena";
import Estrellas from "./Estrellas";

interface Props {
  resena: Review;
  /** En la pagina general se muestra a que evento corresponde. */
  onIrAEvento?: (eventoId: number) => void;
  /** Solo un cliente puede votar, reportar o editar (no el admin ni la vista previa). */
  puedeInteractuar: boolean;
  onActualizada: (r: Review) => void;
  onEliminada: (id: number) => void;
}

const fechaCorta = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("es-AR", { day: "numeric", month: "short", year: "numeric" });

/** Una reseña con sus acciones y, si la hay, la respuesta de TicketPass. */
export default function TarjetaResena({ resena: r, onIrAEvento, puedeInteractuar, onActualizada, onEliminada }: Props) {
  const [editando, setEditando] = useState(false);
  const [rating, setRating] = useState(r.rating);
  const [comentario, setComentario] = useState(r.comentario);
  const [error, setError] = useState("");

  async function accion(hacer: () => Promise<void>) {
    setError("");
    try { await hacer(); }
    catch (e) { setError(e instanceof ApiError ? e.message : "No se pudo conectar con el servidor."); }
  }

  const guardar = () => accion(async () => { onActualizada(await editarResena(r.id, rating, comentario.trim())); setEditando(false); });
  const borrar = () => {
    if (!window.confirm("¿Eliminar tu reseña?")) return;
    accion(async () => { await eliminarResena(r.id); onEliminada(r.id); });
  };

  return (
    <article className="p-5 rounded-2xl" style={{ background: "var(--tp-surface)", border: `1px solid ${r.reportada && !puedeInteractuar ? "var(--tp-danger)" : "var(--tp-line)"}` }}>
      <div className="flex items-start gap-4">
        <span className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }} aria-hidden="true">
          {r.autor.charAt(0).toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="m-0 text-sm font-semibold">
              {r.autor}
              {r.esMia && <span className="ml-2 px-1.5 py-0.5 rounded text-xs font-medium" style={{ background: "var(--tp-bg)" }}>Vos</span>}
            </p>
            <div className="flex items-center gap-2">
              <Estrellas valor={r.rating} />
              <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>{fechaCorta(r.fecha)}</span>
            </div>
          </div>
          {onIrAEvento && (
            <button type="button" onClick={() => onIrAEvento(r.eventoId)} className="text-xs mt-0.5 bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: "var(--tp-accent)" }}>
              {r.evento}
            </button>
          )}

          {editando ? (
            <div className="mt-3">
              <Estrellas valor={rating} onElegir={setRating} />
              <label className="sr-only" htmlFor={`editar-${r.id}`}>Comentario</label>
              <textarea id={`editar-${r.id}`} value={comentario} onChange={(e) => setComentario(e.target.value)} rows={3} maxLength={1000}
                className="w-full mt-3 px-3 py-2 rounded-xl text-sm outline-none resize-none" style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)", color: "var(--tp-text)" }} />
              <div className="flex gap-2 mt-2">
                <button type="button" onClick={guardar} className="px-4 py-1.5 rounded-lg text-xs font-semibold border-0 cursor-pointer" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>Guardar</button>
                <button type="button" onClick={() => { setEditando(false); setRating(r.rating); setComentario(r.comentario); }} className="px-4 py-1.5 rounded-lg text-xs bg-transparent border-0 cursor-pointer" style={{ color: "var(--tp-text-2)" }}>Cancelar</button>
              </div>
            </div>
          ) : (
            <p className="text-sm leading-relaxed mt-2 mb-0" style={{ color: "var(--tp-text-2)" }}>{r.comentario}</p>
          )}

          {r.respuesta && (
            <div className="mt-4 pl-4 py-1" style={{ borderLeft: "3px solid var(--tp-accent)" }}>
              <p className="m-0 text-xs font-bold uppercase tracking-[0.06em]" style={{ color: "var(--tp-accent)" }}>
                Respuesta de TicketPass{r.fechaRespuesta && <span className="font-medium normal-case tracking-normal" style={{ color: "var(--tp-text-2)" }}> · {fechaCorta(r.fechaRespuesta)}</span>}
              </p>
              <p className="m-0 mt-1 text-sm leading-relaxed">{r.respuesta}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4">
            <ValoracionResena resena={r} puedeVotar={puedeInteractuar} onValorar={(v) => accion(async () => onActualizada(await valorarResena(r.id, v)))} />
            {puedeInteractuar && !r.esMia && (
              <span className="ml-auto"><ReportarResena resena={r} onReportar={(m) => accion(async () => { await reportarResena(r.id, m); onActualizada({ ...r, reportada: true }); })} /></span>
            )}
            {puedeInteractuar && r.esMia && !editando && (
              <span className="ml-auto flex gap-3">
                <button type="button" onClick={() => setEditando(true)} className="text-xs bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: "var(--tp-accent)" }}>Editar</button>
                <button type="button" onClick={borrar} className="text-xs bg-transparent border-0 p-0 cursor-pointer hover:underline" style={{ color: "var(--tp-danger)" }}>Eliminar</button>
              </span>
            )}
          </div>
          {error && <p role="alert" className="m-0 mt-2 text-xs font-medium" style={{ color: "var(--tp-danger)" }}>{error}</p>}
        </div>
      </div>
    </article>
  );
}
