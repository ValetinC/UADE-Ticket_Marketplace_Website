import { useEffect, useState } from "react";
import { fetchEvents } from "../api";
import { eventoFinalizado } from "../fechas";
import type { Event, Page } from "../types";
import ListaEventos from "../components/ListaEventos";

interface Props {
  onNavigate: (page: Page, eventId?: string) => void;
}

const categories = ["Todos", "Concierto", "Deporte", "Teatro", "Festival"];
const catMap: Record<string, string> = { "Concierto": "concert", "Deporte": "sports", "Teatro": "theater", "Festival": "festival" };

const etiqueta = "text-sm font-medium uppercase tracking-[0.08em]";

export default function Events({ onNavigate }: Props) {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedCat, setSelectedCat] = useState("Todos");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("fecha");

  useEffect(() => {
    fetchEvents().then((remoteEvents) => {
      setEvents(remoteEvents);
    }).catch(() => undefined);
  }, []);

  const filtered = events.filter((e) => {
    const catMatch = selectedCat === "Todos" || e.category === catMap[selectedCat];
    const searchMatch = !search || e.title.toLowerCase().includes(search.toLowerCase()) || e.artist.toLowerCase().includes(search.toLowerCase()) || e.venue.toLowerCase().includes(search.toLowerCase());
    return catMatch && searchMatch;
  }).sort((a, b) => {
    if (sortBy === "precio-asc") return a.price - b.price;
    if (sortBy === "precio-desc") return b.price - a.price;
    if (sortBy === "rating") return b.rating - a.rating;
    return a.date.localeCompare(b.date);
  });
  // Los eventos pasados se muestran aparte: se pueden ver (y leer sus resenas) pero no comprar
  const proximos = filtered.filter((e) => !eventoFinalizado(e.date));
  const pasados = filtered.filter((e) => eventoFinalizado(e.date));
  if (sortBy === "fecha") pasados.reverse();

  return (
    <div className="min-h-screen pt-40 pb-28" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10">
        <p className={`${etiqueta} mb-5`}>Cartelera completa</p>
        <h1 className="font-display m-0" style={{ fontSize: "clamp(88px, 13vw, 200px)", lineHeight: 0.82, color: "var(--tp-display)" }}>Eventos</h1>
        <p className="font-display mt-2 mb-0" style={{ fontSize: "clamp(44px, 5.5vw, 80px)", lineHeight: 0.85, color: "var(--tp-echo)" }}>
          {proximos.length} por venir
        </p>

        {/* Busqueda, orden y categorias */}
        <div className="mt-16 flex flex-wrap items-end gap-x-6 gap-y-4">
          <label className="flex flex-col gap-2 min-w-0" style={{ flex: "999 1 360px" }}>
            <span className={etiqueta}>Buscar</span>
            <input
              type="search"
              placeholder="Evento, artista o lugar"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-4 py-3.5 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)]"
              style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" }}
            />
          </label>
          <label className="flex flex-col gap-2" style={{ flex: "1 1 220px" }}>
            <span className={etiqueta}>Ordenar</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3.5 rounded-[10px] text-base outline-none"
              style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" }}
            >
              <option value="fecha">Por fecha</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
              <option value="rating">Mejor calificados</option>
            </select>
          </label>
        </div>

        <div role="group" aria-label="Filtrar por categoría" className="flex gap-2 flex-wrap mt-6 mb-12">
          {categories.map((c) => {
            const activa = selectedCat === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={activa}
                onClick={() => setSelectedCat(c)}
                className="px-[18px] py-2.5 rounded-full text-sm font-medium border-0 cursor-pointer"
                style={{ background: activa ? "var(--tp-text)" : "var(--tp-surface)", color: activa ? "var(--tp-bg)" : "var(--tp-text)" }}
              >
                {c}
              </button>
            );
          })}
        </div>

        {proximos.length === 0 ? (
          <div className="py-20 border-t-2" style={{ borderColor: "var(--tp-surface)" }}>
            <p className="font-display m-0" style={{ fontSize: "clamp(48px, 5vw, 80px)", color: "var(--tp-echo)" }}>Sin resultados</p>
            <p className="mt-4 text-lg">No hay próximos eventos que coincidan. Probá con otra búsqueda o categoría.</p>
          </div>
        ) : (
          <ListaEventos eventos={proximos} onNavigate={onNavigate} />
        )}

        {pasados.length > 0 && (
          <section aria-labelledby="titulo-pasados" className="mt-28">
            <p className={`${etiqueta} mb-4`}>Ya sucedieron · sin entradas a la venta</p>
            <h2 id="titulo-pasados" className="font-display m-0 mb-10" style={{ fontSize: "clamp(72px, 8vw, 130px)", lineHeight: 0.82, color: "var(--tp-echo)" }}>Pasados</h2>
            <ListaEventos eventos={pasados} pasados onNavigate={onNavigate} />
          </section>
        )}
      </div>
    </div>
  );
}
