import type { SectorForm } from "../../api";

const MAXIMO = 8;
const campo = "w-full px-3 py-2 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)] disabled:opacity-60";
const estilo = { background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" };
const pesos = (n: number) => `$${Math.round(n).toLocaleString("es-AR")}`;

/** Atajos para no escribir todo de cero; despues se editan como cualquier otro. */
const PLANTILLAS: Omit<SectorForm, "clave" | "id" | "precio">[] = [
  { nombre: "Campo General", descripcion: "Área de campo con vista al escenario", disponibles: 1000, numerado: false, filas: 6, asientosPorFila: 8 },
  { nombre: "Campo VIP", descripcion: "Acceso al área exclusiva frente al escenario", disponibles: 200, numerado: false, filas: 6, asientosPorFila: 8 },
  { nombre: "Platea Baja", descripcion: "Asientos numerados con excelente vista", disponibles: 0, numerado: true, filas: 6, asientosPorFila: 8 },
  { nombre: "Platea Alta", descripcion: "Asientos numerados nivel superior", disponibles: 0, numerado: true, filas: 6, asientosPorFila: 8 },
  { nombre: "Palco", descripcion: "Ubicación privada con servicio exclusivo", disponibles: 20, numerado: false, filas: 6, asientosPorFila: 8 },
];

let siguiente = 0;
export const claveNueva = () => `nuevo-${++siguiente}`;

interface Props {
  sectores: SectorForm[];
  /** Entradas vendidas de cada tipo existente (por id): con ventas no se borra ni se cambia la distribucion. */
  vendidas: Record<number, number>;
  onCambiar: (sectores: SectorForm[]) => void;
}

/**
 * Tipos de entrada del evento: nombre, precio, cuantas hay y si se elige asiento (filas x asientos por fila).
 * El precio "desde" y el total de entradas del evento salen de aca.
 */
export default function EditorTiposEntrada({ sectores, vendidas, onCambiar }: Props) {
  const cambiar = (clave: string, cambios: Partial<SectorForm>) => onCambiar(sectores.map((s) => (s.clave === clave ? { ...s, ...cambios } : s)));
  const mover = (i: number, d: number) => { const l = [...sectores]; [l[i], l[i + d]] = [l[i + d], l[i]]; onCambiar(l); };
  const agregar = (base?: (typeof PLANTILLAS)[number]) => onCambiar([...sectores, {
    clave: claveNueva(), id: null, precio: 0,
    ...(base ?? { nombre: "", descripcion: "", disponibles: 100, numerado: false, filas: 6, asientosPorFila: 8 }),
  }]);
  const total = sectores.reduce((t, s) => t + (s.numerado ? s.filas * s.asientosPorFila : s.disponibles), 0);
  const nombres = new Set(sectores.map((s) => s.nombre.trim().toLowerCase()));

  return (
    <fieldset className="m-0 p-0 border-0" style={{ gridColumn: "1 / -1" }}>
      <legend className="text-sm font-medium uppercase tracking-[0.06em] mb-1">Tipos de entrada</legend>
      <p className="m-0 mb-3 text-xs" style={{ color: "var(--tp-text-2)" }}>
        Cada uno con su precio y su cantidad. Los numerados muestran el mapa para elegir asiento. Total: {total.toLocaleString("es-AR")} entradas
        {sectores.length > 0 && <> · desde {pesos(Math.min(...sectores.map((s) => s.precio || Infinity)) || 0)}</>}.
      </p>

      <ol className="list-none m-0 p-0 flex flex-col gap-3">
        {sectores.map((s, i) => {
          const vendidasSector = s.id !== null ? vendidas[s.id] ?? 0 : 0;
          const bloqueado = vendidasSector > 0;
          const capacidad = s.filas * s.asientosPorFila;
          return (
            <li key={s.clave} className="rounded-[14px] p-4" style={{ background: "var(--tp-surface)", border: "2px solid var(--tp-line)" }}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold uppercase tracking-[0.06em]" style={{ color: "var(--tp-text-2)" }}>
                  Tipo {i + 1}{bloqueado && <span style={{ color: "var(--tp-accent)" }}> · {vendidasSector} {vendidasSector === 1 ? "vendida" : "vendidas"}</span>}
                </span>
                <span className="flex items-center gap-1">
                  <BotonChico etiqueta={`Subir ${s.nombre || "tipo"}`} disabled={i === 0} onClick={() => mover(i, -1)}>↑</BotonChico>
                  <BotonChico etiqueta={`Bajar ${s.nombre || "tipo"}`} disabled={i === sectores.length - 1} onClick={() => mover(i, 1)}>↓</BotonChico>
                  <BotonChico etiqueta={`Quitar ${s.nombre || "tipo"}`} disabled={bloqueado || sectores.length === 1}
                    titulo={bloqueado ? "Tiene entradas vendidas: no se puede quitar. Poné 0 disponibles para dejar de venderlo." : undefined}
                    onClick={() => onCambiar(sectores.filter((x) => x.clave !== s.clave))}>✕</BotonChico>
                </span>
              </div>

              <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))" }}>
                <label className="flex flex-col gap-1 text-xs font-medium" style={{ gridColumn: "span 2" }}>Nombre
                  <input required maxLength={60} value={s.nombre} onChange={(e) => cambiar(s.clave, { nombre: e.target.value })} placeholder="Campo, Platea Alta, Palco…" className={campo} style={estilo} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium">Precio ($)
                  <input required type="number" min={1} step={1} value={s.precio || ""} onChange={(e) => cambiar(s.clave, { precio: Number(e.target.value) })} className={campo} style={estilo} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium" style={{ gridColumn: "1 / -1" }}>Descripción (opcional)
                  <input maxLength={160} value={s.descripcion} onChange={(e) => cambiar(s.clave, { descripcion: e.target.value })} className={campo} style={estilo} />
                </label>
              </div>

              <label className="flex items-center gap-2.5 mt-3 text-sm cursor-pointer" title={bloqueado ? "Tiene entradas vendidas: no se puede cambiar" : undefined}>
                <input type="checkbox" checked={s.numerado} disabled={bloqueado} onChange={(e) => cambiar(s.clave, { numerado: e.target.checked })} className="w-5 h-5" style={{ accentColor: "var(--tp-accent)" }} />
                Numerado: el comprador elige su asiento en el mapa
              </label>

              <div className="grid gap-3 mt-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 150px), 1fr))" }}>
                {s.numerado ? (
                  <>
                    <label className="flex flex-col gap-1 text-xs font-medium">Filas (A a Z)
                      <input required type="number" min={1} max={26} disabled={bloqueado} value={s.filas || ""} onChange={(e) => cambiar(s.clave, { filas: Number(e.target.value) })} className={campo} style={estilo} />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium">Asientos por fila
                      <input required type="number" min={1} max={40} disabled={bloqueado} value={s.asientosPorFila || ""} onChange={(e) => cambiar(s.clave, { asientosPorFila: Number(e.target.value) })} className={campo} style={estilo} />
                    </label>
                    <p className="m-0 self-end pb-2 text-sm">= <strong>{capacidad.toLocaleString("es-AR")}</strong> asientos{bloqueado && " (no se cambia: tiene ventas)"}</p>
                  </>
                ) : (
                  <label className="flex flex-col gap-1 text-xs font-medium">Entradas a la venta
                    <input required type="number" min={0} value={s.disponibles} onChange={(e) => cambiar(s.clave, { disponibles: Number(e.target.value) })} className={campo} style={estilo} />
                  </label>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {sectores.length < MAXIMO && (
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button type="button" onClick={() => agregar()} className="rounded-[10px] px-4 py-2 text-sm font-semibold cursor-pointer bg-transparent" style={{ border: "2px solid var(--tp-accent)", color: "var(--tp-text)" }}>
            + Agregar tipo de entrada
          </button>
          {PLANTILLAS.filter((p) => !nombres.has(p.nombre.toLowerCase())).map((p) => (
            <button key={p.nombre} type="button" onClick={() => agregar(p)} className="rounded-full px-3 py-1.5 text-xs font-medium cursor-pointer bg-transparent" style={{ border: "1.5px solid var(--tp-line)", color: "var(--tp-text)" }}>
              + {p.nombre}{p.numerado ? " (numerada)" : ""}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}

function BotonChico({ etiqueta, titulo, disabled, onClick, children }: { etiqueta: string; titulo?: string; disabled?: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-label={etiqueta} title={titulo ?? etiqueta} disabled={disabled} onClick={onClick}
      className="w-8 h-8 rounded-full flex items-center justify-center text-sm cursor-pointer bg-transparent disabled:opacity-30 disabled:cursor-not-allowed"
      style={{ border: "1.5px solid var(--tp-line)", color: "var(--tp-text)" }}>
      {children}
    </button>
  );
}
