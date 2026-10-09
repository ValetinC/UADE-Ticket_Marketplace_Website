import type { Event, CartItem } from "../types";
import type { Page } from "../types";
import { useEffect, useState } from "react";
import { fetchEvents } from "../api";
import { eventoFinalizado } from "../fechas";
import ListaEventos from "../components/ListaEventos";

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

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function fechaLarga(fecha: string) {
  const d = new Date(`${fecha}T00:00:00`);
  return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

const etiqueta = "text-sm font-medium uppercase tracking-[0.08em]";

export default function Home({ onNavigate }: Props) {
  const [events, setEvents] = useState<Event[]>([]);

  useEffect(() => {
    fetchEvents().then(setEvents).catch(() => undefined);
  }, []);

  // Los eventos pasados no se ofrecen en el inicio: se ven en Eventos > Eventos pasados
  const proximos = events.filter((e) => !eventoFinalizado(e.date)).sort((a, b) => a.date.localeCompare(b.date));
  const featured = proximos[0];
  const rest = proximos.slice(1);

  if (!featured) return <div className="min-h-screen pt-32 px-10 font-display text-6xl" style={{ color: "#f29ebd" }}>Cargando eventos…</div>;

  return (
    <div className="min-h-screen" style={{ background: "#fff8f6", color: "#00522d" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10">
        {/* Portada tipografica */}
        <section className="pt-40 pb-16">
          <p className={`${etiqueta} mb-5`}>Entradas para lo que viene · Buenos Aires</p>
          <h1 className="font-display m-0" style={{ fontSize: "clamp(88px, 15.5vw, 230px)", lineHeight: 0.82, color: "#db3c8a" }}>
            Tu próxima<br />noche
          </h1>
          <p className="font-display mt-2 mb-0" style={{ fontSize: "clamp(56px, 9vw, 130px)", lineHeight: 0.82, color: "#f29ebd" }} aria-hidden="true">
            empieza acá
          </p>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-6 mt-14">
            <p className="m-0 text-xl leading-snug max-w-[46ch]">
              Recitales, fútbol, teatro y festivales. Elegís el sector, pagás y tus entradas aparecen al instante en tu cuenta, con su QR.
            </p>
            <button type="button" onClick={() => onNavigate("events")} className="bg-transparent border-0 cursor-pointer text-base font-bold hover:underline" style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}>
              Ver los {proximos.length} próximos eventos →
            </button>
          </div>
        </section>

        {/* Evento destacado: el mas cercano */}
        <section aria-labelledby="destacado" className="py-16 grid gap-16 items-end" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 520px), 1fr))" }}>
          <div>
            <p className={`${etiqueta} mb-4`}>Lo más cercano · {fechaLarga(featured.date)}</p>
            <h2 id="destacado" className="font-display m-0" style={{ fontSize: "clamp(64px, 8vw, 130px)", lineHeight: 0.85, color: "#db3c8a" }}>
              {featured.title}
            </h2>
            <p className="mt-8 mb-0 text-xl leading-snug max-w-[40ch]">{featured.artist}. {featured.description}</p>
            <div className="flex flex-wrap gap-2.5 mt-6">
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>{categoryLabel[featured.category]}</span>
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>{featured.venue} · {featured.time}</span>
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>★ {featured.rating} · {featured.reviewCount} reseñas</span>
            </div>
            <div className="flex flex-wrap items-center gap-7 mt-10">
              <button
                type="button"
                onClick={() => onNavigate("event-detail", featured.id)}
                className="border-0 cursor-pointer rounded-[10px] px-7 py-4 text-xl font-bold hover:opacity-90"
                style={{ background: "#db3c8a", color: "#fff8f6" }}
              >
                Entradas desde ${featured.price.toLocaleString("es-AR")}
              </button>
              <button type="button" onClick={() => onNavigate("event-detail", featured.id)} className="bg-transparent border-0 cursor-pointer text-base font-medium hover:underline" style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}>
                Ver detalle →
              </button>
            </div>
          </div>
          <img
            src={`https://images.unsplash.com/photo-${featured.imageId}?w=1200&h=900&fit=crop&auto=format`}
            alt={featured.title}
            className="w-full object-cover block"
            style={{ height: 560 }}
          />
        </section>

        {/* Cartelera */}
        <section aria-labelledby="titulo-proximos" className="pt-16 pb-28">
          <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
            <div>
              <p className={`${etiqueta} mb-4`}>Cartelera · {rest.length} eventos más</p>
              <h2 id="titulo-proximos" className="font-display m-0" style={{ fontSize: "clamp(72px, 8vw, 130px)", lineHeight: 0.82, color: "#db3c8a" }}>Próximos</h2>
            </div>
            <button type="button" onClick={() => onNavigate("events")} className="bg-transparent border-0 cursor-pointer text-base font-bold hover:underline" style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}>
              Buscar y filtrar eventos →
            </button>
          </div>
          <ListaEventos eventos={rest} onNavigate={onNavigate} />
        </section>

        {/* Arquitectura (presentacion del trabajo practico) */}
        <section aria-labelledby="titulo-servicios" className="pb-28">
          <p className={`${etiqueta} mb-4`}>Cómo está construida</p>
          <h2 id="titulo-servicios" className="font-display m-0 mb-10" style={{ fontSize: "clamp(56px, 6vw, 94px)", lineHeight: 0.85, color: "#f29ebd" }}>Ocho servicios</h2>
          <div className="grid gap-x-10 border-t-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", borderColor: "#fce5df" }}>
            {[
              { label: "ServicioUsuarios", desc: "Registro, perfiles y permisos" },
              { label: "ServicioProductos", desc: "Catálogo, stock y precios" },
              { label: "ServicioVentas", desc: "Carrito, checkout y órdenes" },
              { label: "ServicioPagos", desc: "Transacciones y facturas" },
              { label: "ServicioEnvios", desc: "Logística y seguimiento" },
              { label: "ServicioReseñas", desc: "Publicar y consultar reseñas" },
              { label: "ServicioDevoluciones", desc: "Solicitudes y reintegros" },
              { label: "ServicioNotificaciones", desc: "Alertas por mail, push, SMS" },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => onNavigate("servicios")}
                className="text-left py-5 bg-transparent border-0 cursor-pointer group"
                style={{ borderBottom: "2px solid #fce5df", color: "#00522d" }}
              >
                <span className="block text-lg font-bold group-hover:underline" style={{ textDecorationColor: "#db3c8a" }}>{s.label}</span>
                <span className="block text-base mt-1" style={{ color: "#2b6449" }}>{s.desc}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <footer style={{ borderTop: "2px solid #fce5df" }} className="overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-10 flex flex-wrap justify-between gap-5 text-sm">
          <span>Compra segura · Precio final calculado al pagar · Entradas con QR</span>
          <span>TicketPass · Trabajo práctico UADE · Grupo 8</span>
        </div>
        <p aria-hidden="true" className="font-display m-0 mt-8 px-5 md:px-10 whitespace-nowrap" style={{ fontSize: "clamp(90px, 19vw, 280px)", lineHeight: 0.8, color: "#fce5df", marginBottom: "-0.12em" }}>
          TicketPass
        </p>
      </footer>
    </div>
  );
}
