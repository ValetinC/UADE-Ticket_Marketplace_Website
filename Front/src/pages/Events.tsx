import { useEffect, useState } from "react";
import { fetchEvents } from "../api";
import { eventoFinalizado } from "../fechas";
import type { Event, Page } from "../types";

interface Props {
  onNavigate: (page: Page, eventId?: string) => void;
}

const categories = ["Todos", "Concierto", "Deporte", "Teatro", "Festival"];
const catMap: Record<string, string> = { "Concierto": "concert", "Deporte": "sports", "Teatro": "theater", "Festival": "festival" };

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} width="12" height="12" viewBox="0 0 20 20" fill={s <= Math.round(rating) ? "#f59e0b" : "#2a2a40"}>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

const categoryColor: Record<string, string> = {
  concert: "#a855f7", sports: "#10b981", theater: "#f59e0b", festival: "#f43f5e",
};
const categoryLabel: Record<string, string> = {
  concert: "Concierto", sports: "Deporte", theater: "Teatro", festival: "Festival",
};

function EventCard({ event, pasado, onNavigate }: { event: Event; pasado: boolean; onNavigate: Props["onNavigate"] }) {
  return (
    <div
      className="rounded-2xl overflow-hidden border cursor-pointer group transition-all duration-300 hover:-translate-y-1"
      style={{ borderColor: "#1e1e32", background: "#13131f", opacity: pasado ? 0.8 : 1 }}
      onClick={() => onNavigate("event-detail", event.id)}
    >
      <div className="relative h-48 overflow-hidden" style={{ background: "#0f0f1a" }}>
        <img
          src={`https://images.unsplash.com/photo-${event.imageId}?w=600&h=360&fit=crop&auto=format`}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(19,19,31,0.85) 0%, transparent 50%)" }} />
        <div className="absolute top-3 left-3 flex gap-2">
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: categoryColor[event.category] + "25", color: categoryColor[event.category], border: `1px solid ${categoryColor[event.category]}40` }}>
            {categoryLabel[event.category]}
          </span>
          {pasado && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "#4a4a6a40", color: "#c4c4dc", border: "1px solid #4a4a6a80" }}>
              Finalizado
            </span>
          )}
          {!pasado && event.stock < 50 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "#f43f5e25", color: "#f43f5e", border: "1px solid #f43f5e40" }}>
              ¡Últimas!
            </span>
          )}
        </div>
      </div>
      <div className="p-5">
        <h3 className="font-display font-bold text-lg text-white leading-tight">{event.title}</h3>
        <p className="text-sm mt-1" style={{ color: "#9090b0" }}>{event.artist}</p>
        <div className="flex items-center gap-2 mt-2">
          <Stars rating={event.rating} />
          <span className="text-xs" style={{ color: "#4a4a6a" }}>{event.rating} ({event.reviewCount})</span>
        </div>
        <div className="mt-3 space-y-1">
          <div className="flex items-center gap-2 text-xs" style={{ color: "#9090b0" }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
            {event.venue}, {event.city}
          </div>
          <div className="flex items-center gap-2 text-xs" style={{ color: "#9090b0" }}>
            <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>
            {event.date} · {event.time}
          </div>
        </div>
        {pasado ? (
          <p className="mt-4 text-sm font-semibold" style={{ color: "#a855f7" }}>Ver reseñas →</p>
        ) : (
        <div className="mt-4 flex items-center justify-between">
          <div>
            <span className="text-xs" style={{ color: "#4a4a6a" }}>Desde</span>
            <p className="font-bold text-lg text-white">${event.price.toLocaleString("es-AR")}</p>
          </div>
          <span className="text-xs" style={{ color: "#4a4a6a" }}>{event.stock} disp.</span>
        </div>
        )}
      </div>
    </div>
  );
}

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
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#080810" }}>
      <div className="max-w-7xl mx-auto px-4">
        {/* Header */}
        <div className="mb-10">
          <p className="text-sm font-semibold mb-2" style={{ color: "#a855f7" }}>Catálogo completo</p>
          <h1 className="font-display font-black text-4xl md:text-5xl text-white mb-6">Todos los eventos</h1>

          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2" width="16" height="16" fill="none" stroke="#4a4a6a" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                placeholder="Buscar eventos, artistas o venues…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl text-sm outline-none text-white placeholder-[#4a4a6a]"
                style={{ background: "#13131f", border: "1px solid #1e1e32" }}
              />
            </div>
            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-4 py-3 rounded-xl text-sm outline-none text-white"
              style={{ background: "#13131f", border: "1px solid #1e1e32", color: "#9090b0" }}
            >
              <option value="fecha">Ordenar por fecha</option>
              <option value="precio-asc">Menor precio</option>
              <option value="precio-desc">Mayor precio</option>
              <option value="rating">Mejor calificados</option>
            </select>
          </div>
        </div>

        {/* Category filters */}
        <div className="flex gap-2 flex-wrap mb-8">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCat(c)}
              className="px-4 py-2 rounded-full text-sm font-medium transition-all duration-200"
              style={{
                background: selectedCat === c ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#13131f",
                color: selectedCat === c ? "#fff" : "#9090b0",
                border: `1px solid ${selectedCat === c ? "transparent" : "#1e1e32"}`,
              }}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Count */}
        <p className="text-sm mb-6" style={{ color: "#4a4a6a" }}>{proximos.length} próximos eventos encontrados</p>

        {/* Grid */}
        {proximos.length === 0 ? (
          <div className="text-center py-24" style={{ color: "#4a4a6a" }}>
            <p className="text-5xl mb-4">🎭</p>
            <p className="text-lg font-medium text-white">No se encontraron próximos eventos</p>
            <p className="text-sm mt-2">Probá con otra búsqueda o categoría</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {proximos.map((event) => <EventCard key={event.id} event={event} pasado={false} onNavigate={onNavigate} />)}
          </div>
        )}

        {pasados.length > 0 && (
          <section className="mt-16 pt-10 border-t" style={{ borderColor: "#1e1e32" }}>
            <h2 className="font-display font-bold text-2xl text-white mb-2">Eventos pasados</h2>
            <p className="text-sm mb-6" style={{ color: "#4a4a6a" }}>Ya no tienen entradas a la venta, pero podés ver sus reseñas.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pasados.map((event) => <EventCard key={event.id} event={event} pasado onNavigate={onNavigate} />)}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
