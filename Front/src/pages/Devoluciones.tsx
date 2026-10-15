import { useState } from "react";
import Logo from "../components/Logo";
import { IconoCambio, IconoDevolucion, IconoTarjeta, IconoVacio } from "../components/Iconos";
import type { Devolucion, Page } from "../types";
import { MY_TICKETS } from "../data";

interface Props {
  devoluciones: Devolucion[];
  onSolicitar: (usuarioId: string, ventaId: string, productoId: string, motivo: string) => void;
  onSetMetodo: (devolucionId: string, metodo: "creditos" | "reintegro" | "cambio") => void;
  onResolver: (devolucionId: string, motivo: string, accion: "aceptar" | "rechazar") => void;
  onNavigate: (page: Page) => void;
}

const MY_USER_ID = "u1";

const estadoStyle: Record<string, { label: string; color: string; bg: string }> = {
  pendiente: { label: "Pendiente", color: "var(--tp-accent)", bg: "color-mix(in srgb, var(--tp-accent) 15%, transparent)" },
  "en-revision": { label: "En revisión", color: "var(--tp-accent)", bg: "color-mix(in srgb, var(--tp-accent) 15%, transparent)" },
  aceptada: { label: "Aceptada", color: "var(--tp-text)", bg: "color-mix(in srgb, var(--tp-text) 15%, transparent)" },
  rechazada: { label: "Rechazada", color: "var(--tp-danger)", bg: "color-mix(in srgb, var(--tp-danger) 15%, transparent)" },
};

const metodosLabel: Record<string, string> = {
  creditos: "Créditos TicketPass",
  reintegro: "Reintegro del dinero",
  cambio: "Cambio de producto",
};

