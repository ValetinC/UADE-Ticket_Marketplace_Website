import { useEffect, useState } from "react";
import { fetchEvent, type Usuario } from "../api";
import { eventoFinalizado } from "../fechas";
import type { CartItem, Event, Page, Review } from "../types";

interface Props {
  eventId: string;
  onNavigate: (page: Page, id?: string) => void;
  onAddToCart: (item: CartItem) => void;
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
          fill={s <= (interactive ? (hover || rating) : Math.round(rating)) ? "#db3c8a" : "#f2c6ba"}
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

export default function EventDetail({ eventId, onNavigate, onAddToCart, reviews, onAddReview, usuario }: Props) {
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSection, setSelectedSection] = useState(sections[0].id);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"info" | "resenas">("info");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [newRating, setNewRating] = useState(5);
  const [addedToCart, setAddedToCart] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchEvent(eventId)
      .then((e) => {
        setEvent(e);
        // De un evento pasado lo que interesa son las resenas
        if (eventoFinalizado(e.date)) setTab("resenas");
      })
      .catch(() => setEvent(null))
      .finally(() => setLoading(false));
  }, [eventId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center text-[#00522d]">Cargando evento...</div>;

  if (!event) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "#fff8f6" }}>
      <div className="text-center">
        <p className="text-[#00522d] text-xl mb-4">Evento no encontrado</p>
        <button onClick={() => onNavigate("events")} style={{ color: "#db3c8a" }}>← Volver a eventos</button>
      </div>
    </div>
  );

  const ev = event;
  const finalizado = eventoFinalizado(ev.date);
  const sec = sections.find((s) => s.id === selectedSection)!;
  const ticketPrice = Math.round(ev.price * sec.price);
  const total = ticketPrice * qty;
  const eventReviews = reviews.filter((r) => r.productoId === ev.id);

  function handleAddToCart() {
    onAddToCart({
      eventId: ev.id,
      title: ev.title,
      date: ev.date,
      venue: ev.venue,
      quantity: qty,
      price: ticketPrice,
      section: sec.label,
      sectionId: sec.id,
    });
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 2000);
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
    <div className="min-h-screen" style={{ background: "#fff8f6", color: "#00522d" }}>
      {/* Portada: el titulo es la imagen principal */}
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 pt-32 pb-14">
        <button
          type="button"
          onClick={() => onNavigate("events")}
          className="bg-transparent border-0 cursor-pointer text-base font-medium hover:underline mb-14"
          style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}
        >
          ← Todos los eventos
        </button>
        <p className="text-sm font-medium uppercase tracking-[0.08em] mb-5">
          {finalizado ? "Evento finalizado" : "Próximo evento"} · {ev.date} · {ev.time}
        </p>
        <h1 className="font-display m-0" style={{ fontSize: "clamp(72px, 11vw, 180px)", lineHeight: 0.85, color: finalizado ? "#e878b2" : "#db3c8a" }}>
          {ev.title}
        </h1>
        <p className="font-display mt-3 mb-0" style={{ fontSize: "clamp(36px, 4.5vw, 64px)", lineHeight: 0.9, color: "#f29ebd" }}>
          {ev.artist}
        </p>
      </div>

      <img
        src={`https://images.unsplash.com/photo-${ev.imageId}?w=2000&h=800&fit=crop&auto=format`}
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
                <span key={t} className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>{t}</span>
              ))}
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>{ev.venue}, {ev.city}</span>
              <span className="rounded-full px-4 py-1.5 text-[13px] font-medium" style={{ background: "#fce5df" }}>★ {ev.rating} · {ev.reviewCount} reseñas</span>
            </div>

            {/* Tabs */}
            <div className="flex gap-6 mb-8" style={{ borderBottom: "2px solid #fce5df" }}>
              {(["info", "resenas"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className="py-3 text-lg font-bold relative bg-transparent border-0 cursor-pointer"
                  style={{ color: tab === t ? "#db3c8a" : "#00522d" }}
                >
                  {t === "info" ? "Información" : `Reseñas (${eventReviews.length})`}
                  {tab === t && <div className="absolute bottom-0 left-0 right-0 h-0.5 rounded-t" style={{ background: "#db3c8a" }} />}
                </button>
              ))}
            </div>

            {tab === "info" ? (
              <div>
                <p className="text-2xl leading-snug mb-12 max-w-[40ch]">{ev.description}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[
                    { label: "Fecha", value: ev.date },
                    { label: "Hora", value: ev.time },
                    { label: "Disponibles", value: `${ev.stock} entradas` },
                    { label: "Ciudad", value: ev.city },
                  ].map((d) => (
                    <div key={d.label} className="p-4 rounded-xl" style={{ background: "#fce5df", border: "1px solid #f2c6ba" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a7260" }}>{d.label}</p>
                      <p className="text-sm font-semibold text-[#00522d]">{d.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-sm" style={{ color: "#2b6449" }}>{eventReviews.length} reseñas verificadas</p>
                  <button
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="px-4 py-2 rounded-xl text-sm font-semibold"
                    style={{ background: "rgba(219,60,138,0.2)", color: "#db3c8a", border: "1px solid rgba(219,60,138,0.3)" }}
                  >
                    + Escribir reseña
                  </button>
                </div>

                {showReviewForm && (
                  <div className="mb-6 p-5 rounded-2xl border animate-fade-in" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
                    <h4 className="font-semibold text-[#00522d] mb-4">Tu reseña</h4>
                    <div className="flex items-center gap-3 mb-4">
                      <Stars rating={newRating} interactive onSet={setNewRating} />
                      <span className="text-sm" style={{ color: "#2b6449" }}>{newRating}/5</span>
                    </div>
                    <textarea
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Compartí tu experiencia con este evento…"
                      rows={3}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-[#00522d] placeholder-[#4a7260]"
                      style={{ background: "#fff8f6", border: "1px solid #f2c6ba" }}
                    />
                    <div className="flex gap-3 mt-3">
                      <button onClick={handleSubmitReview} className="px-4 py-2 rounded-xl text-sm font-semibold" style={{ background: "#db3c8a", color: "#fff8f6" }}>
                        Publicar reseña
                      </button>
                      <button onClick={() => setShowReviewForm(false)} className="px-4 py-2 rounded-xl text-sm" style={{ color: "#2b6449" }}>
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-4">
                  {eventReviews.length === 0 ? (
                    <p className="text-center py-12" style={{ color: "#4a7260" }}>Todavía no hay reseñas para este evento.</p>
                  ) : eventReviews.map((r) => (
                    <div key={r.id} className="p-5 rounded-2xl border" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "#db3c8a", color: "#fff8f6" }}>
                            {r.usuarioNombre.charAt(0)}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-[#00522d]">{r.usuarioNombre}</p>
                            <p className="text-xs" style={{ color: "#4a7260" }}>{r.fecha}</p>
                          </div>
                        </div>
                        <Stars rating={r.rating} />
                      </div>
                      <p className="text-sm leading-relaxed" style={{ color: "#2b6449" }}>{r.comentario}</p>
                      <div className="flex items-center gap-4 mt-3">
                        <button className="flex items-center gap-1.5 text-xs transition-colors hover:text-[#00522d]" style={{ color: "#4a7260" }}>
                          👍 Útil ({r.likes})
                        </button>
                        <button className="text-xs transition-colors hover:text-[#b42318]" style={{ color: "#4a7260" }}>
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
            <div className="sticky top-24 rounded-2xl border p-6" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
              {finalizado ? (
                <>
                  <span className="inline-block mb-4 px-2 py-0.5 rounded-full text-xs font-semibold" style={{ background: "rgba(0,82,45,0.25)", color: "#2b6449" }}>
                    Evento finalizado
                  </span>
                  <h3 className="font-display mb-3" style={{ fontSize: 46, lineHeight: 0.9, color: "#e878b2" }}>Este evento ya se realizó</h3>
                  <p className="text-sm mb-6" style={{ color: "#2b6449" }}>
                    Fue el {ev.date} a las {ev.time}. Ya no hay entradas a la venta, pero podés leer lo que opinaron quienes fueron.
                  </p>
                  <button
                    onClick={() => setTab("resenas")}
                    className="w-full py-4 rounded-xl font-bold text-base mb-3"
                    style={{ background: "#db3c8a", color: "#fff8f6" }}
                  >
                    Ver reseñas
                  </button>
                  <button onClick={() => onNavigate("events")} className="w-full py-2 text-sm" style={{ color: "#4a7260" }}>
                    ← Ver próximos eventos
                  </button>
                </>
              ) : (
              <>
              <h3 className="font-display mb-6" style={{ fontSize: 46, lineHeight: 0.9, color: "#db3c8a" }}>Elegí tus entradas</h3>

              {/* Section selector */}
              <div className="mb-5">
                <p className="text-xs font-semibold mb-3" style={{ color: "#2b6449" }}>Sector</p>
                <div className="space-y-2">
                  {sections.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSection(s.id)}
                      className="w-full p-3 rounded-xl border text-left transition-all duration-200"
                      style={{
                        borderColor: selectedSection === s.id ? "#db3c8a" : "#f2c6ba",
                        background: selectedSection === s.id ? "rgba(219,60,138,0.1)" : "#fff8f6",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[#00522d]">{s.label}</span>
                        <span className="text-sm font-bold" style={{ color: "#db3c8a" }}>
                          ${Math.round(ev.price * s.price).toLocaleString("es-AR")}
                        </span>
                      </div>
                      <p className="text-xs mt-0.5" style={{ color: "#4a7260" }}>{s.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="mb-6">
                <p className="text-xs font-semibold mb-3" style={{ color: "#2b6449" }}>Cantidad</p>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "#fff8f6", border: "1px solid #f2c6ba", color: "#2b6449" }}
                  >
                    −
                  </button>
                  <span className="text-xl font-bold text-[#00522d] w-6 text-center">{qty}</span>
                  <button
                    onClick={() => setQty(Math.min(8, qty + 1))}
                    className="w-9 h-9 rounded-lg text-lg font-bold transition-colors"
                    style={{ background: "#fff8f6", border: "1px solid #f2c6ba", color: "#2b6449" }}
                  >
                    +
                  </button>
                  <span className="text-xs ml-2" style={{ color: "#4a7260" }}>máx. 8 por persona</span>
                </div>
              </div>

              {/* Total */}
              <div className="mb-6 p-4 rounded-xl" style={{ background: "#fff8f6", border: "1px solid #f2c6ba" }}>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "#2b6449" }}>{qty}x {sec.label}</span>
                  <span className="text-[#00522d]">${(ticketPrice * qty).toLocaleString("es-AR")}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span style={{ color: "#2b6449" }}>Cargo por servicio</span>
                  <span className="text-[#00522d]">${Math.round(total * 0.08).toLocaleString("es-AR")}</span>
                </div>
                <div className="border-t pt-2 mt-2 flex justify-between" style={{ borderColor: "#f2c6ba" }}>
                  <span className="font-semibold text-[#00522d]">Total</span>
                  <span className="font-bold text-lg" style={{ color: "#db3c8a" }}>${Math.round(total * 1.08).toLocaleString("es-AR")}</span>
                </div>
              </div>

              <button
                onClick={handleAddToCart}
                className="w-full py-4 rounded-xl font-bold text-base transition-all duration-200"
                style={{
                  background: addedToCart ? "#00522d" : "#db3c8a",
                  color: "#fff8f6",
                }}
              >
                {addedToCart ? "✓ Agregado al carrito" : "Agregar al carrito"}
              </button>

              <p className="text-xs text-center mt-3" style={{ color: "#4a7260" }}>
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
