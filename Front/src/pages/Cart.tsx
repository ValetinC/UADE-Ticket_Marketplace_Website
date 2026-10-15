import { useState } from "react";
import { MarcaMedioPago } from "../components/MarcasPago";
import { IconoCarrito, IconoVacio } from "../components/Iconos";
import type { CartItem, Page } from "../types";
import { ApiError, type VentaResponse } from "../api";
import { describirAsientos } from "../asientos";

interface Props {
  cart: CartItem[];
  onNavigate: (page: Page) => void;
  onRemoveFromCart: (eventId: string, section?: string) => void;
  onClearCart: () => void;
  onConfirm: (carritoItem: CartItem, payMethod: string) => Promise<VentaResponse>;
}

function mensajeDeError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.status === 403) return "Tu sesión expiró. Volvé a iniciar sesión para comprar.";
    if (error.status >= 500) return "No pudimos procesar el pago. Intentá de nuevo en unos minutos.";
    return error.message;
  }
  return "No pudimos conectarnos con el servidor. Revisá tu conexión e intentá de nuevo.";
}

const paymentMethods = [
  { id: "tarjeta", label: "Tarjeta de crédito/débito" },
  { id: "mercadopago", label: "Mercado Pago" },
  { id: "transferencia", label: "Transferencia bancaria" },
  { id: "creditos", label: "Créditos TicketPass" },
];

