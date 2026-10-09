import type { Tema } from "../tema";

interface Props {
  tema: Tema;
  onCambiar: () => void;
}

/** Alterna entre modo claro y oscuro. Muestra el icono del modo al que se pasa. */
export default function BotonTema({ tema, onCambiar }: Props) {
  const oscuro = tema === "oscuro";
  return (
    <button
      type="button"
      onClick={onCambiar}
      aria-label={oscuro ? "Activar modo claro" : "Activar modo oscuro"}
      title={oscuro ? "Modo claro" : "Modo oscuro"}
      className="w-11 h-11 flex items-center justify-center bg-transparent border-0 cursor-pointer rounded-full hover:text-[var(--tp-accent)]"
      style={{ color: "var(--tp-text)" }}
    >
      {oscuro ? (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.5 14.5A8.5 8.5 0 019.5 3.5a8.5 8.5 0 1011 11z" />
        </svg>
      )}
    </button>
  );
}
