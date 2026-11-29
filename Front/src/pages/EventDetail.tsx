import { useEffect, useState } from "react";
import { fetchAsientos, fetchEvent, listarResenas, type AsientoResponse, type Usuario, urlImagen } from "../api";
import { describirAsientos } from "../asientos";
import MapaAsientosModal from "../components/MapaAsientosModal";
import FormularioResena from "../components/resenas/FormularioResena";
import TarjetaResena from "../components/resenas/TarjetaResena";
import { enlaceMapa, recintoDe } from "../recintos";
import AvisoSituacion from "../components/AvisoSituacion";
import { SeccionGaleria, SeccionLineup } from "../components/ContenidoFestival";
import { eventoFinalizado } from "../fechas";
import type { CartItem, Event, Page, Review, Ticket } from "../types";

interface Props {
  eventId: string;
  onNavigate: (page: Page, id?: string) => void;
  onAddToCart: (item: CartItem) => void;
  cartItems: CartItem[];
  usuario: Usuario | null;
  tickets: Ticket[] | null;
  /** Admin o vista previa: se ve todo, pero no se compra ni se escriben reseñas. */
  soloLectura?: boolean;
}

/** Como se llama a quienes se presentan, segun el tipo de evento. */
const ETIQUETA_ARTISTAS: Record<string, string> = { festival: "Line-up", sports: "Partido", theater: "Elenco" };
const CATEGORIAS: Record<string, string> = { concert: "Concierto", sports: "Deporte", theater: "Teatro", festival: "Festival" };
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fechaLarga = (fecha: string) => { const d = new Date(`${fecha}T00:00:00`); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };

/** Un dato de la ficha: etiqueta chica arriba, valor abajo. */
function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="py-4" style={{ borderTop: "2px solid var(--tp-surface)" }}>
      <dt className="text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--tp-text-2)" }}>{etiqueta}</dt>
      <dd className="m-0 mt-1 text-lg" style={{ color: "var(--tp-text)" }}>{children}</dd>
    </div>
  );
}

/** Un tipo de entrada como lo usa la pantalla de compra. */
interface Seccion { id: string; label: string; precio: number; desc: string; numerado: boolean; disponibles: number }
const secciones = (e: Event): Seccion[] => e.sectores.map((s) => ({
  id: s.codigo, label: s.nombre, precio: s.precio, desc: s.descripcion ?? (s.numerado ? "Elegís tu asiento en el mapa" : ""), numerado: s.numerado, disponibles: s.disponibles,
}));

