import type { Event, CartItem } from "../types";
import type { Page } from "../types";
import { useEffect, useState } from "react";
import { fetchEvents } from "../api";
import { eventoFinalizado } from "../fechas";
import ListaEventos from "../components/ListaEventos";
import CarruselEventos from "../components/CarruselEventos";

interface Props {
  onNavigate: (page: Page, eventId?: string) => void;
  onAddToCart: (item: CartItem) => void;
}

const etiqueta = "text-sm font-medium uppercase tracking-[0.08em]";

export default function Home({ onNavigate }: Props) {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    fetchEvents().then(setEvents).catch(() => undefined);
  }, []);

  // Los eventos pasados no se ofrecen en el inicio: se ven en Eventos > Eventos pasados
  const proximos = events.filter((e) => !eventoFinalizado(e.date)).sort((a, b) => a.date.localeCompare(b.date));
  if (proximos.length === 0) return <div className="min-h-screen pt-32 px-10 font-display text-6xl" style={{ color: "var(--tp-echo)" }}>Cargando eventos…</div>;

  return (
    <div className="min-h-screen" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10">
        {/* Portada tipografica */}
        <section className="pt-40 pb-10">
          <p className={`${etiqueta} mb-5`}>Entradas para eventos en Argentina</p>
          <h1 className="font-display m-0" style={{ fontSize: "clamp(64px, 10vw, 150px)", lineHeight: 0.86, color: "var(--tp-display)" }}>
            Tus entradas,<br />en un solo lugar
          </h1>
          <p className="font-display mt-3 mb-0" style={{ fontSize: "clamp(32px, 4.5vw, 64px)", lineHeight: 0.9, color: "var(--tp-echo)" }}>
            Recitales · Deportes · Teatro · Festivales
          </p>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-6 mt-12">
            <p className="m-0 text-xl leading-snug max-w-[46ch]">
              Elegís el evento y el sector, pagás y tus entradas aparecen al instante en tu cuenta, cada una con su QR.
            </p>
            <a href="#titulo-proximos" className="text-base font-bold hover:underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>
              Ver la lista completa ↓
            </a>
          </div>
        </section>

        {/* Un evento por pantalla, deslizando hacia la derecha */}
        <CarruselEventos eventos={proximos} onNavigate={onNavigate} />

        {/* Cartelera */}
        <section aria-labelledby="titulo-proximos" className="pt-16 pb-28">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div>
              <p className={`${etiqueta} mb-4`}>Lista completa · {proximos.length} eventos</p>
              <h2 id="titulo-proximos" className="font-display m-0 scroll-mt-40" style={{ fontSize: "clamp(72px, 8vw, 130px)", lineHeight: 0.82, color: "var(--tp-display)" }}>Próximos</h2>
            </div>
            <button type="button" onClick={() => onNavigate("events")} className="bg-transparent border-0 cursor-pointer text-base font-bold hover:underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>
              Buscar y filtrar eventos →
            </button>
          </div>
          <ListaEventos eventos={proximos} onNavigate={onNavigate} />
        </section>

      </div>

      <footer style={{ borderTop: "2px solid var(--tp-surface)" }} className="overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-10 flex flex-wrap justify-between gap-5 text-sm">
          <span>Compra segura · Precio final calculado al pagar · Entradas con QR</span>
          <span>TicketPass · Trabajo práctico UADE · Grupo 8</span>
        </div>
        <p aria-hidden="true" className="font-display m-0 mt-8 px-5 md:px-10 whitespace-nowrap" style={{ fontSize: "clamp(90px, 19vw, 280px)", lineHeight: 0.8, color: "var(--tp-surface)", marginBottom: "-0.12em" }}>
          TicketPass
        </p>
      </footer>
    </div>
  );
}
