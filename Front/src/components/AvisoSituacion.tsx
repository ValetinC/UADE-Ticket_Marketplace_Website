import type { SituacionEvento } from "../types";

const fechaLarga = (iso: string) => {
  const t = new Date(`${iso}T00:00:00`).toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return t.charAt(0).toUpperCase() + t.slice(1);
};

interface Props {
  situacion?: SituacionEvento;
  motivo?: string | null;
  fecha: string;
  hora?: string;
  fechaOriginal?: string | null;
  horaOriginal?: string | null;
  /** Texto extra segun donde se muestra (por ejemplo, en Mis Tickets: "tus entradas siguen siendo validas"). */
  detalle?: string;
}

/** Cartel con lo que le paso al evento: suspendido, reprogramado o cancelado. Si esta normal no muestra nada. */
export default function AvisoSituacion({ situacion, motivo, fecha, hora, fechaOriginal, horaOriginal, detalle }: Props) {
  if (!situacion || situacion === "NORMAL") return null;
  const peligro = situacion === "CANCELADO";
  const titulo = situacion === "SUSPENDIDO" ? "Evento suspendido · fecha a confirmar" : situacion === "REPROGRAMADO" ? `Nueva fecha: ${fechaLarga(fecha)}${hora ? ` · ${hora} h` : ""}` : "Evento cancelado";
  return (
    <div role="status" className="rounded-[14px] px-4 py-3" style={{ background: "var(--tp-bg)", border: `2px solid ${peligro ? "var(--tp-danger)" : "var(--tp-accent)"}` }}>
      <p className="m-0 text-sm font-bold" style={{ color: peligro ? "var(--tp-danger)" : "var(--tp-accent)" }}>{titulo}</p>
      {situacion === "REPROGRAMADO" && fechaOriginal && (
        <p className="m-0 mt-0.5 text-sm" style={{ color: "var(--tp-text-2)" }}>Antes: <span className="line-through">{fechaLarga(fechaOriginal)}{horaOriginal ? ` · ${horaOriginal} h` : ""}</span></p>
      )}
      {motivo && situacion !== "REPROGRAMADO" && <p className="m-0 mt-0.5 text-sm" style={{ color: "var(--tp-text-2)" }}>Motivo: {motivo}</p>}
      {detalle && <p className="m-0 mt-1 text-sm">{detalle}</p>}
    </div>
  );
}