export default function Devoluciones({ devoluciones, onSolicitar, onSetMetodo, onResolver, onNavigate }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(MY_TICKETS[0]?.id || "");
  const [motivo, setMotivo] = useState("");
  const [motivoCustom, setMotivoCustom] = useState("");
  const [selectedDevId, setSelectedDevId] = useState<string | null>(null);
  const [showMetodoModal, setShowMetodoModal] = useState(false);
  const [showResolverModal, setShowResolverModal] = useState(false);
  const [resolverMotivo, setResolverMotivo] = useState("");

  const myTickets = MY_TICKETS.filter((t) => t.status === "activo" || t.status === "usado");
  const selectedTicket = myTickets.find((t) => t.id === selectedTicketId);

  function handleSolicitar() {
    if (!selectedTicket || !motivo) return;
    const finalMotivo = motivo === "otro" ? motivoCustom : motivo;
    if (!finalMotivo.trim()) return;
    onSolicitar(MY_USER_ID, selectedTicket.orderId, selectedTicket.eventId, finalMotivo);
    setShowForm(false);
    setMotivo("");
    setMotivoCustom("");
  }

  const selectedDev = devoluciones.find((d) => d.id === selectedDevId);

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)" }}>
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "var(--tp-accent)" }}>Tus solicitudes de reintegro</p>
            <h1 className="font-display" style={{ fontSize: "clamp(72px, 10vw, 160px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Devoluciones</h1>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-semibold text-sm hidden md:block"
            style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
          >
            + Nueva solicitud
          </button>
        </div>

        {/* New return form */}
        {showForm && (
          <div className="mb-8 p-6 rounded-2xl border animate-fade-in" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-accent)" }}>
            <h3 className="font-semibold text-[var(--tp-text)] mb-6">Nueva solicitud de devolución</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>Ticket / Evento</label>
                <select
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[var(--tp-text)]"
                  style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)" }}
                >
                  {myTickets.map((t) => (
                    <option key={t.id} value={t.id}>{t.eventTitle} — {t.section} — {t.orderId}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>Motivo de la devolución</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                  {[
                    "El evento fue cancelado",
                    "No puedo asistir",
                    "Error en la compra",
                    "Problemas con el pago",
                    "Otro",
                  ].map((m) => (
                    <button
                      key={m}
                      onClick={() => setMotivo(m === "Otro" ? "otro" : m)}
                      className="p-3 rounded-xl border text-sm text-left transition-all"
                      style={{
                        borderColor: motivo === (m === "Otro" ? "otro" : m) ? "var(--tp-accent)" : "var(--tp-line)",
                        background: motivo === (m === "Otro" ? "otro" : m) ? "color-mix(in srgb, var(--tp-accent) 10%, transparent)" : "var(--tp-bg)",
                        color: "var(--tp-text-2)",
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {motivo === "otro" && (
                  <textarea
                    value={motivoCustom}
                    onChange={(e) => setMotivoCustom(e.target.value)}
                    rows={2}
                    placeholder="Describí el motivo…"
                    className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)]"
                    style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)" }}
                  />
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={handleSolicitar} className="px-5 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                  Enviar solicitud
                </button>
                <button onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-xl text-sm" style={{ color: "var(--tp-text-2)" }}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Devolutions list */}
        <h2 className="font-semibold text-lg text-[var(--tp-text)] mb-4">Mis solicitudes</h2>
        {devoluciones.length === 0 ? (
          <div className="text-center py-16" style={{ color: "var(--tp-text-3)" }}>
            <IconoVacio><IconoDevolucion tamano={34} /></IconoVacio>
            <p className="text-lg text-[var(--tp-text)]">No tenés solicitudes de devolución</p>
            <p className="text-sm mt-2">Si necesitás devolver una entrada, usá el botón de arriba.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {devoluciones.map((d) => {
              const st = estadoStyle[d.estado];
              return (
                <div key={d.id} className="p-5 rounded-2xl border" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-[var(--tp-text)]">{d.productoNombre}</h3>
                      <p className="text-xs mt-1 font-mono" style={{ color: "var(--tp-text-3)" }}>{d.id} · {d.ventaId}</p>
                    </div>
                    <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
                      <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Motivo</p>
                      <p className="text-xs text-[var(--tp-text)] leading-snug">{d.motivo}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
                      <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Solicitado</p>
                      <p className="text-xs text-[var(--tp-text)]">{d.fechaSolicitud}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
                      <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Método</p>
                      <p className="text-xs text-[var(--tp-text)]">{d.metodo ? metodosLabel[d.metodo] : "Sin definir"}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "var(--tp-bg)" }}>
                      <p className="text-xs mb-1" style={{ color: "var(--tp-text-3)" }}>Resolución</p>
                      <p className="text-xs text-[var(--tp-text)]">{d.fechaResolucion || "Pendiente"}</p>
                    </div>
                  </div>

                  {d.motivoResolucion && (
                    <div className="px-4 py-3 rounded-xl mb-4 text-sm" style={{ background: d.estado === "aceptada" ? "color-mix(in srgb, var(--tp-text) 10%, transparent)" : "color-mix(in srgb, var(--tp-danger) 10%, transparent)", color: d.estado === "aceptada" ? "var(--tp-text)" : "var(--tp-danger)", border: `1px solid ${d.estado === "aceptada" ? "color-mix(in srgb, var(--tp-text) 19%, transparent)" : "color-mix(in srgb, var(--tp-danger) 19%, transparent)"}` }}>
                      {d.motivoResolucion}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {d.estado === "pendiente" && !d.metodo && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowMetodoModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "var(--tp-surface)", color: "var(--tp-text)", border: "1px solid color-mix(in srgb, var(--tp-accent) 30%, transparent)" }}
                      >
                        Elegir método de devolución
                      </button>
                    )}
                    {(d.estado === "pendiente" || d.estado === "en-revision") && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowResolverModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "var(--tp-surface)", color: "var(--tp-text)", border: "1px solid color-mix(in srgb, var(--tp-accent) 30%, transparent)" }}
                      >
                        Resolver (admin)
                      </button>
                    )}
                    <span className="px-4 py-2 rounded-xl text-xs" style={{ color: "var(--tp-text-3)" }}>
                      Estado: <span style={{ color: st.color }}>{d.estado}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Metodo modal */}
        {showMetodoModal && selectedDev && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "var(--tp-backdrop)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
              <h3 className="font-display mb-2" style={{ fontSize: 36, lineHeight: 0.88, color: "var(--tp-display)" }}>¿Cómo querés el reintegro?</h3>
              <p className="text-sm mb-6" style={{ color: "var(--tp-text-2)" }}>Elegí cómo querés recibir tu devolución</p>
              <div className="space-y-3 mb-6">
                {[
                  { id: "creditos", label: "Créditos TicketPass", desc: "Acreditación inmediata para usar en futuros eventos", icon: <Logo variante="icono" alto={20} /> },
                  { id: "reintegro", label: "Reintegro del dinero", desc: "Acreditación en tu tarjeta o cuenta en 5-10 días hábiles", icon: <IconoTarjeta /> },
                  { id: "cambio", label: "Cambio de producto", desc: "Cambio por otro evento o sector disponible", icon: <IconoCambio /> },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => { onSetMetodo(selectedDev.id, m.id as "creditos" | "reintegro" | "cambio"); setShowMetodoModal(false); }}
                    className="w-full p-4 rounded-xl border text-left transition-all hover:border-[var(--tp-accent)]"
                    style={{ borderColor: "var(--tp-line)", background: "var(--tp-bg)" }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center" style={{ background: "var(--tp-surface)", color: "var(--tp-accent)" }} aria-hidden="true">{m.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-[var(--tp-text)]">{m.label}</p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--tp-text-3)" }}>{m.desc}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={() => setShowMetodoModal(false)} className="w-full py-2 text-sm" style={{ color: "var(--tp-text-3)" }}>Cancelar</button>
            </div>
          </div>
        )}

        {/* Resolver modal */}
        {showResolverModal && selectedDev && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "var(--tp-backdrop)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
              <h3 className="font-display mb-2" style={{ fontSize: 36, lineHeight: 0.88, color: "var(--tp-display)" }}>Resolver solicitud (administrador)</h3>
              <p className="text-sm mb-4" style={{ color: "var(--tp-text-2)" }}>ID: <span className="font-mono" style={{ color: "var(--tp-accent)" }}>{selectedDev.id}</span></p>
              <textarea
                value={resolverMotivo}
                onChange={(e) => setResolverMotivo(e.target.value)}
                rows={3}
                placeholder="Motivo de la resolución…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)] mb-4"
                style={{ background: "var(--tp-bg)", border: "1px solid var(--tp-line)" }}
              />
              <div className="flex gap-3">
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "aceptar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "color-mix(in srgb, var(--tp-text) 20%, transparent)", color: "var(--tp-text)", border: "1px solid color-mix(in srgb, var(--tp-text) 30%, transparent)" }}
                >
                  ✓ Aceptar devolución
                </button>
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "rechazar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "color-mix(in srgb, var(--tp-danger) 20%, transparent)", color: "var(--tp-danger)", border: "1px solid color-mix(in srgb, var(--tp-danger) 30%, transparent)" }}
                >
                  ✗ Rechazar
                </button>
              </div>
              <button onClick={() => setShowResolverModal(false)} className="w-full py-2 text-sm mt-2" style={{ color: "var(--tp-text-3)" }}>Cancelar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