export default function EventDetail({ eventId, onNavigate, onAddToCart, cartItems, soloLectura = false, tickets }: Props) {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState("");
  const [seatMap, setSeatMap] = useState<AsientoResponse[]>([]);
  const [seatMapError, setSeatMapError] = useState("");
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [mapaAbierto, setMapaAbierto] = useState(false);
  const [qty, setQty] = useState(1);
  const [sinLogo, setSinLogo] = useState(false);
  const [tab, setTab] = useState<"info" | "resenas">("info");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [resenas, setResenas] = useState<Review[]>([]);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    setShowReviewForm(false);
    listarResenas(eventId).then(setResenas).catch(() => setResenas([]));
  }, [eventId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSeatMap([]);
    setSeatMapError("");
    setSelectedSeats([]);
    setMapaAbierto(false);
    fetchEvent(eventId)
      .then((e) => {
        if (cancelled) return;
        setEvent(e);
        // Arranca en el primer tipo de entrada que tenga lugar
        const lista = secciones(e);
        setSelectedSection((lista.find((s) => s.disponibles > 0) ?? lista[0])?.id ?? "");
        if (e.hasAssignedSeats) {
          fetchAsientos(eventId)
            .then((asientos) => {
              if (!cancelled) setSeatMap(asientos);
            })
            .catch(() => {
              if (!cancelled) setSeatMapError("No pudimos cargar la disponibilidad de asientos. Actualizá el evento para volver a intentarlo.");
            });
        }
        // De un evento pasado lo que interesa son las resenas
        if (eventoFinalizado(e.date)) setTab("resenas");
      })
      .catch(() => { if (!cancelled) setEvent(null); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [eventId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-[var(--tp-text)]">Cargando evento...</div>;

  if (!event) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--tp-bg)" }}>
      <div className="text-center">
        <p className="text-[var(--tp-text)] text-xl mb-4">Evento no encontrado</p>
        <button onClick={() => onNavigate("events")} style={{ color: "var(--tp-accent)" }}>← Volver a eventos</button>
      </div>
    </div>
  );

  const ev = event;
  const finalizado = eventoFinalizado(ev.date);
  // Suspendido o cancelado: se ve la ficha, pero no se vende
  const sinVenta = ev.situacion === "SUSPENDIDO" || ev.situacion === "CANCELADO";
  // Los tipos de entrada los define el admin; los numerados se compran asiento por asiento
  const availableSections = secciones(ev);
  const sec: Seccion = availableSections.find((s) => s.id === selectedSection) ?? availableSections[0]
    ?? { id: "", label: "Sin entradas", precio: ev.price, desc: "", numerado: false, disponibles: 0 };
  const agotado = sec.disponibles === 0;
  const effectiveQty = sec.numerado ? selectedSeats.length : qty;
  const ticketPrice = Math.round(sec.precio);
  const total = ticketPrice * effectiveQty;
  const eventReviews = resenas;
  const puedeResenar = !soloLectura
    && (tickets ?? []).some((ticket) => ticket.eventId === ev.id && ticket.estadoVenta === "CONFIRMADA")
    && !resenas.some((resena) => resena.esMia);
  const cartSeatIds = new Set(cartItems.filter((item) => item.eventId === ev.id).flatMap((item) => item.seats ?? []));
  const cantidadEnCarrito = cartItems
    .filter((item) => item.eventId === ev.id && item.sectionId === sec.id)
    .reduce((cantidad, item) => cantidad + item.quantity, 0);
  const sinAsientosElegidos = sec.numerado && selectedSeats.length === 0;
  // Hasta 8 por persona (contando lo que ya esta en el carrito) y nunca mas de lo que queda
  const maximoCompra = Math.max(0, Math.min(8 - cantidadEnCarrito, sec.disponibles));

  function handleAddToCart() {
    if ((sec.numerado && selectedSeats.length === 0) || agotado) return;
    onAddToCart({
      eventId: ev.id,
      title: ev.title,
      date: ev.date,
      venue: ev.venue,
      quantity: effectiveQty,
      price: ticketPrice,
      section: sec.label,
      sectionId: sec.id,
      seats: sec.numerado ? selectedSeats : undefined,
    });
    setSelectedSeats([]);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  }

  function toggleSeat(asiento: string) {
    setSelectedSeats((current) => {
      if (current.includes(asiento)) return current.filter((selected) => selected !== asiento);
      if (current.length >= maximoCompra) return current;
      return [...current, asiento].sort(); // "platea-baja-C-04": el orden alfabetico ya ordena por fila y numero
    });
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      {/* Portada: el titulo es la imagen principal */}
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-32 pb-14">
        <button
          type="button"
          onClick={() => onNavigate("events")}
          className="bg-transparent border-0 cursor-pointer text-base font-medium hover:underline mb-14"
          style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}
        >
          ← Todos los eventos
        </button>
        <p className="text-sm font-medium uppercase tracking-[0.08em] mb-5">
          {ev.situacion === "SUSPENDIDO" ? "Suspendido · fecha a confirmar" : ev.situacion === "CANCELADO" ? "Evento cancelado" : <>{finalizado ? "Evento finalizado" : ev.situacion === "REPROGRAMADO" ? "Reprogramado" : "Próximo evento"} · {ev.date} · {ev.time}</>}
        </p>
        {ev.logoUrl && !sinLogo && (
          <span className="inline-flex mb-6 rounded-[14px] px-4 py-2.5" style={{ background: "#fff" }}>
            <img src={ev.logoUrl} alt={`Logo de ${ev.title}`} onError={() => setSinLogo(true)} className="block h-16 sm:h-20 w-[220px] sm:w-[280px] max-w-[70vw] object-contain" />
          </span>
        )}
        <h1 className="font-display m-0" style={{ fontSize: "clamp(72px, 11vw, 180px)", lineHeight: 0.85, color: finalizado ? "var(--tp-accent-2)" : "var(--tp-display)" }}>
          {ev.title}
        </h1>
        <p className="font-display mt-3 mb-0" style={{ fontSize: "clamp(36px, 4.5vw, 64px)", lineHeight: 0.9, color: "var(--tp-echo)" }}>
          {ev.artist}
        </p>
        {ev.situacion && ev.situacion !== "NORMAL" && (
          <div className="mt-8 max-w-xl">
            <AvisoSituacion
              situacion={ev.situacion}
              motivo={ev.motivoSituacion}
              fecha={ev.date}
              hora={ev.time}
              fechaOriginal={ev.fechaOriginal}
              horaOriginal={ev.horaOriginal}
              detalle={ev.situacion === "SUSPENDIDO" ? "La venta se reabre cuando haya fecha nueva. Si ya tenés entradas, siguen siendo válidas."
                : ev.situacion === "CANCELADO" ? "Quienes compraron reciben el reintegro automáticamente." : "Las entradas compradas siguen siendo válidas para la nueva fecha."}
            />
          </div>
        )}
      </div>

      <img
        src={urlImagen(ev.imageId, 2000, 800)}
        alt={ev.title}
        className="w-full object-cover block"
        style={{ height: "clamp(260px, 34vw, 520px)", filter: finalizado ? "grayscale(0.6)" : undefined }}
      />

      <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-16 pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
          {/* Main content */}
          <div className="lg:col-span-2">
            <div className="mb-10 flex flex-wrap gap-2.5">
              {ev.tags.map((t) => (
                <span key={t} className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>{t}</span>
              ))}
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>{ev.venue}, {ev.city}</span>
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>★ {ev.rating} · {ev.reviewCount} reseñas</span>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 mb-8" style={{ borderBottom: "2px solid var(--tp-surface)" }}>
              {(["info", "resenas"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="py-3 text-lg font-bold relative bg-transparent border-0 cursor-pointer"
                  style={{ color: tab === t ? "var(--tp-accent)" : "var(--tp-text)" }}
                >
                  {t === "info" ? "Información" : `Reseñas (${eventReviews.length})`}
                  {tab === t && <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t" style={{ background: "var(--tp-accent)" }} />}
                </button>
              ))}
            </div>

            {tab === "info" ? (
              <div className="flex flex-col gap-16">
                {/* El evento */}
                <section aria-labelledby="titulo-sobre-evento">
                  <h2 id="titulo-sobre-evento" className="font-display m-0 mb-6" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" }}>El evento</h2>
                  <p className="text-2xl leading-snug m-0 mb-8 max-w-[40ch]">{ev.description}</p>
                  <dl className="m-0 grid gap-x-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))" }}>
                    <Dato etiqueta="Fecha">{fechaLarga(ev.date)}</Dato>
                    <Dato etiqueta="Hora">{ev.time} h</Dato>
                    <Dato etiqueta="Categoría">{CATEGORIAS[ev.category] ?? ev.category}</Dato>
                    <Dato etiqueta={ETIQUETA_ARTISTAS[ev.category] ?? "Artistas"}>{ev.artist}</Dato>
                    <Dato etiqueta="Ubicaciones">{availableSections.length > 0 && availableSections.every((s) => s.numerado) ? "Numeradas: elegís tu asiento en el mapa" : ev.hasAssignedSeats ? `Numeradas en ${availableSections.filter((s) => s.numerado).map((s) => s.label).join(" y ")}; el resto por sector` : "Por sector, sin numerar"}</Dato>
                    {ev.sitioOficial && (
                      <Dato etiqueta="Sitio oficial">
                        <a href={ev.sitioOficial} target="_blank" rel="noopener noreferrer" className="underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>
                          {ev.sitioOficial.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗<span className="sr-only"> (se abre en otra pestaña)</span>
                        </a>
                      </Dato>
                    )}
                    <Dato etiqueta="Entradas">{finalizado ? "Evento finalizado" : `Desde $${Math.round(Math.min(...availableSections.map((x) => x.precio))).toLocaleString("es-AR")} · ${ev.stock} disponibles`}</Dato>
                  </dl>
                </section>

                <SeccionLineup titulo={ev.title} logoUrl={ev.logoUrl} lineupUrl={ev.lineupUrl} lineup={ev.lineup} />
                <SeccionGaleria galeria={ev.galeria} />

                {/* El recinto */}
                {(() => {
                  const recinto = recintoDe(ev.venue, ev.city);
                  return (
                    <section aria-labelledby="titulo-recinto">
                      <h2 id="titulo-recinto" className="font-display m-0 mb-2" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" }}>El recinto</h2>
                      <p className="font-display m-0 mb-6" style={{ fontSize: 32, lineHeight: 0.95, color: "var(--tp-echo)" }}>{ev.venue}</p>
                      <div className="flex flex-wrap gap-2.5 mb-6">
                        <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>{recinto.tipo}</span>
                        {ev.hasAssignedSeats && <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "var(--tp-surface)" }}>Plateas numeradas</span>}
                      </div>
                      {recinto.descripcion && <p className="text-xl leading-snug m-0 mb-8 max-w-[46ch]">{recinto.descripcion}</p>}
                      <dl className="m-0 grid gap-x-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))" }}>
                        {recinto.direccion && <Dato etiqueta="Dirección">{recinto.direccion}</Dato>}
                        <Dato etiqueta="Zona">{recinto.zona}</Dato>
                        {recinto.capacidad && <Dato etiqueta="Capacidad">{recinto.capacidad}</Dato>}
                      </dl>
                      <a
                        href={enlaceMapa(ev.venue, recinto)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-6 text-base font-bold underline"
                        style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}
                      >
                        Ver en Google Maps ↗<span className="sr-only"> (se abre en otra pestaña)</span>
                      </a>
                    </section>
                  );
                })()}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm" style={{ color: "var(--tp-text-2)" }}>{eventReviews.length} {eventReviews.length === 1 ? "reseña" : "reseñas"}</p>
                  {puedeResenar && (
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(!showReviewForm)}
                      className="px-4 py-2 rounded-xl text-sm font-semibold cursor-pointer"
                      style={{ background: "var(--tp-surface)", color: "var(--tp-text)", border: "1px solid color-mix(in srgb, var(--tp-accent) 30%, transparent)" }}
                    >
                      + Escribir reseña
                    </button>
                  )}
                </div>

                {showReviewForm && (
                  <FormularioResena
                    eventoId={ev.id}
                    onCreada={(r) => { setResenas((prev) => [r, ...prev]); setShowReviewForm(false); }}
                    onCancelar={() => setShowReviewForm(false)}
                  />
                )}

                <div className="space-y-4">
                  {eventReviews.length === 0 ? (
                    <p className="text-center py-12" style={{ color: "var(--tp-text-2)" }}>Todavía no hay reseñas para este evento.</p>
                  ) : eventReviews.map((r) => (
                    <TarjetaResena
                      key={r.id}
                      resena={r}
                      puedeInteractuar={!soloLectura}
                      onActualizada={(act) => setResenas((prev) => prev.map((x) => (x.id === act.id ? act : x)))}
                      onEliminada={(id) => setResenas((prev) => prev.filter((x) => x.id !== id))}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ticket purchase sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border p-6" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
              {finalizado ? (
                <>
                  <span className="inline-block mb-4 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "var(--tp-surface)", color: "var(--tp-text)", border: "1px solid var(--tp-line)" }}>
                    Evento finalizado
                  </span>
                  <h3 className="font-display mb-3" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-accent-2)" }}>Este evento ya se realizó</h3>
                  <p className="text-sm mb-6" style={{ color: "var(--tp-text-2)" }}>
                    Fue el {ev.date} a las {ev.time}. Ya no hay entradas a la venta, pero podés leer lo que opinaron quienes fueron.
                  </p>
                  <button
                    onClick={() => setTab("resenas")}
                    className="w-full py-4 rounded-xl font-bold text-base mb-3"
                    style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
                  >
                    Ver reseñas
                  </button>
                  <button onClick={() => onNavigate("events")} className="w-full py-2 text-sm" style={{ color: "var(--tp-text-3)" }}>
                    ← Ver próximos eventos
                  </button>
                </>
              ) : (
              <>
              <h3 className="font-display mb-6" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" }}>Elegí tus entradas</h3>

              {/* Section selector */}
              <div className="mb-5">
                <p className="text-xs font-semibold mb-3" style={{ color: "var(--tp-text-2)" }}>Sector</p>
                <div className="space-y-2">
                  {availableSections.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        if (s.id !== selectedSection) { setSelectedSeats([]); setQty(1); }
                        setSelectedSection(s.id);
                      }}
                      aria-pressed={selectedSection === s.id}
                      className="w-full p-3 rounded-xl border text-left transition-all duration-200"
                      style={{
                        borderColor: selectedSection === s.id ? "var(--tp-accent)" : "var(--tp-line)",
                        background: selectedSection === s.id ? "var(--tp-bg)" : "var(--tp-bg)", borderWidth: 2,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[var(--tp-text)]">{s.label}</span>
                        <span className="text-sm font-bold" style={{ color: s.disponibles === 0 ? "var(--tp-text-3)" : "var(--tp-accent)", textDecoration: s.disponibles === 0 ? "line-through" : undefined }}>
                          ${Math.round(s.precio).toLocaleString("es-AR")}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: "var(--tp-text-3)" }}>
                        {s.disponibles === 0 ? "Agotado" : [s.desc, s.disponibles <= 20 && `¡Quedan ${s.disponibles}!`].filter(Boolean).join(" · ")}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Eventos con asientos: lo elegido, con opcion de volver al mapa */}
              {sec.numerado && selectedSeats.length > 0 && (
                <div className="mb-6 rounded-[20px] p-4" style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-line)" }}>
                  <p className="m-0 text-xs font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--tp-text-2)" }}>Asientos elegidos</p>
                  <p className="m-0 mt-1 text-base font-medium" style={{ color: "var(--tp-text)" }}>{describirAsientos(selectedSeats)}</p>
                  <button
                    type="button"
                    onClick={() => setMapaAbierto(true)}
                    className="mt-2 p-0 text-base font-bold cursor-pointer bg-transparent border-0 underline"
                    style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}
                  >
                    Cambiar asientos
                  </button>
                </div>
              )}

              {sec.numerado && mapaAbierto && (
                <MapaAsientosModal
                  evento={ev.title}
                  sector={sec.label}
                  precioUnitario={ticketPrice}
                  asientos={seatMap.filter((seat) => seat.sector === sec.id)}
                  cargando={seatMap.length === 0 && !seatMapError}
                  error={seatMapError}
                  seleccion={selectedSeats}
                  enCarrito={cartSeatIds}
                  maximo={maximoCompra}
                  onAlternar={toggleSeat}
                  onAgregar={() => { handleAddToCart(); setMapaAbierto(false); }}
                  onCerrar={() => setMapaAbierto(false)}
                />
              )}

              {/* Quantity */}
              {!sec.numerado && !agotado && (
              <div className="mb-6">
                <p className="text-xs font-semibold mb-3" style={{ color: "var(--tp-text-2)" }}>Cantidad</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)", color: "var(--tp-text-2)" }}
                  >
                    −
                  </button>
                  <span className="text-xl font-bold text-[var(--tp-text)] w-6 text-center">{qty}</span>
                  <button
                    onClick={() => setQty(Math.max(1, Math.min(maximoCompra, qty + 1)))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)", color: "var(--tp-text-2)" }}
                  >
                    +
                  </button>
                  <span className="text-xs ml-2" style={{ color: "var(--tp-text-3)" }}>{maximoCompra < 8 && maximoCompra === sec.disponibles ? `quedan ${sec.disponibles}` : "máx. 8 por persona"}</span>
                </div>
              </div>
              )}

              {/* Total */}
              <div className="mb-6 p-4 rounded-xl" style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)" }}>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "var(--tp-text-2)" }}>{effectiveQty}x {sec.label}</span>
                  <span className="text-[var(--tp-text)]">${(ticketPrice * effectiveQty).toLocaleString("es-AR")}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "var(--tp-text-2)" }}>Cargo por servicio</span>
                  <span className="text-[var(--tp-text)]">${Math.round(total * 0.08).toLocaleString("es-AR")}</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between" style={{ borderColor: "var(--tp-line)" }}>
                  <span className="font-semibold text-[var(--tp-text)]">Total</span>
                  <span className="font-bold text-lg" style={{ color: "var(--tp-accent)" }}>${Math.round(total * 1.08).toLocaleString("es-AR")}</span>
                </div>
              </div>

              {sinVenta ? (
                <p className="m-0 w-full py-4 rounded-xl text-center text-sm font-semibold" style={{ background: "var(--tp-bg)", border: "2px dashed var(--tp-line)", color: "var(--tp-text-2)" }}>
                  {ev.situacion === "SUSPENDIDO" ? "Venta pausada hasta tener fecha nueva" : "Evento cancelado: no hay venta"}
                </p>
              ) : agotado ? (
                <p className="m-0 w-full py-4 rounded-xl text-center text-sm font-semibold" style={{ background: "var(--tp-bg)", border: "2px dashed var(--tp-line)", color: "var(--tp-text-2)" }}>
                  {sec.label} está agotado: elegí otro tipo de entrada
                </p>
              ) : soloLectura ? (
                <p className="m-0 w-full py-4 rounded-xl text-center text-sm font-semibold" style={{ background: "var(--tp-bg)", border: "2px dashed var(--tp-line)", color: "var(--tp-text-2)" }}>
                  Vista previa: la compra está deshabilitada
                </p>
              ) : (
              <button
                onClick={sinAsientosElegidos ? () => setMapaAbierto(true) : handleAddToCart}
                className="w-full py-4 rounded-xl font-bold text-base transition-all duration-200 cursor-pointer"
                style={{
                  background: addedToCart ? "var(--tp-text)" : "var(--tp-accent)",
                  color: "var(--tp-bg)",
                }}
              >
                {addedToCart ? "✓ Agregado al carrito" : sinAsientosElegidos ? `Elegí tus asientos en ${sec.label}` : "Agregar al carrito"}
              </button>
              )}

              <p className="text-xs text-center mt-3" style={{ color: "var(--tp-text-3)" }}>
                Compra segura · Garantía de devolución
              </p>
              </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