export default function Cart({ cart, onNavigate, onRemoveFromCart, onClearCart ,onConfirm}: Props) {
  const [step, setStep] = useState<"cart" | "checkout" | "confirm">("cart");
  const [payMethod, setPayMethod] = useState("tarjeta");
  const [card, setCard] = useState({ numero: "", nombre: "", expiry: "", cvv: "" });
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ventas, setVentas] = useState<VentaResponse[]>([]);

  // El backend registra una venta por item y cobra 8% de servicio sobre cada una: se calcula igual para que coincida
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const service = cart.reduce((s, i) => s + Math.round(i.price * i.quantity * 0.08), 0);
  const total = subtotal + service;

  async function confirmarPago() {
    setProcesando(true);
    setError(null);
    const confirmadas: VentaResponse[] = [];
    try {
      for (const item of cart) {
        confirmadas.push(await onConfirm(item, payMethod));
        onRemoveFromCart(item.eventId, item.section);
      }
      setVentas(confirmadas);
      setStep("confirm");
    } catch (e) {
      // Los items ya comprados se sacan del carrito; el que fallo queda para reintentar
      if (confirmadas.length > 0) setVentas(confirmadas);
      setError(mensajeDeError(e));
    } finally {
      setProcesando(false);
    }
  }

  if (cart.length === 0 && step !== "confirm") {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center" style={{ background: "var(--tp-bg)" }}>
        <div className="text-center">
          <IconoVacio><IconoCarrito tamano={34} /></IconoVacio>
          <h2 className="font-display mb-3" style={{ fontSize: 56, lineHeight: 0.88, color: "var(--tp-display)" }}>Tu carrito está vacío</h2>
          <p className="text-base mb-8" style={{ color: "var(--tp-text-2)" }}>Explorá los eventos disponibles y agregá tus entradas.</p>
          <button onClick={() => onNavigate("events")} className="px-8 py-4 rounded-xl font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
            Ver eventos
          </button>
        </div>
      </div>
    );
  }

  if (step === "confirm") {
    const totalPagado = ventas.reduce((s, v) => s + Number(v.total), 0);

    return (
      <div className="min-h-screen pt-24 flex items-center justify-center" style={{ background: "var(--tp-bg)" }}>
        <div className="max-w-md w-full mx-4 text-center animate-fade-in">
          <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: "color-mix(in srgb, var(--tp-text) 20%, transparent)", border: "2px solid var(--tp-text)" }}>
            <svg width="36" height="36" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" style={{ color: "var(--tp-text)" }}><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
          </div>
          <h2 className="font-display mb-3" style={{ fontSize: 56, lineHeight: 0.88, color: "var(--tp-display)" }}>¡Compra confirmada!</h2>
          <p className="text-base mb-8" style={{ color: "var(--tp-text-2)" }}>Tu orden fue procesada exitosamente.</p>
          <div className="p-5 rounded-2xl border text-left mb-8" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
            <p className="text-xs font-semibold mb-3" style={{ color: "var(--tp-text-3)" }}>RESUMEN DE COMPRA</p>
            {ventas.map((v) => (
              <div key={v.id} className="mb-3 pb-3 border-b" style={{ borderColor: "var(--tp-line)" }}>
                <p className="text-sm text-[var(--tp-text)]">Compra #{v.id} · {v.evento}</p>
                <p className="text-xs" style={{ color: "var(--tp-text-2)" }}>{v.cantidad}x {v.sector} · ${Number(v.total).toLocaleString("es-AR")}</p>
                {describirAsientos(v.asientos) && <p className="text-xs" style={{ color: "var(--tp-text)" }}>Asientos: {describirAsientos(v.asientos)}</p>}
                <p className="font-mono text-xs break-all" style={{ color: "var(--tp-accent)" }}>Ref. de pago: {v.referenciaPago}</p>
              </div>
            ))}
            <p className="text-sm text-[var(--tp-text)] mb-1">Total pagado: <span className="font-bold" style={{ color: "var(--tp-accent)" }}>${totalPagado.toLocaleString("es-AR")}</span></p>
            <p className="text-sm" style={{ color: "var(--tp-text-2)" }}>Te enviamos la confirmación por email.</p>
          </div>
          <div className="flex gap-3">
            <button onClick={() => { onClearCart(); onNavigate("mis-tickets"); }} className="flex-1 py-3 rounded-xl font-semibold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
              Ver mis tickets
            </button>
            <button onClick={() => { onClearCart(); onNavigate("events"); }} className="flex-1 py-3 rounded-xl font-semibold border" style={{ borderColor: "var(--tp-line)", color: "var(--tp-text-2)" }}>
              Seguir comprando
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)" }}>
      <div className="max-w-5xl mx-auto px-4">
        {/* Steps */}
        <div className="flex items-center gap-4 mb-10">
          {["Carrito", "Pago", "Confirmación"].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold"
                style={{
                  background: (step === "cart" && i === 0) || (step === "checkout" && i === 1) ? "var(--tp-accent)" : i < (step === "checkout" ? 1 : 0) ? "var(--tp-text)" : "var(--tp-surface)",
                  color: "var(--tp-bg)",
                  border: "1px solid var(--tp-line)",
                }}
              >
                {i + 1}
              </div>
              <span className="text-sm hidden md:block" style={{ color: (step === "cart" && i === 0) || (step === "checkout" && i === 1) ? "var(--tp-text)" : "var(--tp-text-3)" }}>{s}</span>
              {i < 2 && <div className="w-8 h-px" style={{ background: "var(--tp-line)" }} />}
            </div>
          ))}
        </div>

        {step === "cart" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <h1 className="font-display mb-6" style={{ fontSize: "clamp(56px, 7vw, 110px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Tu carrito</h1>
              {cart.map((item) => (
                <div key={`${item.eventId}-${item.sectionId}`} className="p-5 rounded-2xl border flex items-start gap-4" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
                  <div className="flex-1">
                    <p className="font-semibold text-[var(--tp-text)]">{item.title}</p>
                    <p className="text-sm mt-1" style={{ color: "var(--tp-text-2)" }}>{item.section} · {item.date} · {item.venue}</p>
                    <p className="text-sm mt-1" style={{ color: "var(--tp-text-3)" }}>{item.quantity}x entrada</p>
                    {describirAsientos(item.seats) && <p className="mt-2 text-sm font-medium" style={{ color: "var(--tp-text)" }}>Asientos: {describirAsientos(item.seats)}</p>}
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[var(--tp-text)]">${(item.price * item.quantity).toLocaleString("es-AR")}</p>
                    <button
                      onClick={() => onRemoveFromCart(item.eventId, item.section)}
                      className="text-xs mt-2 transition-colors hover:text-[var(--tp-danger)]"
                      style={{ color: "var(--tp-text-3)" }}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <div>
              <div className="sticky top-24 p-6 rounded-2xl border" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
                <h3 className="font-semibold text-[var(--tp-text)] mb-4">Resumen</h3>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span style={{ color: "var(--tp-text-2)" }}>Subtotal</span>
                    <span className="text-[var(--tp-text)]">${subtotal.toLocaleString("es-AR")}</span>
                  </div>
                  <div className="flex justify-between">
                    <span style={{ color: "var(--tp-text-2)" }}>Servicio (8%)</span>
                    <span className="text-[var(--tp-text)]">${service.toLocaleString("es-AR")}</span>
                  </div>
                  <div className="border-t pt-2 mt-2 flex justify-between" style={{ borderColor: "var(--tp-line)" }}>
                    <span className="font-bold text-[var(--tp-text)]">Total</span>
                    <span className="font-bold text-lg" style={{ color: "var(--tp-accent)" }}>${total.toLocaleString("es-AR")}</span>
                  </div>
                </div>
                <button onClick={() => setStep("checkout")} className="w-full py-4 rounded-xl font-bold" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
                  Continuar al pago
                </button>
              </div>
            </div>
          </div>
        )}

        {step === "checkout" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2">
              <h1 className="font-display mb-8" style={{ fontSize: "clamp(56px, 7vw, 110px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Método de pago</h1>

              <div className="grid grid-cols-2 gap-3 mb-8">
                {paymentMethods.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setPayMethod(m.id)}
                    className="p-4 rounded-xl border text-left transition-all duration-200"
                    style={{
                      borderColor: payMethod === m.id ? "var(--tp-accent)" : "var(--tp-line)",
                      background: payMethod === m.id ? "color-mix(in srgb, var(--tp-accent) 10%, transparent)" : "var(--tp-surface)",
                    }}
                  >
                    <span className="flex items-center h-9 mb-3"><MarcaMedioPago id={m.id} /></span>
                    <span className="text-sm font-medium text-[var(--tp-text)]">{m.label}</span>
                  </button>
                ))}
              </div>

              {payMethod === "tarjeta" && (
                <div className="space-y-4 animate-fade-in">
                  <div>
                    <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>Número de tarjeta</label>
                    <input
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      value={card.numero}
                      onChange={(e) => setCard({ ...card, numero: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)]"
                      style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>Nombre en la tarjeta</label>
                    <input
                      type="text"
                      placeholder="NOMBRE APELLIDO"
                      value={card.nombre}
                      onChange={(e) => setCard({ ...card, nombre: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)]"
                      style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>Vencimiento</label>
                      <input
                        type="text"
                        placeholder="MM/AA"
                        value={card.expiry}
                        onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)]"
                        style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold block mb-2" style={{ color: "var(--tp-text-2)" }}>CVV</label>
                      <input
                        type="text"
                        placeholder="123"
                        value={card.cvv}
                        onChange={(e) => setCard({ ...card, cvv: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl text-sm outline-none text-[var(--tp-text)] placeholder-[var(--tp-text-3)]"
                        style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="sticky top-24 p-6 rounded-2xl border" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
                <h3 className="font-semibold text-[var(--tp-text)] mb-4">Resumen</h3>
                <div className="space-y-2 text-sm mb-4">
                  {cart.map((item) => (
                    <div key={`${item.eventId}-${item.sectionId}`} className="flex justify-between">
                      <span style={{ color: "var(--tp-text-2)" }} className="truncate mr-2">{item.title} x{item.quantity}</span>
                      <span className="text-[var(--tp-text)] flex-shrink-0">${(item.price * item.quantity).toLocaleString("es-AR")}</span>
                    </div>
                  ))}
                  <div className="border-t pt-2 mt-2 flex justify-between" style={{ borderColor: "var(--tp-line)" }}>
                    <span className="font-bold text-[var(--tp-text)]">Total</span>
                    <span className="font-bold" style={{ color: "var(--tp-accent)" }}>${total.toLocaleString("es-AR")}</span>
                  </div>
                </div>
                {error && (
                  <div className="mb-3 p-3 rounded-xl text-sm" style={{ background: "color-mix(in srgb, var(--tp-danger) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--tp-danger) 40%, transparent)", color: "var(--tp-danger)" }}>
                    {error}
                    {ventas.length > 0 && <p className="mt-1" style={{ color: "var(--tp-text-2)" }}>Las compras anteriores ({ventas.map((v) => `#${v.id}`).join(", ")}) sí se registraron.</p>}
                  </div>
                )}
                <button
                  onClick={confirmarPago}
                  disabled={procesando}
                  className="w-full py-4 rounded-xl font-bold mb-3 disabled:opacity-60"
                  style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
                >
                  {procesando ? "Procesando pago..." : "Confirmar pago"}
                </button>
                <button onClick={() => setStep("cart")} className="w-full py-2 text-sm" style={{ color: "var(--tp-text-3)" }}>
                  ← Volver al carrito
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
