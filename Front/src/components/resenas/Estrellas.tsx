import { useState } from "react";

const ESTRELLA = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

/** Calificacion de 1 a 5. Con onElegir se puede elegir (botones accesibles); sin el, solo se muestra. */
export default function Estrellas({ valor, onElegir, tamano = 18 }: { valor: number; onElegir?: (n: number) => void; tamano?: number }) {
  const [hover, setHover] = useState(0);
  const mostrado = onElegir ? hover || valor : Math.round(valor);

  if (!onElegir) {
    return (
      <span className="flex gap-1" role="img" aria-label={`${valor} de 5 estrellas`}>
        {[1, 2, 3, 4, 5].map((s) => <Estrella key={s} llena={s <= mostrado} tamano={tamano} />)}
      </span>
    );
  }
  return (
    <span className="flex gap-1" role="radiogroup" aria-label="Calificación" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((s) => (
        <button key={s} type="button" role="radio" aria-checked={valor === s} aria-label={`${s} de 5`} onClick={() => onElegir(s)} onMouseEnter={() => setHover(s)}
          className="bg-transparent border-0 p-0 cursor-pointer">
          <Estrella llena={s <= mostrado} tamano={tamano + 6} />
        </button>
      ))}
    </span>
  );
}

function Estrella({ llena, tamano }: { llena: boolean; tamano: number }) {
  return (
    <svg width={tamano} height={tamano} viewBox="0 0 20 20" aria-hidden="true" style={{ fill: llena ? "var(--tp-accent)" : "var(--tp-line)" }}>
      <path d={ESTRELLA} />
    </svg>
  );
}
