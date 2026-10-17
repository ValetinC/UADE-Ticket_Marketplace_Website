/** Aviso flotante mientras el admin mira el sitio como un usuario. */
export default function BarraVistaPrevia({ onVolver }: { onVolver: () => void }) {
  return (
    <div role="status" className="fixed z-[60] left-1/2 -translate-x-1/2 bottom-5 w-[calc(100%-32px)] max-w-[640px] rounded-full pl-5 pr-2 py-2 flex items-center justify-between gap-3"
      style={{ background: "var(--tp-text)", color: "var(--tp-bg)", boxShadow: "0 8px 30px rgba(0,0,0,0.25)" }}>
      <p className="m-0 text-sm">
        <strong>Vista de usuario.</strong> <span className="hidden sm:inline">Así ve el sitio un cliente; no se puede comprar ni escribir reseñas.</span>
      </p>
      <button type="button" onClick={onVolver} className="shrink-0 rounded-full px-4 py-2 text-sm font-bold border-0 cursor-pointer" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
        Volver al panel
      </button>
    </div>
  );
}
