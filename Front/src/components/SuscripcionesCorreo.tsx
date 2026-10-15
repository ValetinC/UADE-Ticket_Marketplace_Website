import { useEffect, useState } from "react";
import { actualizarSuscripciones, obtenerSuscripciones, type Suscripciones } from "../api";

const OPCIONES: { clave: keyof Suscripciones; titulo: string; detalle: string }[] = [
  { clave: "noticias", titulo: "Noticias", detalle: "Nuevos eventos y fechas confirmadas." },
  { clave: "promociones", titulo: "Promociones", detalle: "Descuentos y preventas exclusivas." },
  { clave: "sorteos", titulo: "Sorteos de entradas", detalle: "Participá por entradas gratis." },
];

/** Correos que llegan siempre (compras y validacion) y los opcionales, que se activan con un interruptor. */
export default function SuscripcionesCorreo({ email }: { email: string }) {
  const [valores, setValores] = useState<Suscripciones | null>(null);
  const [guardando, setGuardando] = useState<keyof Suscripciones | null>(null);
  const [estado, setEstado] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    obtenerSuscripciones(localStorage.getItem("ticketpass_token"))
      .then(setValores)
      .catch(() => setError("No pudimos cargar tus preferencias de correo."));
  }, []);

  async function alternar(clave: keyof Suscripciones) {
    if (!valores) return;
    const nuevos = { ...valores, [clave]: !valores[clave] };
    setValores(nuevos); // se ve el cambio al instante; si falla, se vuelve atras
    setGuardando(clave);
    setError("");
    setEstado("");
    try {
      setValores(await actualizarSuscripciones(localStorage.getItem("ticketpass_token"), nuevos));
      setEstado(nuevos[clave] ? `Listo: te enviamos la confirmación a ${email}.` : "Listo, ya no vas a recibir esos correos.");
    } catch {
      setValores(valores);
      setError("No pudimos guardar el cambio. Intentá de nuevo.");
    } finally {
      setGuardando(null);
    }
  }

  return (
    <section className="mb-10" aria-labelledby="titulo-correos">
      <h2 id="titulo-correos" className="font-semibold text-lg text-[var(--tp-text)] mb-1">Correos</h2>
      <p className="text-sm mb-4" style={{ color: "var(--tp-text-2)" }}>
        Cada compra te llega a <strong>{email}</strong> con el QR de tus entradas, la ubicación y los datos del evento.
      </p>
      <div className="rounded-2xl border divide-y" style={{ background: "var(--tp-surface)", borderColor: "var(--tp-line)" }}>
        {OPCIONES.map((op) => {
          const activo = valores?.[op.clave] ?? false;
          return (
            <div key={op.clave} className="flex items-center justify-between gap-4 px-5 py-4" style={{ borderColor: "var(--tp-line)" }}>
              <div>
                <p className="m-0 text-sm font-medium text-[var(--tp-text)]" id={`susc-${op.clave}`}>{op.titulo}</p>
                <p className="m-0 text-xs mt-0.5" style={{ color: "var(--tp-text-2)" }}>{op.detalle}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={activo}
                aria-labelledby={`susc-${op.clave}`}
                disabled={!valores || guardando !== null}
                onClick={() => alternar(op.clave)}
                className="relative shrink-0 w-12 h-7 rounded-full border-0 cursor-pointer disabled:cursor-wait"
                style={{ background: activo ? "var(--tp-accent)" : "var(--tp-bg)", boxShadow: activo ? "none" : "inset 0 0 0 2px var(--tp-text-3)", transition: "background-color 0.2s" }}
              >
                <span
                  className="absolute top-1 left-1 w-5 h-5 rounded-full"
                  style={{ background: activo ? "var(--tp-on-accent)" : "var(--tp-text-3)", transform: activo ? "translateX(20px)" : "none", transition: "transform 0.2s" }}
                  aria-hidden="true"
                />
              </button>
            </div>
          );
        })}
      </div>
      <p className="text-xs mt-2 min-h-4" aria-live="polite" style={{ color: error ? "var(--tp-danger)" : "var(--tp-text-2)" }}>{error || estado}</p>
    </section>
  );
}
