import { useState } from "react";
import type { Usuario } from "../api";
import type { Review, Page } from "../types";
import { EVENTS } from "../data";

interface Props {
  usuario: Usuario | null;
  reviews: Review[];
  onNavigate: (page: Page, id?: string) => void;
  onAddReview: (r: Omit<Review, "id" | "fecha" | "likes" | "reportada" | "valoraciones">) => void;
  onEditReview: (resenaId: string, usuarioId: string, comentario: string, rating: number) => void;
  onDeleteReview: (resenaId: string, usuarioId: string) => void;
  onReportReview: (resenaId: string, motivo: string) => void;
  onValorateReview: (usuarioId: string, resenaId: string, valor: "util" | "no-util") => void;
}


function Stars({ rating, interactive = false, onSet }: { rating: number; interactive?: boolean; onSet?: (r: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="flex gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} width="18" height="18" viewBox="0 0 20 20"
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

export default function Resenas({ usuario, reviews, onNavigate, onAddReview, onEditReview, onDeleteReview, onReportReview, onValorateReview }: Props) {
  const MY_USER_ID = usuario ? String(usuario.id) : "";
  const MI_NOMBRE = usuario?.nombre ?? "Usuario";
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [form, setForm] = useState({ productoId: "e1", ventaId: "ORD-2026-00821", comentario: "", rating: 5 });
  const [editForm, setEditForm] = useState({ comentario: "", rating: 5 });
  const [reportMotivo, setReportMotivo] = useState("");
  const [filterProduct, setFilterProduct] = useState("all");

  const filtered = filterProduct === "all" ? reviews : reviews.filter((r) => r.productoId === filterProduct);

  function handleCreate() {
    if (!form.comentario.trim()) return;
    onAddReview({ usuarioId: MY_USER_ID, usuarioNombre: MI_NOMBRE, productoId: form.productoId, ventaId: form.ventaId, comentario: form.comentario, rating: form.rating });
    setForm({ productoId: "e1", ventaId: "ORD-2026-00821", comentario: "", rating: 5 });
    setShowForm(false);
  }

  function handleEdit(r: Review) {
    setEditingId(r.id);
    setEditForm({ comentario: r.comentario, rating: r.rating });
  }

  function handleSaveEdit() {
    if (!editingId || !editForm.comentario.trim()) return;
    onEditReview(editingId, MY_USER_ID, editForm.comentario, editForm.rating);
    setEditingId(null);
  }

  function handleReport() {
    if (!reportingId || !reportMotivo.trim()) return;
    onReportReview(reportingId, reportMotivo);
    setReportingId(null);
    setReportMotivo("");
  }

  const ratingDist = [5, 4, 3, 2, 1].map((r) => ({
    rating: r,
    count: reviews.filter((rev) => rev.rating === r).length,
    pct: reviews.length ? Math.round((reviews.filter((rev) => rev.rating === r).length / reviews.length) * 100) : 0,
  }));
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#080810" }}>
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "#a855f7" }}>ServicioReseñas</p>
            <h1 className="font-display font-black text-4xl md:text-5xl text-white">Reseñas</h1>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-semibold text-sm hidden md:block"
            style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
          >
            + Nueva reseña
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="p-6 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
            <div className="flex items-center gap-6">
              <div>
                <p className="font-display font-black text-6xl text-white">{avgRating}</p>
                <Stars rating={parseFloat(avgRating as string) || 0} />
                <p className="text-xs mt-2" style={{ color: "#4a4a6a" }}>{reviews.length} reseñas en total</p>
              </div>
              <div className="flex-1 space-y-2">
                {ratingDist.map((d) => (
                  <div key={d.rating} className="flex items-center gap-2">
                    <span className="text-xs w-3 text-right" style={{ color: "#9090b0" }}>{d.rating}</span>
                    <div className="flex-1 h-1.5 rounded-full" style={{ background: "#1e1e32" }}>
                      <div className="h-1.5 rounded-full transition-all" style={{ width: `${d.pct}%`, background: "linear-gradient(90deg, #7c3aed, #a855f7)" }} />
                    </div>
                    <span className="text-xs w-6" style={{ color: "#4a4a6a" }}>{d.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* API interface reference */}
          <div className="p-6 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "#a855f7" }}>InterfazReseñas — métodos</p>
            <div className="space-y-1.5 font-mono text-xs" style={{ color: "#4a4a6a" }}>
              {[
                "crearResena(usuarioId, productoId, ventaId, comentario, rating)",
                "editarResena(resenaId, usuarioId, comentario, rating)",
                "eliminarResena(resenaId, usuarioId)",
                "listarReseñas(productoId)",
                "reportarReseñas(resenaId, motivo)",
                "valorarReseñas(usuarioId, resenaId, valoración)",
              ].map((m) => (
                <p key={m} className="leading-relaxed" style={{ color: "#9090b0" }}>
                  <span style={{ color: "#a855f7" }}>·</span> {m}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* New review form */}
        {showForm && (
          <div className="mb-8 p-6 rounded-2xl border animate-fade-in" style={{ background: "#13131f", borderColor: "#7c3aed" }}>
            <h3 className="font-semibold text-white mb-4">Nueva reseña — crearResena()</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#9090b0" }}>Evento (productoId)</label>
                <select
                  value={form.productoId}
                  onChange={(e) => setForm({ ...form, productoId: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none text-white"
                  style={{ background: "#080810", border: "1px solid #1e1e32" }}
                >
                  {EVENTS.map((ev) => <option key={ev.id} value={ev.id}>{ev.title}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#9090b0" }}>Calificación (rating)</label>
                <div className="flex items-center gap-3 h-12">
                  <Stars rating={form.rating} interactive onSet={(r) => setForm({ ...form, rating: r })} />
                  <span className="text-sm text-white">{form.rating}/5</span>
                </div>
              </div>
            </div>
            <div className="mb-4">
              <label className="text-xs font-semibold block mb-2" style={{ color: "#9090b0" }}>Comentario</label>
              <textarea
                value={form.comentario}
                onChange={(e) => setForm({ ...form, comentario: e.target.value })}
                rows={3}
                placeholder="Escribí tu experiencia…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-white placeholder-[#4a4a6a]"
                style={{ background: "#080810", border: "1px solid #1e1e32" }}
              />
            </div>
            <div className="flex gap-3">
              <button onClick={handleCreate} className="px-5 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
                Publicar reseña
              </button>
              <button onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-xl text-sm" style={{ color: "#9090b0" }}>
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Filter */}
        <div className="flex gap-2 flex-wrap mb-6">
          <button
            onClick={() => setFilterProduct("all")}
            className="px-4 py-2 rounded-full text-sm font-medium transition-all"
            style={{ background: filterProduct === "all" ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#13131f", color: filterProduct === "all" ? "#fff" : "#9090b0", border: "1px solid " + (filterProduct === "all" ? "transparent" : "#1e1e32") }}
          >
            Todas
          </button>
          {EVENTS.map((ev) => (
            <button
              key={ev.id}
              onClick={() => setFilterProduct(ev.id)}
              className="px-4 py-2 rounded-full text-sm font-medium transition-all truncate max-w-48"
              style={{ background: filterProduct === ev.id ? "linear-gradient(135deg, #7c3aed, #a855f7)" : "#13131f", color: filterProduct === ev.id ? "#fff" : "#9090b0", border: "1px solid " + (filterProduct === ev.id ? "transparent" : "#1e1e32") }}
            >
              {ev.title}
            </button>
          ))}
        </div>

        {/* Reviews list */}
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="text-center py-16" style={{ color: "#4a4a6a" }}>
              <p className="text-4xl mb-4">⭐</p>
              <p className="text-lg text-white">No hay reseñas todavía</p>
            </div>
          ) : filtered.map((r) => {
            const event = EVENTS.find((e) => e.id === r.productoId);
            const isEditing = editingId === r.id;
            const isReporting = reportingId === r.id;
            const isOwner = r.usuarioId === MY_USER_ID;
            const myVal = r.valoraciones.find((v) => v.usuarioId === MY_USER_ID);

            return (
              <div key={r.id} className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: r.reportada ? "#f43f5e40" : "#1e1e32" }}>
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
                    {r.usuarioNombre.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between flex-wrap gap-2 mb-1">
                      <div>
                        <span className="text-sm font-semibold text-white">{r.usuarioNombre}</span>
                        {isOwner && <span className="ml-2 px-1.5 py-0.5 rounded text-xs" style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7" }}>Tú</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Stars rating={r.rating} />
                        <span className="text-xs" style={{ color: "#4a4a6a" }}>{r.fecha}</span>
                      </div>
                    </div>
                    {event && (
                      <button onClick={() => onNavigate("event-detail", event.id)} className="text-xs mb-2 hover:underline" style={{ color: "#a855f7" }}>
                        {event.title}
                      </button>
                    )}

                    {isEditing ? (
                      <div className="mt-2">
                        <div className="flex items-center gap-3 mb-3">
                          <Stars rating={editForm.rating} interactive onSet={(r) => setEditForm({ ...editForm, rating: r })} />
                        </div>
                        <textarea
                          value={editForm.comentario}
                          onChange={(e) => setEditForm({ ...editForm, comentario: e.target.value })}
                          rows={3}
                          className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none text-white"
                          style={{ background: "#080810", border: "1px solid #1e1e32" }}
                        />
                        <div className="flex gap-2 mt-2">
                          <button onClick={handleSaveEdit} className="px-4 py-1.5 rounded-lg text-xs font-semibold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>Guardar</button>
                          <button onClick={() => setEditingId(null)} className="px-4 py-1.5 rounded-lg text-xs" style={{ color: "#9090b0" }}>Cancelar</button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm leading-relaxed" style={{ color: "#9090b0" }}>{r.comentario}</p>
                    )}

                    {isReporting && (
                      <div className="mt-3 p-3 rounded-xl" style={{ background: "#080810", border: "1px solid #f43f5e40" }}>
                        <p className="text-xs font-semibold mb-2" style={{ color: "#f43f5e" }}>Reportar reseña</p>
                        <select
                          value={reportMotivo}
                          onChange={(e) => setReportMotivo(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg text-sm outline-none text-white mb-2"
                          style={{ background: "#13131f", border: "1px solid #1e1e32" }}
                        >
                          <option value="">Seleccionar motivo…</option>
                          <option value="spam">Spam o publicidad</option>
                          <option value="falsa">Reseña falsa</option>
                          <option value="ofensivo">Contenido ofensivo</option>
                          <option value="irrelevante">Irrelevante</option>
                        </select>
                        <div className="flex gap-2">
                          <button onClick={handleReport} className="px-3 py-1 rounded-lg text-xs font-semibold" style={{ background: "#f43f5e", color: "#fff" }}>Enviar</button>
                          <button onClick={() => setReportingId(null)} className="text-xs" style={{ color: "#9090b0" }}>Cancelar</button>
                        </div>
                      </div>
                    )}

                    {r.reportada && <p className="text-xs mt-2 font-mono" style={{ color: "#f43f5e" }}>⚠ Esta reseña fue reportada</p>}

                    <div className="flex items-center gap-4 mt-3">
                      <button
                        onClick={() => onValorateReview(MY_USER_ID, r.id, "util")}
                        className="flex items-center gap-1.5 text-xs transition-colors"
                        style={{ color: myVal?.valor === "util" ? "#a855f7" : "#4a4a6a" }}
                      >
                        👍 Útil ({r.likes + r.valoraciones.filter((v) => v.valor === "util").length})
                      </button>
                      <button
                        onClick={() => onValorateReview(MY_USER_ID, r.id, "no-util")}
                        className="flex items-center gap-1.5 text-xs transition-colors"
                        style={{ color: myVal?.valor === "no-util" ? "#f43f5e" : "#4a4a6a" }}
                      >
                        👎 ({r.valoraciones.filter((v) => v.valor === "no-util").length})
                      </button>
                      {!isOwner && !isReporting && (
                        <button onClick={() => setReportingId(r.id)} className="text-xs transition-colors hover:text-rose-400 ml-auto" style={{ color: "#4a4a6a" }}>
                          Reportar
                        </button>
                      )}
                      {isOwner && !isEditing && (
                        <div className="ml-auto flex gap-3">
                          <button onClick={() => handleEdit(r)} className="text-xs" style={{ color: "#a855f7" }}>Editar</button>
                          <button onClick={() => onDeleteReview(r.id, MY_USER_ID)} className="text-xs" style={{ color: "#f43f5e" }}>Eliminar</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
