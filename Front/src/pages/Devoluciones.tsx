import { useState } from "react";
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
  pendiente: { label: "Pendiente", color: "#db3c8a", bg: "rgba(219,60,138,0.15)" },
  "en-revision": { label: "En revisión", color: "#db3c8a", bg: "rgba(219,60,138,0.15)" },
  aceptada: { label: "Aceptada", color: "#00522d", bg: "rgba(0,82,45,0.15)" },
  rechazada: { label: "Rechazada", color: "#b42318", bg: "rgba(180,35,24,0.15)" },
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
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#fff8f6" }}>
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "#db3c8a" }}>ServicioDevoluciones</p>
            <h1 className="font-display" style={{ fontSize: "clamp(72px, 10vw, 160px)", lineHeight: 0.88, color: "#db3c8a" }}>Devoluciones</h1>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-semibold text-sm hidden md:block"
            style={{ background: "#db3c8a", color: "#fff8f6" }}
          >
            + Nueva solicitud
          </button>
        </div>

        {/* API interface reference */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="p-5 rounded-2xl border" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "#db3c8a" }}>InterfazDevolucion — métodos</p>
            <div className="space-y-1.5 font-mono text-xs" style={{ color: "#2b6449" }}>
              {[
                "solicitarDevolucion(usuarioId, ventaId, productoId, motivo)",
                "metodoDevolucion(devolucionId, método)",
                "resolverDevolucion(devolucionId, motivo)",
                "consultarEstadoDevolucion(devolucionId)",
              ].map((m) => (
                <p key={m} className="leading-relaxed"><span style={{ color: "#db3c8a" }}>·</span> {m}</p>
              ))}
            </div>
          </div>
          <div className="p-5 rounded-2xl border" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "#2b6449" }}>Dependencias del servicio</p>
            <div className="space-y-2">
              {[
                { svc: "ServicioUsuarios", rel: "Valida identidad del solicitante" },
                { svc: "ServicioVentas", rel: "Verifica orden, fecha y estado" },
                { svc: "ServicioPagos", rel: "Gestiona reintegros y anulaciones" },
                { svc: "ServicioEnvios", rel: "Coordina retiro y etiqueta logística" },
              ].map((d) => (
                <div key={d.svc} className="flex items-start gap-2">
                  <span className="font-mono text-xs mt-0.5" style={{ color: "#db3c8a" }}>{d.svc}</span>
                  <span className="text-xs" style={{ color: "#4a7260" }}>→ {d.rel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* New return form */}
        {showForm && (
          <div className="mb-8 p-6 rounded-2xl border animate-fade-in" style={{ background: "#fce5df", borderColor: "#db3c8a" }}>
            <h3 className="font-semibold text-[#00522d] mb-6">solicitarDevolucion()</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#2b6449" }}>Ticket / Evento</label>
                <select
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[#00522d]"
                  style={{ background: "#fff8f6", border: "1px solid #f2c6ba" }}
                >
                  {myTickets.map((t) => (
                    <option key={t.id} value={t.id}>{t.eventTitle} — {t.section} — {t.orderId}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#2b6449" }}>Motivo de la devolución</label>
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
                        borderColor: motivo === (m === "Otro" ? "otro" : m) ? "#db3c8a" : "#f2c6ba",
                        background: motivo === (m === "Otro" ? "otro" : m) ? "rgba(219,60,138,0.1)" : "#fff8f6",
                        color: "#2b6449",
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
                    className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-[#00522d] placeholder-[#4a7260]"
                    style={{ background: "#fff8f6", border: "1px solid #f2c6ba" }}
                  />
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={handleSolicitar} className="px-5 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "#db3c8a", color: "#fff8f6" }}>
                  Enviar solicitud
                </button>
                <button onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-xl text-sm" style={{ color: "#2b6449" }}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Devolutions list */}
        <h2 className="font-semibold text-lg text-[#00522d] mb-4">Mis solicitudes</h2>
        {devoluciones.length === 0 ? (
          <div className="text-center py-16" style={{ color: "#4a7260" }}>
            <p className="text-4xl mb-4">↩️</p>
            <p className="text-lg text-[#00522d]">No tenés solicitudes de devolución</p>
            <p className="text-sm mt-2">Si necesitás devolver una entrada, usá el botón de arriba.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {devoluciones.map((d) => {
              const st = estadoStyle[d.estado];
              return (
                <div key={d.id} className="p-5 rounded-2xl border" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-[#00522d]">{d.productoNombre}</h3>
                      <p className="text-xs mt-1 font-mono" style={{ color: "#4a7260" }}>{d.id} · {d.ventaId}</p>
                    </div>
                    <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="p-3 rounded-xl" style={{ background: "#fff8f6" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a7260" }}>Motivo</p>
                      <p className="text-xs text-[#00522d] leading-snug">{d.motivo}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#fff8f6" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a7260" }}>Solicitado</p>
                      <p className="text-xs text-[#00522d]">{d.fechaSolicitud}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#fff8f6" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a7260" }}>Método</p>
                      <p className="text-xs text-[#00522d]">{d.metodo ? metodosLabel[d.metodo] : "Sin definir"}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#fff8f6" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a7260" }}>Resolución</p>
                      <p className="text-xs text-[#00522d]">{d.fechaResolucion || "Pendiente"}</p>
                    </div>
                  </div>

                  {d.motivoResolucion && (
                    <div className="px-4 py-3 rounded-xl mb-4 text-sm" style={{ background: d.estado === "aceptada" ? "rgba(0,82,45,0.1)" : "rgba(180,35,24,0.1)", color: d.estado === "aceptada" ? "#00522d" : "#b42318", border: `1px solid ${d.estado === "aceptada" ? "#00522d30" : "#b4231830"}` }}>
                      {d.motivoResolucion}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {d.estado === "pendiente" && !d.metodo && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowMetodoModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "rgba(219,60,138,0.2)", color: "#db3c8a", border: "1px solid rgba(219,60,138,0.3)" }}
                      >
                        Elegir método de devolución
                      </button>
                    )}
                    {(d.estado === "pendiente" || d.estado === "en-revision") && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowResolverModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "rgba(219,60,138,0.2)", color: "#db3c8a", border: "1px solid rgba(219,60,138,0.3)" }}
                      >
                        Resolver (admin)
                      </button>
                    )}
                    <span className="px-4 py-2 rounded-xl text-xs" style={{ color: "#4a7260" }}>
                      consultarEstado: <span style={{ color: st.color }}>{d.estado}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Metodo modal */}
        {showMetodoModal && selectedDev && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,82,45,0.35)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
              <h3 className="font-display mb-2" style={{ fontSize: 36, lineHeight: 0.88, color: "#db3c8a" }}>metodoDevolucion()</h3>
              <p className="text-sm mb-6" style={{ color: "#2b6449" }}>Elegí cómo querés recibir tu devolución</p>
              <div className="space-y-3 mb-6">
                {[
                  { id: "creditos", label: "Créditos TicketPass", desc: "Acreditación inmediata para usar en futuros eventos", icon: "⚡" },
                  { id: "reintegro", label: "Reintegro del dinero", desc: "Acreditación en tu tarjeta o cuenta en 5-10 días hábiles", icon: "💳" },
                  { id: "cambio", label: "Cambio de producto", desc: "Cambio por otro evento o sector disponible", icon: "🔄" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => { onSetMetodo(selectedDev.id, m.id as "creditos" | "reintegro" | "cambio"); setShowMetodoModal(false); }}
                    className="w-full p-4 rounded-xl border text-left transition-all hover:border-[#db3c8a]"
                    style={{ borderColor: "#f2c6ba", background: "#fff8f6" }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{m.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-[#00522d]">{m.label}</p>
                        <p className="text-xs mt-0.5" style={{ color: "#4a7260" }}>{m.desc}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={() => setShowMetodoModal(false)} className="w-full py-2 text-sm" style={{ color: "#4a7260" }}>Cancelar</button>
            </div>
          </div>
        )}

        {/* Resolver modal */}
        {showResolverModal && selectedDev && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,82,45,0.35)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "#fce5df", borderColor: "#f2c6ba" }}>
              <h3 className="font-display mb-2" style={{ fontSize: 36, lineHeight: 0.88, color: "#db3c8a" }}>resolverDevolucion() — Panel admin</h3>
              <p className="text-sm mb-4" style={{ color: "#2b6449" }}>ID: <span className="font-mono" style={{ color: "#db3c8a" }}>{selectedDev.id}</span></p>
              <textarea
                value={resolverMotivo}
                onChange={(e) => setResolverMotivo(e.target.value)}
                rows={3}
                placeholder="Motivo de la resolución…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-[#00522d] placeholder-[#4a7260] mb-4"
                style={{ background: "#fff8f6", border: "1px solid #f2c6ba" }}
              />
              <div className="flex gap-3">
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "aceptar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "rgba(0,82,45,0.2)", color: "#00522d", border: "1px solid rgba(0,82,45,0.3)" }}
                >
                  ✓ Aceptar devolución
                </button>
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "rechazar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "rgba(180,35,24,0.2)", color: "#b42318", border: "1px solid rgba(180,35,24,0.3)" }}
                >
                  ✗ Rechazar
                </button>
              </div>
              <button onClick={() => setShowResolverModal(false)} className="w-full py-2 text-sm mt-2" style={{ color: "#4a7260" }}>Cancelar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
