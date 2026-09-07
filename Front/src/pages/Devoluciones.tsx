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
  pendiente: { label: "Pendiente", color: "#f59e0b", bg: "rgba(245,158,11,0.15)" },
  "en-revision": { label: "En revisión", color: "#a855f7", bg: "rgba(168,85,247,0.15)" },
  aceptada: { label: "Aceptada", color: "#10b981", bg: "rgba(16,185,129,0.15)" },
  rechazada: { label: "Rechazada", color: "#f43f5e", bg: "rgba(244,63,94,0.15)" },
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
    <div className="min-h-screen pt-24 pb-20" style={{ background: "#080810" }}>
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-start justify-between mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "#a855f7" }}>ServicioDevoluciones</p>
            <h1 className="font-display font-black text-4xl md:text-5xl text-white">Devoluciones</h1>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-5 py-3 rounded-xl font-semibold text-sm hidden md:block"
            style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}
          >
            + Nueva solicitud
          </button>
        </div>

        {/* API interface reference */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "#a855f7" }}>InterfazDevolucion — métodos</p>
            <div className="space-y-1.5 font-mono text-xs" style={{ color: "#9090b0" }}>
              {[
                "solicitarDevolucion(usuarioId, ventaId, productoId, motivo)",
                "metodoDevolucion(devolucionId, método)",
                "resolverDevolucion(devolucionId, motivo)",
                "consultarEstadoDevolucion(devolucionId)",
              ].map((m) => (
                <p key={m} className="leading-relaxed"><span style={{ color: "#a855f7" }}>·</span> {m}</p>
              ))}
            </div>
          </div>
          <div className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "#9090b0" }}>Dependencias del servicio</p>
            <div className="space-y-2">
              {[
                { svc: "ServicioUsuarios", rel: "Valida identidad del solicitante" },
                { svc: "ServicioVentas", rel: "Verifica orden, fecha y estado" },
                { svc: "ServicioPagos", rel: "Gestiona reintegros y anulaciones" },
                { svc: "ServicioEnvios", rel: "Coordina retiro y etiqueta logística" },
              ].map((d) => (
                <div key={d.svc} className="flex items-start gap-2">
                  <span className="font-mono text-xs mt-0.5" style={{ color: "#a855f7" }}>{d.svc}</span>
                  <span className="text-xs" style={{ color: "#4a4a6a" }}>→ {d.rel}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* New return form */}
        {showForm && (
          <div className="mb-8 p-6 rounded-2xl border animate-fade-in" style={{ background: "#13131f", borderColor: "#7c3aed" }}>
            <h3 className="font-semibold text-white mb-6">solicitarDevolucion()</h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#9090b0" }}>Ticket / Evento</label>
                <select
                  value={selectedTicketId}
                  onChange={(e) => setSelectedTicketId(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none text-white"
                  style={{ background: "#080810", border: "1px solid #1e1e32" }}
                >
                  {myTickets.map((t) => (
                    <option key={t.id} value={t.id}>{t.eventTitle} — {t.section} — {t.orderId}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold block mb-2" style={{ color: "#9090b0" }}>Motivo de la devolución</label>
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
                        borderColor: motivo === (m === "Otro" ? "otro" : m) ? "#7c3aed" : "#1e1e32",
                        background: motivo === (m === "Otro" ? "otro" : m) ? "rgba(124,58,237,0.1)" : "#080810",
                        color: "#9090b0",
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
                    className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-white placeholder-[#4a4a6a]"
                    style={{ background: "#080810", border: "1px solid #1e1e32" }}
                  />
                )}
              </div>
              <div className="flex gap-3">
                <button onClick={handleSolicitar} className="px-5 py-2.5 rounded-xl text-sm font-semibold" style={{ background: "linear-gradient(135deg, #7c3aed, #a855f7)", color: "#fff" }}>
                  Enviar solicitud
                </button>
                <button onClick={() => setShowForm(false)} className="px-5 py-2.5 rounded-xl text-sm" style={{ color: "#9090b0" }}>
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Devolutions list */}
        <h2 className="font-semibold text-lg text-white mb-4">Mis solicitudes</h2>
        {devoluciones.length === 0 ? (
          <div className="text-center py-16" style={{ color: "#4a4a6a" }}>
            <p className="text-4xl mb-4">↩️</p>
            <p className="text-lg text-white">No tenés solicitudes de devolución</p>
            <p className="text-sm mt-2">Si necesitás devolver una entrada, usá el botón de arriba.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {devoluciones.map((d) => {
              const st = estadoStyle[d.estado];
              return (
                <div key={d.id} className="p-5 rounded-2xl border" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-white">{d.productoNombre}</h3>
                      <p className="text-xs mt-1 font-mono" style={{ color: "#4a4a6a" }}>{d.id} · {d.ventaId}</p>
                    </div>
                    <span className="px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-3" style={{ background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Motivo</p>
                      <p className="text-xs text-white leading-snug">{d.motivo}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Solicitado</p>
                      <p className="text-xs text-white">{d.fechaSolicitud}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Método</p>
                      <p className="text-xs text-white">{d.metodo ? metodosLabel[d.metodo] : "Sin definir"}</p>
                    </div>
                    <div className="p-3 rounded-xl" style={{ background: "#080810" }}>
                      <p className="text-xs mb-1" style={{ color: "#4a4a6a" }}>Resolución</p>
                      <p className="text-xs text-white">{d.fechaResolucion || "Pendiente"}</p>
                    </div>
                  </div>

                  {d.motivoResolucion && (
                    <div className="px-4 py-3 rounded-xl mb-4 text-sm" style={{ background: d.estado === "aceptada" ? "rgba(16,185,129,0.1)" : "rgba(244,63,94,0.1)", color: d.estado === "aceptada" ? "#10b981" : "#f43f5e", border: `1px solid ${d.estado === "aceptada" ? "#10b98130" : "#f43f5e30"}` }}>
                      {d.motivoResolucion}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap gap-2">
                    {d.estado === "pendiente" && !d.metodo && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowMetodoModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "rgba(124,58,237,0.2)", color: "#a855f7", border: "1px solid rgba(168,85,247,0.3)" }}
                      >
                        Elegir método de devolución
                      </button>
                    )}
                    {(d.estado === "pendiente" || d.estado === "en-revision") && (
                      <button
                        onClick={() => { setSelectedDevId(d.id); setShowResolverModal(true); }}
                        className="px-4 py-2 rounded-xl text-xs font-semibold"
                        style={{ background: "rgba(245,158,11,0.2)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.3)" }}
                      >
                        Resolver (admin)
                      </button>
                    )}
                    <span className="px-4 py-2 rounded-xl text-xs" style={{ color: "#4a4a6a" }}>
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
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.8)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
              <h3 className="font-display font-bold text-xl text-white mb-2">metodoDevolucion()</h3>
              <p className="text-sm mb-6" style={{ color: "#9090b0" }}>Elegí cómo querés recibir tu devolución</p>
              <div className="space-y-3 mb-6">
                {[
                  { id: "creditos", label: "Créditos TicketPass", desc: "Acreditación inmediata para usar en futuros eventos", icon: "⚡" },
                  { id: "reintegro", label: "Reintegro del dinero", desc: "Acreditación en tu tarjeta o cuenta en 5-10 días hábiles", icon: "💳" },
                  { id: "cambio", label: "Cambio de producto", desc: "Cambio por otro evento o sector disponible", icon: "🔄" },
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => { onSetMetodo(selectedDev.id, m.id as "creditos" | "reintegro" | "cambio"); setShowMetodoModal(false); }}
                    className="w-full p-4 rounded-xl border text-left transition-all hover:border-violet-500"
                    style={{ borderColor: "#1e1e32", background: "#080810" }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{m.icon}</span>
                      <div>
                        <p className="text-sm font-semibold text-white">{m.label}</p>
                        <p className="text-xs mt-0.5" style={{ color: "#4a4a6a" }}>{m.desc}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={() => setShowMetodoModal(false)} className="w-full py-2 text-sm" style={{ color: "#4a4a6a" }}>Cancelar</button>
            </div>
          </div>
        )}

        {/* Resolver modal */}
        {showResolverModal && selectedDev && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.8)" }}>
            <div className="w-full max-w-md rounded-2xl border p-6 animate-fade-in" style={{ background: "#13131f", borderColor: "#1e1e32" }}>
              <h3 className="font-display font-bold text-xl text-white mb-2">resolverDevolucion() — Panel admin</h3>
              <p className="text-sm mb-4" style={{ color: "#9090b0" }}>ID: <span className="font-mono" style={{ color: "#a855f7" }}>{selectedDev.id}</span></p>
              <textarea
                value={resolverMotivo}
                onChange={(e) => setResolverMotivo(e.target.value)}
                rows={3}
                placeholder="Motivo de la resolución…"
                className="w-full px-4 py-3 rounded-xl text-sm outline-none resize-none text-white placeholder-[#4a4a6a] mb-4"
                style={{ background: "#080810", border: "1px solid #1e1e32" }}
              />
              <div className="flex gap-3">
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "aceptar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "rgba(16,185,129,0.2)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)" }}
                >
                  ✓ Aceptar devolución
                </button>
                <button
                  onClick={() => { onResolver(selectedDev.id, resolverMotivo, "rechazar"); setShowResolverModal(false); setResolverMotivo(""); }}
                  className="flex-1 py-3 rounded-xl font-semibold text-sm"
                  style={{ background: "rgba(244,63,94,0.2)", color: "#f43f5e", border: "1px solid rgba(244,63,94,0.3)" }}
                >
                  ✗ Rechazar
                </button>
              </div>
              <button onClick={() => setShowResolverModal(false)} className="w-full py-2 text-sm mt-2" style={{ color: "#4a4a6a" }}>Cancelar</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
