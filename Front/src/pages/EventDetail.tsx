import { useEffect, useState } from "react";
import { fetchAsientos, fetchEvent, type AsientoResponse, type Usuario } from "../api";
import { eventoFinalizado } from "../fechas";
import type { CartItem, Event, Page, Review } from "../types";

interface Props {
  eventId: string;
  onNavigate: (page: Page, id?: string) => void;
  onAddToCart: (item: CartItem) => void;
  cartItems: CartItem[];
  reviews: Review[];
  onAddReview: (r: Omit<Review, "id" | "fecha" | "likes" | "reportada" | "valoraciones">) => void;
  usuario: Usuario | null;
}

const sections = [
  { id: "campo-vip", label: "Campo VIP", price: 1.4, desc: "Acceso al área exclusiva frente al escenario" },
  { id: "campo-general", label: "Campo General", price: 1.0, desc: "Área de campo con vista al escenario" },
  { id: "platea-baja", label: "Platea Baja", price: 1.2, desc: "Asientos numerados con excelente vista" },
  { id: "platea-alta", label: "Platea Alta", price: 0.8, desc: "Asientos numerados nivel superior" },
];

function Stars({ rating, interactive = false, onSet }: { rating: number; interactive?: boolean; onSet?: (r: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          width="18"
          height="18"
          viewBox="0 0 20 20"
          fill={s <= (interactive ? (hover || rating) : Math.round(rating)) ? "#f59e0b" : "#2a2a40"}
          className={interactive ? "cursor-pointer" : ""}
          onMouseEnter={() => interactive && setHover(s)}
          onMouseLeave={() => interactive && setHover(0)}
          onClick={() => interactive && onSet && onSet(s)}
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

export default function EventDetail({ eventId, onNavigate, onAddToCart, cartItems, reviews, onAddReview, usuario }: Props) {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState(sections[0].id);
  const [seatMap, setSeatMap] = useState<AsientoResponse[]>([]);
  const [seatMapError, setSeatMapError] = useState("");
  const [selectedSeats, setSelectedSeats] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"info" | "resenas">("info");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSeatMap([]);
    setSeatMapError("");
    setSelectedSeats([]);
    fetchEvent(eventId)
      .then((e) => {
        if (cancelled) return;
        setEvent(e);
        setSelectedSection(e.hasAssignedSeats ? "platea-baja" : sections[0].id);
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

  if (loading) return <div className="min-h-screen flex items-center justify-center text-white">Cargando evento...</div>;

  if (!event) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#080810" }}>
      <div className="text-center">
        <p className="text-white text-xl mb-4">Evento no encontrado</p>
        <button onClick={() => onNavigate("events")} style={{ color: "#a855f7" }}>← Volver a eventos</button>
      </div>
    </div>
  );

  const ev = event;
  const finalizado = eventoFinalizado(ev.date);
  const availableSections = ev.hasAssignedSeats
    ? sections.filter((s) => s.id === "platea-baja" || s.id === "platea-alta")
    : sections;
  const sec = availableSections.find((s) => s.id === selectedSection) ?? availableSections[0];
  const effectiveQty = ev.hasAssignedSeats ? selectedSeats.length : qty;
  const ticketPrice = Math.round(ev.price * sec.price);
  const total = ticketPrice * effectiveQty;
  const eventReviews = reviews.filter((r) => r.productoId === ev.id);
  const cartSeatIds = new Set(cartItems.filter((item) => item.eventId === ev.id).flatMap((item) => item.seats ?? []));
  const cantidadEnCarrito = cartItems
    .filter((item) => item.eventId === ev.id && item.sectionId === sec.id)
    .reduce((cantidad, item) => cantidad + item.quantity, 0);

  function handleAddToCart() {
    if (ev.hasAssignedSeats && selectedSeats.length === 0) return;
    onAddToCart({
      eventId: ev.id,
      title: ev.title,
      date: ev.date,
      venue: ev.venue,
      quantity: effectiveQty,
      price: ticketPrice,
      section: sec.label,
      sectionId: sec.id,
      seats: ev.hasAssignedSeats ? selectedSeats : undefined,
    });
    setSelectedSeats([]);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
  }

  function toggleSeat(asiento: string) {
    setSelectedSeats((current) => {
      if (current.includes(asiento)) return current.filter((selected) => selected !== asiento);
      if (current.length >= Math.max(0, 8 - cantidadEnCarrito)) return current;
      return [...current, asiento];
    });
  }

  function handleSubmitReview() {
    if (!newComment.trim()) return;
    onAddReview({
      usuarioId: usuario ? String(usuario.id) : "anonimo",
      usuarioNombre: usuario?.nombre ?? "Usuario",
      productoId: ev.id,
      ventaId: "ORD-2026-00821",
      comentario: newComment,
      rating: newRating,
    });
    setNewComment("");
    setNewRating(5);
    setShowReviewForm(false);
  }

  return (
    <div className="min-h-screen pt-16" style={{ background: "#080810" }}>
      {/* Hero image */}
      <div className="relative h-72 md:h-96 overflow-hidden" style={{ background: "#0f0f1a" }}>
        <img
          src={`https://images.unsplash.com/photo-${ev.imageId}?w=1400&h=600&fit=crop&auto=format`}
          alt={ev.title}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to top, #080810 20%, rgba(8,8,16,0.4) 80%)" }} />
        <button
          onClick={() => onNavigate("events")}
          className="absolute top-6 left-4 md:left-8 flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg"
          style={{ background: "rgba(8,8,16,0.7)", color: "#9090b0", border: "1px solid #1e1e32" }}
        >
          ← Eventos
        </button>
      </div>

      <div className="max-w-7xl mx-auto px-4 -mt-20 relative">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2">
            <div className="mb-6">
              <div className="flex flex-wrap gap-2 mb-4">
                {ev.tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.3)" }}>{t}</span>
                ))}
              </div>
              <h1 className="font-display font-black text-4xl md:text-5xl text-white mb-2">{ev.title}</h1>
              <p className="text-xl mb-4" style={{ color: "#c4b5fd" }}>{ev.artist}</p>
              <div className="flex flex-wrap gap-6 text-sm" style={{ color: "#9090b0" }}>
                <span className="flex items-center gap-1">
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" /></svg>
                  {ev.venue}, {ev.city}
                </span>
                <span className="flex items-center gap-1">
                  <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" /></svg>
                  {ev.date} · {ev.time}
                </span>
                <span className="flex items-center gap-1 font-semibold" style={{ color: "#f59e0b" }}>
                  ★ {ev.rating} <span style={{ color: "#4a4a6a" }}>({ev.reviewCount} reseñas)</span>
                </span>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-0 mb-6 border-b" style={{ borderColor: "#1e1e32" }}>
              {(["info", "resenas"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="px-5 py-3 text-sm font-medium transition-colors relative"
                  style={{ color: tab === t ? "#a855f7" : "#4a4a6a" }}
                >
                  {t === "info" ? "Información" : `Reseñas (${eventReviews.length})`}
                  {tab === t && <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t" style={{ background: "#a855f7" }} />}
                </button>
              ))}
            </div>

            {tab === "info" ? (
              <div>
                <p className="text-base leading-relaxed mb-8" style={{ color: "#9090b0" }}>{ev.description}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Fecha", value: ev.date },
                    { label: "Hora", value: ev.time },
                    { label: "Disponibles", value: `${ev.stock} entradas` },
                    { label: "Ciudad", value: ev.city },
                  ].map((d) => (
                    <div key={d.label} className="p-4 rounded-xl" style={{ background: "#13131f", border: "1px solid #1e1e32" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>{d.label}</p>
                      <p className="text-sm font-semibold text-white">{d.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm" style={{ color: "#9090b0" }}>{eventReviews.length} reseñas verificadas</p>
                  <button
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold"
                    style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.3)" }}
                  >
                    + Escribir reseña
                  </button>
                </div>

                {showReviewForm && (
                  <div className="mb-6 p-5 rounded-2xl border animate-fade-in" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
                    <h4 className="font-semibold text-white mb-4">Tu reseña</h4>
                    <div className="flex items-center gap-3 mb-4">
                      <Stars rating={newRating} interactive onSet={setNewRating} />
                      <span className="text-sm" style={{ color: "#9090b0" }}>{newRating}/5</span>
                    </div>
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Compartí tu experiencia con este evento…"
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-white placeholder-[#4a4a6a]"
                      style={{ background: "#080810", border: "1px solid #1e1e32" }}
                    />
                    <div className="flex gap-3 mt-3">
                      <button onClick={handleSubmitReview} className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
                        Publicar reseña
                      </button>
                      <button onClick={() => setShowReviewForm(false)} className="px-4 py-2 rounded-xl text-sm" style={{ color: "#9090b0" }}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {eventReviews.length === 0 ? (
                    <p className="text-center py-12" style={{ color: "#4a4a6a" }}>Todavía no hay reseñas para este evento.</p>
                  ) : eventReviews.map((r) => (
                    <div key={r.id} className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
                            {r.usuarioNombre.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-white">{r.usuarioNombre}</p>
                            <p className="text-xs" style={{ color: "#4a4a6a" }}>{r.fecha}</p>
                          </div>
                        </div>
                        <Stars rating={r.rating} />
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: "#9090b0" }}>{r.comentario}</p>
                      <div className="flex items-center gap-4 mt-3">
                        <button className="flex items-center gap-1.5 text-xs transition-colors hover:text-white" style={{ color: "#4a4a6a" }}>
                          👍 Útil ({r.likes})
                        </button>
                        <button className="text-xs transition-colors hover:text-rose-400" style={{ color: "#4a4a6a" }}>
                          Reportar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Ticket purchase sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-24 rounded-2xl border p-6" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
              {finalizado ? (
                <>
                  <span className="inline-block mb-4 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "rgba(74,74,106,0.25)", color: "#9090b0" }}>
                    Evento finalizado
                  </span>
                  <h3 className="font-display font-bold text-xl text-white mb-3">Este evento ya se realizó</h3>
                  <p className="text-sm mb-6" style={{ color: "#9090b0" }}>
                    Fue el {ev.date} a las {ev.time}. Ya no hay entradas a la venta, pero podés leer lo que opinaron quienes fueron.
                  </p>
                  <button
                    onClick={() => setTab("resenas")}
                    className="w-full py-4 rounded-xl font-bold text-base mb-3"
                    style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
                  >
                    Ver reseñas
                  </button>
                  <button onClick={() => onNavigate("events")} className="w-full py-2 text-sm" style={{ color: "#4a4a6a" }}>
                    ← Ver próximos eventos
                  </button>
                </>
              ) : (
              <>
              <h3 className="font-display font-bold text-xl text-white mb-6">Elegí tus entradas</h3>

              {/* Section selector */}
              <div className="mb-5">
                <p className="text-xs font-semibold mb-3" style={{ color: "#9090b0" }}>Sector</p>
                <div className="space-y-2">
                  {availableSections.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => {
                        setSelectedSection(s.id);
                        setSelectedSeats([]);
                      }}
                      className="w-full p-3 rounded-xl border text-left transition-all duration-200"
                      style={{
                        borderColor: selectedSection === s.id ? "#7c3aed" : "#1e1e32",
                        background: selectedSection === s.id ? "rgba(124,58,237,0.1)" : "#080810",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-white">{s.label}</span>
                        <span className="text-sm font-bold" style={{ color: "#a855f7" }}>
                          ${Math.round(ev.price * s.price).toLocaleString("es-AR")}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: "#4a4a6a" }}>{s.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {ev.hasAssignedSeats && (
                <div className="mb-6 rounded-xl border p-4" style={{ background: "#080810", borderColor: "#1e1e32" }}>
                  <div className="mx-auto mb-5 max-w-xs rounded-t-[50%] border-t-4 py-2 text-center text-xs font-bold tracking-[0.25em]" style={{ borderColor: "#a855f7", color: "#c4b5fd", background: "linear-gradient(180deg, rgba(124,58,237,0.2), transparent)" }}>
                    ESCENARIO
                  </div>
                  {seatMapError ? (
                    <p role="alert" className="py-4 text-center text-sm" style={{ color: "#fb7185" }}>{seatMapError}</p>
                  ) : seatMap.length === 0 ? (
                    <p className="py-4 text-center text-sm" style={{ color: "#9090b0" }}>Cargando mapa de asientos...</p>
                  ) : (
                    <div className="space-y-2 overflow-x-auto">
                      {[...new Set(seatMap.filter((seat) => seat.sector === sec.id).map((seat) => seat.fila))].map((fila) => (
                        <div key={fila} className="flex min-w-max items-center justify-center gap-1.5">
                          <span className="w-5 text-xs font-semibold" style={{ color: "#9090b0" }}>{fila}</span>
                          {seatMap.filter((seat) => seat.sector === sec.id && seat.fila === fila).map((seat) => {
                            const selected = selectedSeats.includes(seat.id);
                            const alreadyInCart = cartSeatIds.has(seat.id);
                            const disabled = !seat.disponible || alreadyInCart;
                            return (
                              <button
                                key={seat.id}
                                type="button"
                                disabled={disabled}
                                aria-label={`${seat.disponible ? `Fila ${fila}, asiento ${seat.numero}` : `Fila ${fila}, asiento ${seat.numero}, ocupado`}${alreadyInCart ? ", en el carrito" : ""}`}
                                aria-pressed={selected}
                                title={alreadyInCart ? "Ya está en tu carrito" : `Fila ${fila} · Asiento ${seat.numero}`}
                                onClick={() => toggleSeat(seat.id)}
                                className="h-8 w-8 rounded-md text-[10px] font-semibold transition-colors disabled:cursor-not-allowed"
                                style={{
                                  background: selected ? "#7c3aed" : disabled ? "#272735" : "#13131f",
                                  border: `1px solid ${selected ? "#a855f7" : disabled ? "#353544" : "#4a4a6a"}`,
                                  color: disabled && !selected ? "#666677" : "#fff",
                                }}
                              >
                                {seat.numero}
                              </button>
                            );
                          })}
                          <span className="w-5 text-xs font-semibold" style={{ color: "#9090b0" }}>{fila}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[10px]" style={{ color: "#9090b0" }}>
                    <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border" style={{ background: "#13131f", borderColor: "#4a4a6a" }} />Disponible</span>
                    <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border" style={{ background: "#7c3aed", borderColor: "#a855f7" }} />Seleccionado</span>
                    <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded-sm border" style={{ background: "#272735", borderColor: "#353544" }} />Ocupado / en carrito</span>
                  </div>
                  <p className="mt-3 text-center text-xs" style={{ color: "#c4b5fd" }}>
                    {selectedSeats.length ? `${selectedSeats.length} asiento${selectedSeats.length === 1 ? "" : "s"} seleccionado${selectedSeats.length === 1 ? "" : "s"}` : "Seleccioná hasta 8 asientos en el mapa."}
                  </p>
                </div>
              )}

              {/* Quantity */}
              {!ev.hasAssignedSeats && <div className="mb-6">
                <p className="text-xs font-semibold mb-3" style={{ color: "#9090b0" }}>Cantidad</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "#080810", border: "1px solid #1e1e32", color: "#9090b0" }}
                  >
                    −
                  </button>
                  <span className="text-xl font-bold text-white w-6 text-center">{qty}</span>
                  <button
                    onClick={() => setQty(Math.min(8, qty + 1))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "#080810", border: "1px solid #1e1e32", color: "#9090b0" }}
                  >
                    +
                  </button>
                  <span className="text-xs ml-2" style={{ color: "#4a4a6a" }}>máx. 8 por persona</span>
                </div>
              </div>}

              {/* Total */}
              <div className="mb-6 p-4 rounded-xl" style={{ background: "#080810", border: "1px solid #1e1e32" }}>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "#9090b0" }}>{effectiveQty}x {sec.label}</span>
                  <span className="text-white">${(ticketPrice * effectiveQty).toLocaleString("es-AR")}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "#9090b0" }}>Cargo por servicio</span>
                  <span className="text-white">${Math.round(total * 0.08).toLocaleString("es-AR")}</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between" style={{ borderColor: "#1e1e32" }}>
                  <span className="font-semibold text-white">Total</span>
                  <span className="font-bold text-lg" style={{ color: "#a855f7" }}>${Math.round(total * 1.08).toLocaleString("es-AR")}</span>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={ev.hasAssignedSeats && (selectedSeats.length === 0 || seatMap.length === 0 || Boolean(seatMapError))}
                className="w-full py-4 rounded-xl font-bold text-base transition-all duration-200"
                style={{
                  background: addedToCart ? "#10b981" : ev.hasAssignedSeats && selectedSeats.length === 0 ? "#353544" : "linear-gradient(135deg, #7c3aed, #a855f7)",
                  color: "#fff",
                }}
              >
                {addedToCart ? "✓ Agregado al carrito" : ev.hasAssignedSeats && selectedSeats.length === 0 ? "Elegí tus asientos" : "Agregar al carrito"}
              </button>

              <p className="text-xs text-center mt-3" style={{ color: "#4a4a6a" }}>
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
