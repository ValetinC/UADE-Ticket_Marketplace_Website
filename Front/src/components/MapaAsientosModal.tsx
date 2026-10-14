import { useEffect, useRef, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { AsientoResponse } from "../api";
import { describirAsiento } from "../asientos";

interface Props {
  evento: string;
  sector: string;
  precioUnitario: number;
  asientos: AsientoResponse[];
  cargando: boolean;
  error: string;
  seleccion: string[];
  enCarrito: Set<string>;
  maximo: number;
  onAlternar: (asiento: string) => void;
  onAgregar: () => void;
  onCerrar: () => void;
}

const pesos = (n: number) => `$${n.toLocaleString("es-AR")}`;

/** Paso 2 y 3 de la compra con asientos: el mapa en grande y el resumen de lo elegido. */
export default function MapaAsientosModal({ evento, sector, precioUnitario, asientos, cargando, error, seleccion, enCarrito, maximo, onAlternar, onAgregar, onCerrar }: Props) {
  const dialogo = useRef<HTMLDivElement>(null);
  const filas = [...new Set(asientos.map((a) => a.fila))];
  const subtotal = precioUnitario * seleccion.length;
  const cargo = Math.round(subtotal * 0.08);

  // Bloquea el scroll de la pagina, enfoca la ventana y devuelve el foco al cerrar
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogo.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      anterior?.focus();
    };
  }, []);

  function conTeclado(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") { e.stopPropagation(); onCerrar(); return; }
    if (e.key !== "Tab" || !dialogo.current) return;
    // El foco no sale de la ventana mientras esta abierta
    const enfocables = [...dialogo.current.querySelectorAll<HTMLElement>("button:not(:disabled), [href], [tabindex]:not([tabindex='-1'])")];
    if (enfocables.length === 0) return;
    const primero = enfocables[0], ultimo = enfocables[enfocables.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  }

  // Portal: se dibuja sobre <body>, fuera del panel lateral (sticky), para quedar por encima de la barra superior
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center sm:p-6" style={{ background: "var(--tp-backdrop)" }} onClick={onCerrar}>
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-mapa"
        tabIndex={-1}
        onKeyDown={conTeclado}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-full sm:h-auto sm:max-h-[92vh] max-w-[1180px] overflow-y-auto sm:rounded-[20px] p-5 sm:p-8 outline-none"
        style={{ background: "var(--tp-bg)", color: "var(--tp-text)", border: "2px solid var(--tp-line)" }}
      >
        <div className="flex items-start justify-between gap-6 mb-8">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.08em] m-0 mb-3">{evento} · Paso 2 de 3</p>
            <h2 id="titulo-mapa" className="font-display m-0" style={{ fontSize: "clamp(40px, 5vw, 72px)", lineHeight: 0.9, color: "var(--tp-display)" }}>
              Elegí tus asientos
            </h2>
            <p className="m-0 mt-3 text-lg">{sector} · {pesos(precioUnitario)} cada uno · hasta {maximo} {maximo === 1 ? "asiento" : "asientos"}</p>
          </div>
          <button type="button" onClick={onCerrar} aria-label="Cerrar el mapa de asientos" className="shrink-0 w-12 h-12 rounded-full flex items-center justify-center cursor-pointer bg-transparent hover:text-[var(--tp-accent)]" style={{ border: "2px solid var(--tp-text)", color: "var(--tp-text)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <div className="flex flex-wrap gap-8 items-start">
          {/* Mapa */}
          <div className="min-w-0" style={{ flex: "999 1 560px" }}>
            <div className="rounded-[20px] p-4 sm:p-8" style={{ background: "var(--tp-surface)" }}>
              <div className="mx-auto mb-8 max-w-md rounded-t-[50%] border-t-[6px] pt-3 text-center text-sm font-bold tracking-[0.3em]" style={{ borderColor: "var(--tp-accent)" }}>
                ESCENARIO
              </div>

              {error ? (
                <p role="alert" className="py-10 text-center text-base font-medium" style={{ color: "var(--tp-danger)" }}>{error}</p>
              ) : cargando ? (
                <p className="py-10 text-center text-base">Cargando el mapa…</p>
              ) : (
                <div role="group" aria-label={`Asientos de ${sector}`} className="flex flex-col items-center gap-2 sm:gap-3" style={{ ["--asiento" as string]: "clamp(28px, 7.5vw, 48px)" }}>
                  {filas.map((fila) => (
                    <div key={fila} className="flex items-center gap-1.5 sm:gap-2.5">
                      <span className="w-6 text-center text-sm font-bold" aria-hidden="true">{fila}</span>
                      {asientos.filter((a) => a.fila === fila).map((a) => {
                        const elegido = seleccion.includes(a.id);
                        const ocupado = !a.disponible || enCarrito.has(a.id);
                        const lleno = !elegido && seleccion.length >= maximo;
                        return (
                          <button
                            key={a.id}
                            type="button"
                            disabled={ocupado}
                            aria-pressed={elegido}
                            aria-label={`Fila ${fila}, asiento ${a.numero}${!a.disponible ? ", ocupado" : enCarrito.has(a.id) ? ", ya está en tu carrito" : ""}`}
                            title={!a.disponible ? "Ocupado" : enCarrito.has(a.id) ? "Ya está en tu carrito" : lleno ? `Ya elegiste ${maximo}` : `Fila ${fila} · Asiento ${a.numero}`}
                            onClick={() => onAlternar(a.id)}
                            className="rounded-lg text-xs sm:text-sm font-bold disabled:cursor-not-allowed cursor-pointer"
                            style={{
                              width: "var(--asiento)",
                              height: "var(--asiento)",
                              background: ocupado ? "var(--tp-seat-off)" : elegido ? "var(--tp-accent)" : "var(--tp-bg)",
                              border: `2px solid ${ocupado ? "var(--tp-seat-off)" : elegido ? "var(--tp-accent)" : "var(--tp-text-3)"}`,
                              color: ocupado ? "var(--tp-seat-off-text)" : elegido ? "var(--tp-on-accent)" : "var(--tp-text)",
                              opacity: lleno ? 0.55 : 1,
                            }}
                          >
                            {a.numero}
                          </button>
                        );
                      })}
                      <span className="w-6 text-center text-sm font-bold" aria-hidden="true">{fila}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
                <span className="flex items-center gap-2"><i className="w-5 h-5 rounded-md" style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-text-3)" }} />Disponible</span>
                <span className="flex items-center gap-2"><i className="w-5 h-5 rounded-md" style={{ background: "var(--tp-accent)" }} />Elegido</span>
                <span className="flex items-center gap-2"><i className="w-5 h-5 rounded-md" style={{ background: "var(--tp-seat-off)" }} />Ocupado</span>
              </div>
            </div>
          </div>

          {/* Paso 3: resumen de lo elegido */}
          <aside className="w-full lg:sticky lg:top-0" style={{ flex: "1 1 300px" }} aria-labelledby="titulo-resumen">
            <div className="rounded-[20px] p-6" style={{ background: "var(--tp-surface)" }}>
              <p className="text-sm font-medium uppercase tracking-[0.08em] m-0 mb-2">Paso 3 de 3</p>
              <h3 id="titulo-resumen" className="font-display m-0 mb-5" style={{ fontSize: 36, lineHeight: 0.9, color: "var(--tp-display)" }}>Tu selección</h3>

              {seleccion.length === 0 ? (
                <p className="m-0 text-base">Tocá los asientos en el mapa. Aparecen acá con su precio.</p>
              ) : (
                <ul className="list-none m-0 p-0 flex flex-col" aria-live="polite">
                  {seleccion.map((id) => (
                    <li key={id} className="flex items-center justify-between gap-3 py-2.5" style={{ borderBottom: "1px solid var(--tp-line)" }}>
                      <span className="text-base font-medium">{describirAsiento(id)}</span>
                      <span className="flex items-center gap-2">
                        <span className="text-base font-bold">{pesos(precioUnitario)}</span>
                        <button type="button" onClick={() => onAlternar(id)} aria-label={`Quitar ${describirAsiento(id)}`} className="w-8 h-8 rounded-full flex items-center justify-center bg-transparent border-0 cursor-pointer hover:text-[var(--tp-danger)]" style={{ color: "var(--tp-text-2)" }}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <dl className="m-0 mt-5 flex flex-col gap-2 text-base">
                <div className="flex justify-between"><dt>{seleccion.length} × {sector}</dt><dd className="m-0">{pesos(subtotal)}</dd></div>
                <div className="flex justify-between"><dt>Cargo por servicio (8 %)</dt><dd className="m-0">{pesos(cargo)}</dd></div>
                <div className="flex justify-between items-baseline pt-3 mt-1" style={{ borderTop: "2px solid var(--tp-line)" }}>
                  <dt className="font-bold">Total</dt>
                  <dd className="m-0 font-display" style={{ fontSize: 40, lineHeight: 1, color: "var(--tp-display)" }}>{pesos(subtotal + cargo)}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={onAgregar}
                disabled={seleccion.length === 0}
                className="w-full mt-6 py-4 rounded-[10px] text-lg font-bold border-0 cursor-pointer disabled:cursor-not-allowed"
                style={{
                  background: seleccion.length === 0 ? "var(--tp-line)" : "var(--tp-accent)",
                  color: seleccion.length === 0 ? "var(--tp-text)" : "var(--tp-on-accent)",
                }}
              >
                {seleccion.length === 0 ? "Elegí al menos un asiento" : `Agregar ${seleccion.length} ${seleccion.length === 1 ? "entrada" : "entradas"} al carrito`}
              </button>
              <button type="button" onClick={onCerrar} className="w-full mt-2 py-2 text-base font-medium bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "var(--tp-text)" }}>
                Volver al evento
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>,
    document.body
  );
}
