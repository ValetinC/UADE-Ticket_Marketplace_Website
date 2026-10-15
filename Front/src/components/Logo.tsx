import { LETRAS_TP, MARCA, MARCA_ANCHO, TICKET_CUERPO, TICKET_TALON, TROQUEL_X } from "./logoTrazos";

/** La entrada del logo (110 x 70): cuerpo con "TP", troquel punteado y talon. */
export function EntradaLogo({ animada = false }: { animada?: boolean }) {
  return (
    <g>
      <g className={animada ? "intro-cuerpo" : undefined}>
        <path d={TICKET_CUERPO} fill="var(--tp-display)" />
        <path d={LETRAS_TP} fill="var(--tp-bg)" />
      </g>
      <path d={TICKET_TALON} fill="var(--tp-display)" className={animada ? "intro-talon" : undefined} />
      <line
        x1={TROQUEL_X} y1={7} x2={TROQUEL_X} y2={63}
        stroke="var(--tp-bg)" strokeWidth={2.5} strokeDasharray="4 4"
        className={animada ? "intro-troquel" : undefined}
      />
    </g>
  );
}

// "TICKETPASS" a media escala (altura de mayusculas 50), centrado en el alto de la entrada
const ESCALA_MARCA = 0.5;
const SEPARACION = 18;
export const LOGO_ANCHO = 110 + SEPARACION + MARCA_ANCHO * ESCALA_MARCA;

export function MarcaLogo({ className }: { className?: string }) {
  return (
    // La clase va en un grupo aparte: una animacion CSS de transform pisaria el atributo transform
    <g className={className}>
      <g transform={`translate(${110 + SEPARACION} 10) scale(${ESCALA_MARCA})`}>
        <path d={MARCA} fill="var(--tp-display)" />
      </g>
    </g>
  );
}

interface Props {
  /** "icono": solo la entrada. "horizontal": la entrada y la palabra TICKETPASS. */
  variante?: "icono" | "horizontal";
  alto?: number;
  className?: string;
}

/** Logo de TicketPass. Es decorativo: quien lo usa pone el nombre accesible (aria-label del boton, etc.). */
export default function Logo({ variante = "horizontal", alto = 40, className }: Props) {
  const ancho = variante === "icono" ? 110 : LOGO_ANCHO;
  return (
    <svg
      viewBox={`0 0 ${ancho} 70`}
      height={alto}
      width={(alto * ancho) / 70}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <EntradaLogo />
      {variante === "horizontal" && <MarcaLogo />}
    </svg>
  );
}
