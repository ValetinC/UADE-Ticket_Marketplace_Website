import type { ReactNode } from "react";

/** Iconos de linea del sitio (24 x 24, trazo de 1.8). Toman el color del texto (currentColor). */
interface Props {
  tamano?: number;
}

function Icono({ tamano = 20, children }: Props & { children: ReactNode }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/** Entrada con muescas y troquel, como el logo. */
export const IconoEntrada = (p: Props) => (
  <Icono {...p}><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v1.5a2.5 2.5 0 0 0 0 5V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.5a2.5 2.5 0 0 0 0-5z" /><path d="M15.5 6.5v11" strokeDasharray="2 2.2" /></Icono>
);

export const IconoTarjeta = (p: Props) => (
  <Icono {...p}><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18M7 15h4" /></Icono>
);

export const IconoCaja = (p: Props) => (
  <Icono {...p}><path d="M4 8l8-4 8 4v8l-8 4-8-4z" /><path d="M4 8l8 4 8-4M12 12v8" /></Icono>
);

export const IconoDevolucion = (p: Props) => (
  <Icono {...p}><path d="M9 14L4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></Icono>
);

/** Novedad o aviso general: destello. */
export const IconoNovedad = (p: Props) => (
  <Icono {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5" /></Icono>
);

export const IconoBanco = (p: Props) => (
  <Icono {...p}><path d="M3 9.5L12 4l9 5.5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" /></Icono>
);

export const IconoCarrito = (p: Props) => (
  <Icono {...p}><path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2" /><circle cx="9.5" cy="19.5" r="1.2" /><circle cx="17" cy="19.5" r="1.2" /></Icono>
);

/** Cambio por otro evento: dos flechas opuestas. */
export const IconoCambio = (p: Props) => (
  <Icono {...p}><path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5" /></Icono>
);

export const IconoEstrella = (p: Props) => (
  <Icono {...p}><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z" /></Icono>
);

/** Icono grande para pantallas vacias (carrito, tickets, resenas...). */
export function IconoVacio({ children }: { children: ReactNode }) {
  return (
    <span className="mx-auto mb-6 w-20 h-20 rounded-full flex items-center justify-center" style={{ background: "var(--tp-surface)", color: "var(--tp-accent)" }} aria-hidden="true">
      {children}
    </span>
  );
}
