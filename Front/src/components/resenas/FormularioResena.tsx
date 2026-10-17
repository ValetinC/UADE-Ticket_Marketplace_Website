import { useState } from "react";
import { ApiError, crearResena } from "../../api";
import type { Review } from "../../types";
import Estrellas from "./Estrellas";

interface Props {
  /** Desde el detalle del evento ya se sabe cual es; desde la pagina general se elige de la lista. */
  eventoId?: string;
  eventos?: { id: string; titulo: string }[];
  onCreada: (r: Review) => void;
  onCancelar: () => void;
}

/** Formulario para escribir una reseña. Las reglas (1 a 5 estrellas, 10 a 1000 caracteres) las valida el backend. */
export default function FormularioResena({ eventoId, eventos = [], onCreada, onCancelar }: Props) {
  const [elegido, setElegido] = useState(eventoId ?? eventos[0]?.id ?? "");
  const [rating, setRating] = useState(5);
  const [comentario, setComentario] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function publicar() {
    setError("");
    setEnviando(true);
    try {
      onCreada(await crearResena(elegido, rating, comentario.trim()));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "No se pudo conectar con el servidor.");
    } finally {
      setEnviando(false);
    }
  }

  const campo = { background: "var(--tp-bg)", border: "1px solid var(--tp-line)", color: "var(--tp-text)" };
  return (
    <div className="mb-6 p-5 rounded-2xl animate-fade-in" style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-accent)" }}>
      <p className="m-0 mb-4 font-semibold">Tu reseña</p>
      {!eventoId && (
        <label className="block mb-4">
          <span className="block text-xs font-semibold mb-2" style={{ color: "var(--tp-text-2)" }}>Evento</span>
          <select value={elegido} onChange={(e) => setElegido(e.target.value)} className="w-full px-4 py-3 rounded-xl text-sm outline-none" style={campo}>
            {eventos.map((ev) => <option key={ev.id} value={ev.id}>{ev.titulo}</option>)}
          </select>
        </label>
      )}
      <div className="flex items-center gap-3 mb-4">
        <Estrellas valor={rating} onElegir={setRating} />
        <span className="text-sm" style={{ color: "var(--tp-text-2)" }}>{rating}/5</span>
      </div>
      <label className="sr-only" htmlFor="nueva-resena">Comentario</label>
      <textarea id="nueva-resena" value={comentario} onChange={(e) => setComentario(e.target.value)} rows={3} maxLength={1000}
        placeholder="Contá cómo fue tu experiencia (mínimo 10 caracteres)…" className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none" style={campo} />
      {error && <p role="alert" className="m-0 mt-2 text-sm font-medium" style={{ color: "var(--tp-danger)" }}>{error}</p>}
      <div className="flex gap-3 mt-3">
        <button type="button" onClick={publicar} disabled={enviando || !elegido} className="px-5 py-2.5 rounded-xl text-sm font-semibold border-0 cursor-pointer disabled:cursor-wait" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
          {enviando ? "Publicando…" : "Publicar reseña"}
        </button>
        <button type="button" onClick={onCancelar} className="px-5 py-2.5 rounded-xl text-sm bg-transparent border-0 cursor-pointer" style={{ color: "var(--tp-text-2)" }}>Cancelar</button>
      </div>
    </div>
  );
}
