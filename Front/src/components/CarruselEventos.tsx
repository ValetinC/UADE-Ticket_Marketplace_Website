import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Event, Page } from "../types";
import { urlImagen } from "../api";

interface Props {
  eventos: Event[];
  onNavigate: (page: Page, eventId?: string) => void;
}

const categoryLabel: Record<string, string> = {
  concert: "Concierto",
  sports: "Deporte",
  theater: "Teatro",
  festival: "Festival",
};

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function fechaLarga(fecha: string) {
  const d = new Date(`${fecha}T00:00:00`);
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

const dosDigitos = (n: number) => String(n).padStart(2, "0");
const etiqueta = "text-sm font-medium uppercase tracking-[0.08em]";
const flecha = "w-12 h-12 rounded-full flex items-center justify-center bg-transparent cursor-pointer disabled:opacity-30 disabled:cursor-default hover:enabled:text-[var(--tp-accent)] hover:enabled:border-[var(--tp-accent)]";

/** Un evento por pantalla, en grande; se avanza deslizando hacia la derecha o con las flechas. */
export default function CarruselEventos({ eventos, onNavigate }: Props) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const total = eventos.length;

  function irA(indice: number) {
    const el = pista.current;
    if (!el) return;
    const destino = Math.max(0, Math.min(total - 1, indice));
    // El contador cambia ya; el scroll animado solo acompaña
    setActual(destino);
    el.scrollTo({ left: destino * el.clientWidth, behavior: "smooth" });
  }

  // Si cambia el ancho (rotar el celular, achicar la ventana) se vuelve a alinear el evento actual
  const actualRef = useRef(0);
  actualRef.current = actual;
  useEffect(() => {
    const el = pista.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const obs = new ResizeObserver(() => el.scrollTo({ left: actualRef.current * el.clientWidth }));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  function alDesplazar() {
    const el = pista.current;
    if (el) setActual(Math.round(el.scrollLeft / el.clientWidth));
  }

  function conTeclado(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") { e.preventDefault(); irA(actual + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); irA(actual - 1); }
  }

  if (total === 0) return null;

  return (
    <section aria-roledescription="carrusel" aria-label="Próximos eventos, uno por uno" className="py-12">
      <p className={`${etiqueta} m-0 mb-8`}>Deslizá para ver cada evento →</p>

      <div
        ref={pista}
        onScroll={alDesplazar}
        onKeyDown={conTeclado}
        tabIndex={0}
        aria-label="Usá las flechas izquierda y derecha para cambiar de evento"
        className="flex overflow-x-auto snap-x snap-mandatory outline-none focus-visible:outline-2 focus-visible:outline-offset-4"
        style={{ scrollbarWidth: "none", outlineColor: "var(--tp-accent)" }}
      >
        {eventos.map((ev, i) => (
          <article
            key={ev.id}
            role="group"
            aria-roledescription="evento"
            aria-label={`${i + 1} de ${total}: ${ev.title}`}
            className="shrink-0 w-full snap-start grid gap-x-12 gap-y-8 items-center pr-1"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 420px), 1fr))" }}
          >
            <div>
              <p className={`${etiqueta} mb-4`}>{categoryLabel[ev.category]} · {ev.situacion === "SUSPENDIDO" ? "Suspendido · fecha a confirmar" : `${ev.situacion === "REPROGRAMADO" ? "Nueva fecha: " : ""}${fechaLarga(ev.date)}`}</p>
              <h2 className="font-display m-0" style={{ fontSize: "clamp(44px, 4.8vw, 84px)", lineHeight: 0.98, color: "var(--tp-display)" }}>
                {ev.title}
              </h2>
              <p className="mt-6 mb-0 text-lg leading-snug max-w-[44ch]">{ev.artist}. {ev.description}</p>
              <div className="flex flex-wrap gap-2.5 mt-6">
                <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>{ev.venue} · {ev.time}</span>
                <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>★ {ev.rating} · {ev.reviewCount} reseñas</span>
                {ev.stock < 50 && (
                  <span className="rounded-full px-4 py-1.5 text-[13px] font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>Últimas {ev.stock}</span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-7 mt-8">
                <button
                  type="button"
                  onClick={() => onNavigate("event-detail", ev.id)}
                  className="border-0 cursor-pointer rounded-[10px] px-6 py-3.5 text-lg font-bold hover:opacity-90"
                  style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
                >
                  Entradas desde ${ev.price.toLocaleString("es-AR")}
                </button>
                <button type="button" onClick={() => onNavigate("event-detail", ev.id)} className="bg-transparent border-0 cursor-pointer text-base font-medium hover:underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>
                  Ver detalle →
                </button>
              </div>
            </div>
            <img
              src={urlImagen(ev.imageId, 1200, 900)}
              alt={ev.title}
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
              className="w-full object-cover block"
              style={{ height: "clamp(220px, 30vw, 440px)" }}
            />
          </article>
        ))}
      </div>

      {/* Controles pegados al evento: contador, progreso y flechas, sin tener que subir */}
      <div className="flex items-center gap-4 sm:gap-6 mt-8">
        <span className="font-display shrink-0" style={{ fontSize: 32, lineHeight: 1, color: "var(--tp-text)" }} aria-live="polite">
          {dosDigitos(actual + 1)} <span style={{ color: "var(--tp-text-3)" }}>/ {dosDigitos(total)}</span>
        </span>
        <div className="flex-1 h-1 rounded-full overflow-hidden" style={{ background: "var(--tp-surface)" }} aria-hidden="true">
          <div className="h-full rounded-full" style={{ width: `${((actual + 1) / total) * 100}%`, background: "var(--tp-accent)", transition: "width 0.3s ease" }} />
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button type="button" aria-label="Evento anterior" onClick={() => irA(actual - 1)} disabled={actual === 0} className={flecha} style={{ border: "2px solid var(--tp-text)", color: "var(--tp-text)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button type="button" aria-label="Evento siguiente" onClick={() => irA(actual + 1)} disabled={actual === total - 1} className={flecha} style={{ border: "2px solid var(--tp-text)", color: "var(--tp-text)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
      </div>
    </section>
  );
}
