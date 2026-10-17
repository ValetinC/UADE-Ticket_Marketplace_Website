import { useState } from "react";
import type { Review } from "../types";

type Valor = "util" | "no-util";

interface PropsValoracion {
  resena: Review;
  /** Sin permiso (admin, vista previa, reseña propia) solo se muestra cuantas personas la encontraron util. */
  puedeVotar: boolean;
  /** Votar el mismo valor otra vez quita el voto (null). */
  onValorar: (valor: Valor | null) => void;
}

/** "¿Te sirvió?" con Sí / No. */
export function ValoracionResena({ resena, puedeVotar, onValorar }: PropsValoracion) {
  const mio = resena.miValoracion;

  if (!puedeVotar || resena.esMia) {
    const si = resena.utiles;
    return (
      <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>
        {si === 0 ? "Todavía nadie la valoró" : `Le sirvió a ${si} ${si === 1 ? "persona" : "personas"}`}
      </span>
    );
  }

  const opcion = (valor: Valor, texto: string, cantidad: number) => {
    const activa = mio === valor;
    return (
      <button
        type="button"
        aria-pressed={activa}
        onClick={() => onValorar(activa ? null : valor)}
        className="rounded-full px-3 py-1 text-xs font-medium cursor-pointer hover:border-[var(--tp-accent)]"
        style={{
          background: activa ? "var(--tp-accent)" : "transparent",
          color: activa ? "var(--tp-on-accent)" : "var(--tp-text)",
          border: `1.5px solid ${activa ? "var(--tp-accent)" : "var(--tp-line)"}`,
        }}
      >
        {texto} · {cantidad}
      </button>
    );
  };

  return (
    <div className="flex items-center gap-2" role="group" aria-label="¿Te sirvió esta reseña?">
      <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>¿Te sirvió?</span>
      {opcion("util", "Sí", resena.utiles)}
      {opcion("no-util", "No", resena.noUtiles)}
    </div>
  );
}

const MOTIVOS = [
  { id: "spam", texto: "Spam o publicidad" },
  { id: "falsa", texto: "Reseña falsa" },
  { id: "ofensivo", texto: "Contenido ofensivo" },
  { id: "irrelevante", texto: "Irrelevante" },
];

export const textoMotivo = (id: string | null) => MOTIVOS.find((m) => m.id === id)?.texto ?? id ?? "";

interface PropsReporte {
  resena: Review;
  onReportar: (motivo: string) => void;
}

/** Enlace "Reportar" que despliega el motivo. Una vez enviada, queda la marca de reportada. */
export function ReportarResena({ resena, onReportar }: PropsReporte) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");

  if (resena.reportada) {
    return <span className="text-xs" style={{ color: "var(--tp-danger)" }}>Reportada</span>;
  }
  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="text-xs bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-text-2)" }}>
        Reportar
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`motivo-${resena.id}`}>Motivo del reporte</label>
      <select
        id={`motivo-${resena.id}`}
        value={motivo}
        onChange={(e) => setMotivo(e.target.value)}
        className="px-2 py-1 rounded-lg text-xs outline-none"
        style={{ background: "var(--tp-bg)", border: "1.5px solid var(--tp-line)", color: "var(--tp-text)" }}
      >
        <option value="">Elegí un motivo…</option>
        {MOTIVOS.map((m) => <option key={m.id} value={m.id}>{m.texto}</option>)}
      </select>
      <button
        type="button"
        disabled={!motivo}
        onClick={() => { onReportar(motivo); setAbierto(false); }}
        className="rounded-full px-3 py-1 text-xs font-semibold border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
        style={{ background: "var(--tp-danger)", color: "var(--tp-bg)" }}
      >
        Enviar
      </button>
      <button type="button" onClick={() => { setAbierto(false); setMotivo(""); }} className="text-xs bg-transparent border-0 cursor-pointer p-0" style={{ color: "var(--tp-text-2)" }}>
        Cancelar
      </button>
    </div>
  );
}
