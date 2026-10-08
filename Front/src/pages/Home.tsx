import type { Event, CartItem } from "../types";
import type { Page } from "../types";
import { useEffect, useState } from "react";
import { fetchEvents } from "../api";
import { eventoFinalizado } from "../fechas";

interface Props {
  onNavigate: (page: Page, eventId?: string) => void;
  onAddToCart: (item: CartItem) => void;
}

const categoryLabel: Record<string, string> = {
  concert: "Concierto",
  sports: "Deporte",
  theater: "Teatro",
  festival: "Festival",
};

const categoryColor: Record<string, string> = {
  concert: "#a855f7",
  sports: "#10b981",
  theater: "#f59e0b",
  festival: "#f43f5e",
};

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

function EventCard({ event, onNavigate }: { event: Event; onNavigate: (page: Page, id?: string) => void }) {
  const low = event.stock < 50;

  return (
    <div
      className="rounded-2xl overflow-hidden border cursor-pointer group transition-all duration-300 hover:-translate-y-1"
      style={{ borderColor: "#1e1e32", background: "#13131f", boxShadow: "0 4px 24px rgba(0,0,0,0.4)" }}
      onClick={() => onNavigate("event-detail", event.id)}
    >
      <div className="relative h-44 overflow-hidden" style={{ background: "#0f0f1a" }}>
        <img
          src={`https://images.unsplash.com/photo-${event.imageId}?w=600&h=360&fit=crop&auto=format`}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(19,19,31,0.9) 0%, transparent 60%)" }} />
        <div className="absolute top-3 left-3 flex gap-2">
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: categoryColor[event.category] + "25", color: categoryColor[event.category], border: `1px solid ${categoryColor[event.category]}40` }}>
            {categoryLabel[event.category]}
          </span>
          {low && (
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "#f43f5e25", color: "#f43f5e", border: "1px solid #f43f5e40" }}>
              ¡Últimas!
            </span>
          )}
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-display font-bold text-lg text-white leading-tight">{event.title}</h3>
        <p className="text-sm mt-1" style={{ color: "#9090b0" }}>{event.artist}</p>
        <div className="flex items-center gap-1 mt-2">
          <Stars rating={event.rating} />
          <span className="text-xs" style={{ color: "#4a4a6a" }}>({event.reviewCount})</span>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs" style={{ color: "#9090b0" }}>
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
          {event.venue}
        </div>
        <div className="flex items-center gap-2 mt-1 text-xs" style={{ color: "#9090b0" }}>
          <svg width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>
          {event.date} · {event.time}
        </div>
        <div className="mt-4 flex items-center justify-between">
          <div>
            <span className="text-xs" style={{ color: "#4a4a6a" }}>Desde</span>
            <p className="font-bold text-lg text-white">${event.price.toLocaleString("es-AR")}</p>
          </div>
          <button
            className="px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 hover:opacity-90"
            style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
            onClick={(e) => { e.stopPropagation(); onNavigate("event-detail", event.id); }}
          >
            Ver entradas
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Home({ onNavigate }: Props) {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    fetchEvents().then(setEvents).catch(() => undefined);
  }, []);

  // Los eventos pasados no se ofrecen en el inicio: se ven en Eventos > Eventos pasados
  const proximos = events.filter((e) => !eventoFinalizado(e.date)).sort((a, b) => a.date.localeCompare(b.date));
  const featured = proximos[0];
  const rest = proximos.slice(1);

  if (!featured) return <div className="min-h-screen pt-32 text-center text-white">Cargando eventos...</div>;

  return (
    <div className="min-h-screen" style={{ background: "#080810" }}>
      {/* Hero */}
      <section className="relative min-h-screen flex items-end overflow-hidden" style={{ background: "#080810" }}>
        <div className="absolute inset-0">
          <img
            src={`https://images.unsplash.com/photo-${featured.imageId}?w=1600&h=900&fit=crop&auto=format`}
            alt={featured.title}
            className="w-full h-full object-cover opacity-40"
          />
          <div className="absolute inset-0" style={{ background: "linear-gradient(to top, #080810 40%, rgba(8,8,16,0.5) 70%, rgba(8,8,16,0.2) 100%)" }} />
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 60% 40%, rgba(124,58,237,0.15) 0%, transparent 60%)" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 pb-24 pt-32">
          <div className="max-w-2xl">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold mb-6" style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.3)" }}>
              ⚡ Evento destacado
            </span>
            <h1 className="font-display font-black text-5xl md:text-7xl text-white leading-tight mb-4">
              {featured.title}
            </h1>
            <p className="text-xl mb-2" style={{ color: "#c4b5fd" }}>{featured.artist}</p>
            <p className="text-base leading-relaxed mb-8" style={{ color: "#9090b0" }}>{featured.description}</p>
            <div className="flex flex-wrap items-center gap-4 mb-8">
              <div className="flex items-center gap-2 text-sm" style={{ color: "#9090b0" }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                {featured.venue}
              </div>
              <div className="flex items-center gap-2 text-sm" style={{ color: "#9090b0" }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>
                {featured.date} · {featured.time}
              </div>
              <span className="text-sm font-bold" style={{ color: "#f59e0b" }}>★ {featured.rating} ({featured.reviewCount} reseñas)</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={() => onNavigate("event-detail", featured.id)}
                className="px-8 py-4 rounded-xl font-bold text-base transition-all duration-200 hover:opacity-90 glow-violet"
                style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
              >
                Comprar entradas — desde ${featured.price.toLocaleString("es-AR")}
              </button>
              <button
                onClick={() => onNavigate("events")}
                className="px-8 py-4 rounded-xl font-semibold text-base transition-all duration-200 hover:bg-white/10"
                style={{ border: "1px solid #1e1e32", color: "#9090b0" }}
              >
                Ver todos los eventos
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured events grid */}
      <section className="max-w-7xl mx-auto px-4 py-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "#a855f7" }}>Próximos eventos</p>
            <h2 className="font-display font-bold text-3xl md:text-4xl text-white">Lo que no te podés perder</h2>
          </div>
          <button onClick={() => onNavigate("events")} className="text-sm font-semibold hidden md:block" style={{ color: "#a855f7" }}>
            Ver todos →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {rest.map((e) => (
            <EventCard key={e.id} event={e} onNavigate={onNavigate} />
          ))}
        </div>
      </section>

      {/* Services summary */}
      <section className="max-w-7xl mx-auto px-4 py-20 border-t" style={{ borderColor: "#1e1e32" }}>
        <p className="text-sm font-semibold mb-2 text-center" style={{ color: "#a855f7" }}>Arquitectura de servicios</p>
        <h2 className="font-display font-bold text-3xl md:text-4xl text-white text-center mb-12">Plataforma construida para escalar</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { icon: "👤", label: "ServicioUsuarios", desc: "Registro, perfiles y permisos" },
            { icon: "🎫", label: "ServicioProductos", desc: "Catálogo, stock y precios" },
            { icon: "🛒", label: "ServicioVentas", desc: "Carrito, checkout y órdenes" },
            { icon: "💳", label: "ServicioPagos", desc: "Transacciones y facturas" },
            { icon: "📦", label: "ServicioEnvios", desc: "Logística y seguimiento" },
            { icon: "⭐", label: "ServicioReseñas", desc: "Publicar y consultar reseñas" },
            { icon: "↩️", label: "ServicioDevoluciones", desc: "Solicitudes y reintegros" },
            { icon: "🔔", label: "ServicioNotificaciones", desc: "Alertas por mail, push, SMS" },
          ].map((s) => (
            <button
              key={s.label}
              onClick={() => onNavigate("servicios")}
              className="p-5 rounded-2xl border text-left transition-all duration-200 hover:border-violet-bright group"
              style={{ borderColor: "#1e1e32", background: "#13131f" }}
            >
              <span className="text-2xl mb-3 block">{s.icon}</span>
              <p className="font-mono text-xs font-semibold mb-1" style={{ color: "#a855f7" }}>{s.label}</p>
              <p className="text-xs" style={{ color: "#4a4a6a" }}>{s.desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
