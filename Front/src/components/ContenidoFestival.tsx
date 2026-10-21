import { useState } from "react";

/** Un grupo del line-up: un dia, "Internacionales", etc. Viene del backend como "Titulo: artista, artista". */
interface GrupoLineup { titulo: string; artistas: string[] }
/** Una foto de la galeria. Viene del backend como "url | epigrafe | credito". */
interface Foto { url: string; epigrafe: string; credito: string }

export function leerLineup(texto?: string | null): GrupoLineup[] {
  return (texto ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((linea) => {
    const corte = linea.indexOf(": ");
    const titulo = corte > 0 ? linea.slice(0, corte) : "";
    const artistas = (corte > 0 ? linea.slice(corte + 2) : linea).split(",").map((a) => a.trim()).filter(Boolean);
    return { titulo, artistas };
  });
}

export function leerGaleria(texto?: string | null): Foto[] {
  return (texto ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((linea) => {
    const [url, epigrafe = "", credito = ""] = linea.split("|").map((p) => p.trim());
    return { url, epigrafe, credito };
  }).filter((f) => /^https?:\/\//.test(f.url));
}

const titulo2 = { fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" };

interface PropsLineup { titulo: string; logoUrl?: string | null; lineupUrl?: string | null; lineup?: string | null }

/**
 * Afiche oficial del line-up y la grilla en texto. Si el festival no publico un afiche como imagen, se arma uno
 * con el logo y la grilla. El texto queda siempre, aunque la imagen no cargue.
 */
export function SeccionLineup({ titulo, logoUrl, lineupUrl, lineup }: PropsLineup) {
  const [sinAfiche, setSinAfiche] = useState(false);
  const [sinLogo, setSinLogo] = useState(false);
  const grupos = leerLineup(lineup);
  if (!grupos.length && !lineupUrl) return null;
  const conAfiche = !!lineupUrl && !sinAfiche;

  return (
    <section aria-labelledby="titulo-lineup">
      <h2 id="titulo-lineup" className="font-display m-0 mb-6" style={titulo2}>Line-up</h2>
      {conAfiche && (
        <a href={lineupUrl!} target="_blank" rel="noopener noreferrer" className="block mb-8" title="Ver el afiche en tamaño completo">
          <img
            src={lineupUrl!}
            alt={`Afiche oficial del line-up de ${titulo}`}
            loading="lazy"
            onError={() => setSinAfiche(true)}
            className="block w-full max-h-[760px] object-contain rounded-[16px]"
            style={{ background: "var(--tp-surface)" }}
          />
          <span className="sr-only"> (se abre en otra pestaña)</span>
        </a>
      )}
      <div className={conAfiche ? "" : "rounded-[20px] p-6 sm:p-10"} style={conAfiche ? undefined : { background: "var(--tp-surface)" }}>
        {!conAfiche && logoUrl && !sinLogo && (
          <span className="flex justify-center mb-8">
            <span className="inline-flex rounded-[14px] px-5 py-3" style={{ background: "#fff" }}>
              <img src={logoUrl} alt={`Logo de ${titulo}`} onError={() => setSinLogo(true)} className="block h-24 sm:h-32 w-[260px] sm:w-[340px] max-w-full object-contain" />
            </span>
          </span>
        )}
        <div className="flex flex-col gap-8">
          {grupos.map((g, i) => {
            // Los primeros de cada grupo son los cabezas de cartel; "Además: …" va todo en texto normal
            const destacados = /^además/i.test(g.titulo) ? [] : g.artistas.slice(0, i === 0 ? 4 : 3);
            const resto = g.artistas.slice(destacados.length);
            return (
              <div key={i}>
                {g.titulo && <h3 className="m-0 mb-3 text-sm font-semibold uppercase tracking-[0.08em]" style={{ color: "var(--tp-text-2)" }}>{g.titulo}</h3>}
                {destacados.length > 0 && (
                  <p className="font-display m-0 mb-2" style={{ fontSize: "clamp(30px, 3.4vw, 44px)", lineHeight: 1.05, color: "var(--tp-display)" }}>
                    <Separados nombres={destacados} />
                  </p>
                )}
                {resto.length > 0 && <p className="m-0 text-lg leading-relaxed"><Separados nombres={resto} /></p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Separados({ nombres }: { nombres: string[] }) {
  return nombres.map((a, j) => (
    <span key={j}>
      {j > 0 && <span aria-hidden="true" style={{ color: "var(--tp-accent)" }}> · </span>}
      {a}
    </span>
  ));
}

/** Fotos de ediciones anteriores, con su epigrafe y el credito que pide la licencia. */
export function SeccionGaleria({ galeria }: { galeria?: string | null }) {
  const [rotas, setRotas] = useState<Set<string>>(new Set());
  const fotos = leerGaleria(galeria).filter((f) => !rotas.has(f.url));
  if (!fotos.length) return null;
  return (
    <section aria-labelledby="titulo-galeria">
      <h2 id="titulo-galeria" className="font-display m-0 mb-6" style={titulo2}>Ediciones anteriores</h2>
      <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 280px), 1fr))" }}>
        {fotos.map((f, i) => (
          <figure key={f.url} className={`m-0 ${i === 0 && fotos.length > 2 ? "sm:col-span-2" : ""}`}>
            <img
              src={f.url}
              alt={f.epigrafe}
              loading="lazy"
              onError={() => setRotas((r) => new Set(r).add(f.url))}
              className="block w-full object-cover rounded-[14px]"
              style={{ aspectRatio: i === 0 && fotos.length > 2 ? "16 / 9" : "3 / 2", background: "var(--tp-surface)" }}
            />
            <figcaption className="mt-2 text-sm">
              {f.epigrafe}
              {f.credito && <span className="block text-xs mt-0.5" style={{ color: "var(--tp-text-2)" }}>Foto: {f.credito} · Wikimedia Commons</span>}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
