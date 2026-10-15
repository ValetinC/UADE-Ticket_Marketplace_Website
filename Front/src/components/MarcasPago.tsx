import type { ReactNode } from "react";
import { siMercadopago, siVisa } from "simple-icons";
import { IconoBanco } from "./Iconos";
import Logo from "./Logo";

// Logos oficiales de Simple Icons (CC0). Van sobre una pastilla blanca, como en cualquier checkout,
// para que se vean con sus colores reales tanto en modo claro como en oscuro.
function Pastilla({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center justify-center h-9 px-2.5 rounded-md" style={{ background: "#ffffff", border: "1px solid #e6e1df" }} title={titulo}>
      {children}
    </span>
  );
}

export function LogoVisa() {
  return (
    <Pastilla titulo="Visa">
      <svg viewBox="0 8.1 24 7.8" width="46" height="15" role="img" aria-label="Visa"><path d={siVisa.path} fill={`#${siVisa.hex}`} /></svg>
    </Pastilla>
  );
}

/** Mastercard: los dos circulos con su superposicion naranja. */
export function LogoMastercard() {
  return (
    <Pastilla titulo="Mastercard">
      <svg viewBox="3 1.5 32 21" width="38" height="25" role="img" aria-label="Mastercard">
        <circle cx="14" cy="12" r="9" fill="#EB001B" />
        <circle cx="24" cy="12" r="9" fill="#F79E1B" />
        <path d="M19 4.5a9 9 0 0 1 0 15a9 9 0 0 1 0-15z" fill="#FF5F00" />
      </svg>
    </Pastilla>
  );
}

export function LogoMercadoPago() {
  return (
    <Pastilla titulo="Mercado Pago">
      <svg viewBox="0 3.7 24 16.6" width="36" height="25" role="img" aria-label="Mercado Pago"><path d={siMercadopago.path} fill={`#${siMercadopago.hex}`} /></svg>
    </Pastilla>
  );
}

/** Marca o icono de cada medio de pago del checkout. */
export function MarcaMedioPago({ id }: { id: string }) {
  switch (id) {
    case "tarjeta":
      return <span className="flex gap-1.5"><LogoVisa /><LogoMastercard /></span>;
    case "mercadopago":
      return <LogoMercadoPago />;
    case "transferencia":
      return <span className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "var(--tp-bg)", color: "var(--tp-accent)" }}><IconoBanco /></span>;
    case "creditos":
      return <Logo variante="icono" alto={28} />;
    default:
      return null;
  }
}
