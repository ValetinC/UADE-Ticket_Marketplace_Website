import type { Event, Page } from "../types";

const categoryLabel: Record<string, string> = {
  concert: "Concierto",
  sports: "Deporte",
  theater: "Teatro",
  festival: "Festival",
};

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

function diaYMes(fecha: string) {
  const [, mes, dia] = fecha.split("-");
  return { dia, mes: MESES[Number(mes) - 1] ?? "" };
}

interface Props {
  eventos: Event[];
  pasados?: boolean;
  onNavigate: (page: Page, eventId?: string) => void;
}

/** Cartelera en formato revista: una fila por evento, sin tarjetas. */
export default function ListaEventos({ eventos, pasados = false, onNavigate }: Props) {
  return (
    <ul className="list-none m-0 p-0 border-t-2" style={{ borderColor: "var(--tp-surface)" }}>
      {eventos.map((ev) => {
        const { dia, mes } = diaYMes(ev.date);
        return (
          <li key={ev.id} className="border-b-2" style={{ borderColor: "var(--tp-surface)" }}>
            <button
              type="button"
              onClick={() => onNavigate("event-detail", ev.id)}
              className="group w-full text-left flex flex-wrap items-center gap-x-10 gap-y-3 py-6 cursor-pointer bg-transparent border-0"
              style={{ color: "var(--tp-text)" }}
            >
              <span className="font-display shrink-0" style={{ width: 110, fontSize: pasados ? 22 : 40, color: "var(--tp-text)" }}>
                {dia}
                <span className="block" style={{ fontSize: pasados ? 14 : 22 }}>{mes}</span>
              </span>
              <span className="min-w-0" style={{ flex: "999 1 360px" }}>
                <span
                  className="font-display block group-hover:underline"
                  style={{ fontSize: pasados ? "clamp(28px, 2.8vw, 40px)" : "clamp(34px, 3.6vw, 52px)", color: pasados ? "var(--tp-accent-2)" : "var(--tp-display)", textDecorationThickness: 3, textUnderlineOffset: 6 }}
                >
                  {ev.title}
                </span>
                <span className="block mt-2 text-base" style={{ color: "var(--tp-text-2)" }}>
                  {ev.venue}, {ev.city} · {ev.time}
                </span>
                {ev.situacion === "SUSPENDIDO" && <span className="inline-block mt-2 rounded-full px-3 py-0.5 text-sm font-semibold" style={{ border: "1.5px solid var(--tp-accent)", color: "var(--tp-accent)" }}>Suspendido · fecha a confirmar</span>}
                {ev.situacion === "REPROGRAMADO" && <span className="inline-block mt-2 rounded-full px-3 py-0.5 text-sm font-semibold" style={{ border: "1.5px solid var(--tp-accent)", color: "var(--tp-accent)" }}>Reprogramado</span>}
              </span>
              <span className="shrink-0 ml-auto flex items-center gap-x-4 gap-y-2 flex-wrap justify-end">
              <span className="shrink-0 rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>
                {pasados ? "Finalizado" : categoryLabel[ev.category]}
              </span>
              {!pasados && ev.stock < 50 && (
                <span className="shrink-0 rounded-full px-4 py-1.5 text-[13px] font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                  Últimas {ev.stock}
                </span>
              )}
              <span className="shrink-0 text-right" style={{ minWidth: 130 }}>
                {pasados ? (
                  <span className="font-bold text-base">Ver reseñas →</span>
                ) : (
                  <>
                    <span className="block text-[13px]">desde</span>
                    <span className="block text-2xl font-bold">${ev.price.toLocaleString("es-AR")}</span>
                  </>
                )}
              </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
