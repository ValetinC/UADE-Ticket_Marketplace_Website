import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ApiError, mensajeDeError, cancelarEvento, crearEvento, darDeBajaEvento, eliminarEvento, editarEvento, listarEventosAdmin, reprogramarEvento, suspenderEvento, urlImagen, type EventoAdmin, type EventoForm } from "../../api";
import { NOMBRES_RECINTOS } from "../../recintos";
import { eventoFinalizado } from "../../fechas";

const token = () => localStorage.getItem("ticketpass_token");
const pesos = (n: number) => `$${Number(n).toLocaleString("es-AR")}`;
const CATEGORIAS = [
  { id: "concert", texto: "Concierto" },
  { id: "festival", texto: "Festival" },
  { id: "sports", texto: "Deporte" },
  { id: "theater", texto: "Teatro" },
] as const;
const textoCategoria = (id: string) => CATEGORIAS.find((c) => c.id === id)?.texto ?? id;

type Filtro = "todos" | "venta" | "suspendidos" | "cancelados" | "finalizados" | "baja";
const FILTROS: { id: Filtro; texto: string }[] = [
  { id: "todos", texto: "Todos" },
  { id: "venta", texto: "A la venta" },
  { id: "suspendidos", texto: "Suspendidos" },
  { id: "cancelados", texto: "Cancelados" },
  { id: "finalizados", texto: "Finalizados" },
  { id: "baja", texto: "Dados de baja" },
];

function estadoDe(e: EventoAdmin): Filtro {
  if (!e.activo) return "baja";
  if (e.evento.situacion === "CANCELADO") return "cancelados";
  if (e.evento.situacion === "SUSPENDIDO") return "suspendidos";
  return eventoFinalizado(e.evento.fecha) ? "finalizados" : "venta";
}

/** Se puede suspender, reprogramar o cancelar si esta activo, no cancelado y no paso (o si esta suspendido). */
const admiteCambioDeSituacion = (e: EventoAdmin) =>
  e.activo && e.evento.situacion !== "CANCELADO" && (e.evento.situacion === "SUSPENDIDO" || !eventoFinalizado(e.evento.fecha));

const VACIO: EventoForm = {
  titulo: "", artista: "", venue: "", ciudad: "Buenos Aires", fecha: "", hora: "21:00", categoria: "concert",
  precio: 0, stock: 0, descripcion: "", imagenId: "", asientosNumerados: false, activo: true,
  logoUrl: "", lineupUrl: "", lineup: "", galeria: "", sitioOficial: "",
};

/** Alta, edicion y baja logica de eventos. Vista compacta: una fila por evento. */
export default function GestionEventos() {
  const [eventos, setEventos] = useState<EventoAdmin[] | null>(null);
  const [error, setError] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [editando, setEditando] = useState<{ id: number | null; datos: EventoForm; conVentas?: boolean } | null>(null);
  const [aviso, setAviso] = useState("");
  const [cambiando, setCambiando] = useState<EventoAdmin | null>(null);

  function cargar() {
    listarEventosAdmin(token()).then((evs) => { setEventos(evs); setError(""); }).catch((e) => setError(mensajeDeError(e, "No se pudieron cargar los eventos.")));
  }
  useEffect(cargar, []);

  async function cambiarActivo(e: EventoAdmin, activo: boolean) {
    if (!activo && !window.confirm(`¿Dar de baja "${e.evento.titulo}"? Deja de venderse; las entradas vendidas siguen siendo válidas.`)) return;
    try {
      if (activo) await editarEvento(token(), e.evento.id, { ...aFormulario(e), activo: true });
      else await darDeBajaEvento(token(), e.evento.id);
      setAviso(activo ? `"${e.evento.titulo}" vuelve a estar a la venta.` : `"${e.evento.titulo}" se dio de baja.`);
      cargar();
    } catch (err) {
      setAviso(err instanceof ApiError ? err.message : "No se pudo guardar el cambio.");
    }
  }

  async function eliminar(e: EventoAdmin) {
    if (!window.confirm(`¿Eliminar "${e.evento.titulo}" para siempre? Se borran también sus reseñas y no se puede deshacer.`)) return;
    try {
      await eliminarEvento(token(), e.evento.id);
      setAviso(`"${e.evento.titulo}" se eliminó.`);
      cargar();
    } catch (err) {
      setAviso(mensajeDeError(err, "No se pudo eliminar el evento."));
    }
  }

  const visibles = (eventos ?? []).filter((e) => filtro === "todos" || estadoDe(e) === filtro);

  return (
    <section aria-labelledby="titulo-eventos">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <h2 id="titulo-eventos" className="sr-only">Eventos</h2>
        <p className="m-0 text-base max-w-[60ch]">Creá, editá o dá de baja eventos. Los dados de baja dejan de venderse, pero las entradas ya vendidas siguen siendo válidas.</p>
        <button type="button" onClick={() => setEditando({ id: null, datos: VACIO })} className="rounded-[10px] px-5 py-3 font-bold border-0 cursor-pointer" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
          + Nuevo evento
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-5" role="group" aria-label="Filtrar eventos">
        {FILTROS.map((f) => {
          const cantidad = (eventos ?? []).filter((e) => f.id === "todos" || estadoDe(e) === f.id).length;
          return (
            <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)} className="rounded-full px-4 py-2 text-sm font-medium cursor-pointer"
              style={{ background: filtro === f.id ? "var(--tp-text)" : "transparent", color: filtro === f.id ? "var(--tp-bg)" : "var(--tp-text)", border: `1.5px solid ${filtro === f.id ? "var(--tp-text)" : "var(--tp-line)"}` }}>
              {f.texto} · {cantidad}
            </button>
          );
        })}
      </div>
      {aviso && <p className="m-0 mb-4 text-sm font-medium" aria-live="polite">{aviso}</p>}
      {error && <p role="alert" className="m-0 mb-4 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>{error}</p>}
      {!eventos && !error && <p>Cargando…</p>}

      <ul className="list-none m-0 p-0 flex flex-col gap-2">
        {visibles.map((e) => {
          const ev = e.evento;
          const capacidad = e.vendidas + ev.stock;
          const estado = estadoDe(e);
          return (
            <li key={ev.id} className="rounded-[16px] p-3 flex flex-wrap items-center gap-x-4 gap-y-2" style={{ background: "var(--tp-surface)", opacity: estado === "baja" ? 0.65 : 1 }}>
              {ev.imagenId ? <img src={urlImagen(ev.imagenId, 160, 160)} alt="" className="w-14 h-14 rounded-[10px] object-cover shrink-0" /> : <span className="w-14 h-14 rounded-[10px] shrink-0" style={{ background: "var(--tp-bg)" }} />}
              <div className="min-w-0 flex-1" style={{ flexBasis: 220 }}>
                <p className="m-0 font-bold truncate">{ev.titulo}</p>
                <p className="m-0 text-sm truncate" style={{ color: "var(--tp-text-2)" }}>
                  {textoCategoria(ev.categoria)} · {ev.situacion === "SUSPENDIDO" ? "fecha a confirmar" : `${ev.fecha} · ${ev.hora}`} · {ev.venue}
                  {(e.reintegradas > 0 || e.reintegrosPendientes > 0) && ` · ${e.reintegradas} reintegrada${e.reintegradas === 1 ? "" : "s"}${e.reintegrosPendientes > 0 ? `, ${e.reintegrosPendientes} en proceso` : ""}`}
                </p>
              </div>
              <span className="text-sm font-semibold w-20">{pesos(ev.precio)}</span>
              <span className="text-sm w-28" title="Vendidas de la capacidad total">{e.vendidas} / {capacidad} vendidas</span>
              <Pastilla estado={estado} reprogramado={ev.situacion === "REPROGRAMADO"} />
              <div className="flex gap-3 ml-auto">
                <button type="button" onClick={() => setEditando({ id: ev.id, datos: aFormulario(e), conVentas: e.vendidas > 0 })} className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-accent)" }}>Editar</button>
                {admiteCambioDeSituacion(e) && (
                  <button type="button" onClick={() => setCambiando(e)} className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-text)" }}>Suspender / reprogramar</button>
                )}
                {e.activo ? (
                  <button type="button" onClick={() => cambiarActivo(e, false)} className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-danger)" }}>Dar de baja</button>
                ) : (
                  <>
                    <button type="button" onClick={() => cambiarActivo(e, true)} className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-text)" }}>Reactivar</button>
                    <button
                      type="button"
                      onClick={() => eliminar(e)}
                      disabled={e.vendidas > 0}
                      title={e.vendidas > 0 ? "Tiene entradas vendidas: no se puede eliminar, queda dado de baja" : "Eliminar para siempre"}
                      className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline p-0 disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                      style={{ color: "var(--tp-danger)" }}
                    >
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
        {eventos && visibles.length === 0 && <li className="text-sm" style={{ color: "var(--tp-text-2)" }}>No hay eventos en este filtro.</li>}
      </ul>

      {editando && (
        <FormularioEvento
          id={editando.id}
          inicial={editando.datos}
          conVentas={editando.conVentas ?? false}
          onCerrar={() => setEditando(null)}
          onGuardado={(titulo, nuevo) => { setEditando(null); setAviso(nuevo ? `Se creó "${titulo}".` : `Se guardaron los cambios de "${titulo}".`); cargar(); }}
        />
      )}

      {cambiando && (
        <CambioSituacion
          evento={cambiando}
          onCerrar={() => setCambiando(null)}
          onHecho={(mensaje) => { setCambiando(null); setAviso(mensaje); cargar(); }}
        />
      )}
    </section>
  );
}

function aFormulario(e: EventoAdmin): EventoForm {
  const ev = e.evento;
  return {
    titulo: ev.titulo, artista: ev.artista, venue: ev.venue, ciudad: ev.ciudad, fecha: ev.fecha, hora: ev.hora, categoria: ev.categoria,
    precio: Number(ev.precio), stock: ev.stock, descripcion: ev.descripcion ?? "", imagenId: ev.imagenId ?? "", asientosNumerados: ev.asientosNumerados, activo: e.activo,
    logoUrl: ev.logoUrl ?? "", lineupUrl: ev.lineupUrl ?? "", lineup: ev.lineup ?? "", galeria: ev.galeria ?? "", sitioOficial: ev.sitioOficial ?? "",
  };
}

function Pastilla({ estado, reprogramado }: { estado: Filtro; reprogramado?: boolean }) {
  const textos: Record<Filtro, string> = { todos: "", venta: reprogramado ? "Reprogramado" : "A la venta", suspendidos: "Suspendido", cancelados: "Cancelado", finalizados: "Finalizado", baja: "De baja" };
  const color = estado === "venta" ? "var(--tp-text)" : estado === "baja" || estado === "cancelados" ? "var(--tp-danger)" : estado === "suspendidos" ? "var(--tp-accent)" : "var(--tp-text-2)";
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold w-24" style={{ background: "var(--tp-bg)", color }}>
      <span className="w-2 h-2 rounded-full" style={{ background: color }} aria-hidden="true" />{textos[estado]}
    </span>
  );
}

interface PropsFormulario {
  id: number | null;
  inicial: EventoForm;
  /** Con entradas vendidas, la fecha se cambia con "Reprogramar" (avisa a los compradores), no editando. */
  conVentas: boolean;
  onCerrar: () => void;
  onGuardado: (titulo: string, nuevo: boolean) => void;
}

/** Ventana con el formulario de alta o edicion. Los errores de validacion vienen del backend (Problem Details). */
function FormularioEvento({ id, inicial, conVentas, onCerrar, onGuardado }: PropsFormulario) {
  const [datos, setDatos] = useState<EventoForm>(inicial);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const dialogo = useRef<HTMLDivElement>(null);
  const set = <K extends keyof EventoForm>(campo: K, valor: EventoForm[K]) => setDatos((d) => ({ ...d, [campo]: valor }));

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogo.current?.querySelector<HTMLInputElement>("input")?.focus();
    return () => { document.body.style.overflow = overflow; };
  }, []);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setGuardando(true);
    try {
      const limpio = { ...datos, imagenId: datos.imagenId.trim(), descripcion: datos.descripcion.trim() };
      if (id === null) await crearEvento(token(), limpio);
      else await editarEvento(token(), id, limpio);
      onGuardado(datos.titulo, id === null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo conectar con el servidor.");
    } finally {
      setGuardando(false);
    }
  }

  const campo = "w-full px-3 py-2.5 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)]";
  const estilo = { background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" };
  const vista = urlImagen(datos.imagenId.trim(), 600, 300);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center sm:p-6" style={{ background: "var(--tp-backdrop)" }} onClick={onCerrar}>
      <div
        ref={dialogo}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-form-evento"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape") onCerrar(); }}
        className="w-full h-full sm:h-auto sm:max-h-[92vh] max-w-[760px] overflow-y-auto sm:rounded-[20px] p-5 sm:p-8"
        style={{ background: "var(--tp-bg)", color: "var(--tp-text)", border: "2px solid var(--tp-line)" }}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <h2 id="titulo-form-evento" className="font-display m-0" style={{ fontSize: 40, lineHeight: 0.9, color: "var(--tp-display)" }}>{id === null ? "Nuevo evento" : "Editar evento"}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer bg-transparent" style={{ border: "2px solid var(--tp-text)", color: "var(--tp-text)" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        <form onSubmit={guardar} className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" }}>
          <Campo etiqueta="Título" ancho><input required value={datos.titulo} onChange={(e) => set("titulo", e.target.value)} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Artista, elenco o line-up" ancho><input required value={datos.artista} onChange={(e) => set("artista", e.target.value)} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Categoría">
            <select value={datos.categoria} onChange={(e) => set("categoria", e.target.value as EventoForm["categoria"])} className={campo} style={estilo}>
              {CATEGORIAS.map((c) => <option key={c.id} value={c.id}>{c.texto}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Recinto">
            <input required list="recintos-conocidos" value={datos.venue} onChange={(e) => set("venue", e.target.value)} className={campo} style={estilo} />
            <datalist id="recintos-conocidos">{NOMBRES_RECINTOS.map((r) => <option key={r} value={r} />)}</datalist>
          </Campo>
          <Campo etiqueta="Ciudad"><input required value={datos.ciudad} onChange={(e) => set("ciudad", e.target.value)} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Fecha" ayuda={conVentas ? "Tiene entradas vendidas: para cambiarla usá \"Suspender / reprogramar\", que avisa a los compradores." : undefined}>
            <input required type="date" disabled={conVentas} value={datos.fecha} onChange={(e) => set("fecha", e.target.value)} className={`${campo} disabled:opacity-60`} style={estilo} />
          </Campo>
          <Campo etiqueta="Hora"><input required type="time" disabled={conVentas} value={datos.hora} onChange={(e) => set("hora", e.target.value)} className={`${campo} disabled:opacity-60`} style={estilo} /></Campo>
          <Campo etiqueta="Precio base ($)" ayuda="Campo general. Los demás sectores se calculan a partir de este."><input required type="number" min={1} step={100} value={datos.precio || ""} onChange={(e) => set("precio", Number(e.target.value))} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Entradas disponibles"><input required type="number" min={0} value={datos.stock} onChange={(e) => set("stock", Number(e.target.value))} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Descripción" ancho><textarea rows={3} maxLength={255} value={datos.descripcion} onChange={(e) => set("descripcion", e.target.value)} className={`${campo} resize-none`} style={estilo} /></Campo>
          <Campo etiqueta="Imagen" ancho ayuda="Pegá la URL de una imagen o el ID de una foto de Unsplash.">
            <input value={datos.imagenId} onChange={(e) => set("imagenId", e.target.value)} placeholder="https://…" className={campo} style={estilo} />
          </Campo>
          {vista && <img src={vista} alt="Vista previa de la imagen" className="w-full h-36 object-cover rounded-[12px]" style={{ gridColumn: "1 / -1" }} />}
          <details className="rounded-[12px] px-4 py-3" style={{ gridColumn: "1 / -1", border: "2px solid var(--tp-line)" }} open={!!(datos.logoUrl || datos.lineup || datos.galeria)}>
            <summary className="cursor-pointer font-medium">Ficha del festival (opcional): logo, line-up y fotos</summary>
            <div className="grid gap-4 mt-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))" }}>
              <Campo etiqueta="Logo (URL)"><input value={datos.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} placeholder="https://…" className={campo} style={estilo} /></Campo>
              <Campo etiqueta="Afiche del line-up (URL)"><input value={datos.lineupUrl} onChange={(e) => set("lineupUrl", e.target.value)} placeholder="https://…" className={campo} style={estilo} /></Campo>
              <Campo etiqueta="Sitio oficial" ancho><input value={datos.sitioOficial} onChange={(e) => set("sitioOficial", e.target.value)} placeholder="https://…" className={campo} style={estilo} /></Campo>
              <Campo etiqueta="Line-up" ancho ayuda='Un grupo por línea: "Sábado 28: Artista, Artista, …". El primer grupo se destaca.'>
                <textarea rows={4} maxLength={4000} value={datos.lineup} onChange={(e) => set("lineup", e.target.value)} className={`${campo} resize-y`} style={estilo} />
              </Campo>
              <Campo etiqueta="Fotos de ediciones anteriores" ancho ayuda='Una por línea: "URL | epígrafe | autor y licencia".'>
                <textarea rows={4} maxLength={4000} value={datos.galeria} onChange={(e) => set("galeria", e.target.value)} className={`${campo} resize-y`} style={estilo} />
              </Campo>
            </div>
          </details>
          <label className="flex items-center gap-3 text-base cursor-pointer" style={{ gridColumn: "1 / -1" }}>
            <input type="checkbox" checked={datos.asientosNumerados} onChange={(e) => set("asientosNumerados", e.target.checked)} className="w-5 h-5" style={{ accentColor: "var(--tp-accent)" }} />
            Asientos numerados (se elige butaca en el mapa)
          </label>

          {error && <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ gridColumn: "1 / -1", border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>{error}</p>}

          <div className="flex flex-wrap gap-3 justify-end" style={{ gridColumn: "1 / -1" }}>
            <button type="button" onClick={onCerrar} className="rounded-[10px] px-5 py-3 font-medium cursor-pointer bg-transparent" style={{ border: "2px solid var(--tp-line)", color: "var(--tp-text)" }}>Cancelar</button>
            <button type="submit" disabled={guardando} className="rounded-[10px] px-6 py-3 font-bold border-0 cursor-pointer disabled:cursor-wait" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
              {guardando ? "Guardando…" : id === null ? "Crear evento" : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

function Campo({ etiqueta, ayuda, ancho, children }: { etiqueta: string; ayuda?: string; ancho?: boolean; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5" style={ancho ? { gridColumn: "1 / -1" } : undefined}>
      <span className="text-sm font-medium uppercase tracking-[0.06em]">{etiqueta}</span>
      {children}
      {ayuda && <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>{ayuda}</span>}
    </label>
  );
}

type Accion = "suspender" | "reprogramar" | "cancelar";

/**
 * Suspender (fecha a confirmar), reprogramar (fecha nueva) o cancelar (reintegro automatico) un evento.
 * Cada compra recibe un aviso por mail; en la cancelacion, ademas, su reintegro entra a la cola.
 */
function CambioSituacion({ evento: e, onCerrar, onHecho }: { evento: EventoAdmin; onCerrar: () => void; onHecho: (mensaje: string) => void }) {
  const ev = e.evento;
  const acciones: { id: Accion; texto: string }[] = [
    ...(ev.situacion !== "SUSPENDIDO" ? [{ id: "suspender" as const, texto: "Suspender" }] : []),
    { id: "reprogramar", texto: "Reprogramar" },
    { id: "cancelar", texto: "Cancelar evento" },
  ];
  const [accion, setAccion] = useState<Accion>(acciones[0].id);
  const [motivo, setMotivo] = useState("");
  const [fecha, setFecha] = useState("");
  const [hora, setHora] = useState(ev.hora);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const compradores = e.vendidas > 0 ? `${e.vendidas} ${e.vendidas === 1 ? "entrada vendida" : "entradas vendidas"}` : "sin entradas vendidas";

  useEffect(() => {
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);

  async function confirmar() {
    setError("");
    if (accion === "cancelar" && !window.confirm(`¿Cancelar "${ev.titulo}"? No se puede deshacer: se devuelve el dinero de todas las compras.`)) return;
    setEnviando(true);
    try {
      if (accion === "suspender") await suspenderEvento(token(), ev.id, motivo.trim());
      else if (accion === "reprogramar") await reprogramarEvento(token(), ev.id, fecha, hora);
      else await cancelarEvento(token(), ev.id, motivo.trim());
      onHecho(accion === "suspender" ? `"${ev.titulo}" quedó suspendido. Avisamos por mail a quienes compraron.`
        : accion === "reprogramar" ? `"${ev.titulo}" tiene fecha nueva. Avisamos por mail a quienes compraron.`
        : `"${ev.titulo}" se canceló. Los reintegros se procesan en la cola (mirá Mensajería).`);
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo guardar el cambio."));
    } finally {
      setEnviando(false);
    }
  }

  const campo = "w-full px-3 py-2.5 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)]";
  const estilo = { background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" };
  const explicacion: Record<Accion, string> = {
    suspender: "La venta se pausa y el evento se muestra con \"fecha a confirmar\". Las entradas siguen valiendo y cada comprador puede pedir el reintegro.",
    reprogramar: "El evento pasa a la fecha nueva y la venta se reabre. Las entradas siguen valiendo; quien no pueda ir puede pedir el reintegro.",
    cancelar: "El evento se cancela para siempre y se devuelve el dinero de todas las compras, de forma automática, por la cola de reintegros.",
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center sm:p-6" style={{ background: "var(--tp-backdrop)" }} onClick={onCerrar}>
      <div role="dialog" aria-modal="true" aria-labelledby="titulo-situacion" onClick={(x) => x.stopPropagation()} onKeyDown={(x) => { if (x.key === "Escape") onCerrar(); }}
        className="w-full h-full sm:h-auto max-w-[620px] overflow-y-auto sm:rounded-[20px] p-5 sm:p-8" style={{ background: "var(--tp-bg)", color: "var(--tp-text)", border: "2px solid var(--tp-line)" }}>
        <p className="m-0 mb-2 text-sm font-medium uppercase tracking-[0.08em]">{ev.titulo}</p>
        <h2 id="titulo-situacion" className="font-display m-0 mb-5" style={{ fontSize: 40, lineHeight: 0.9, color: "var(--tp-display)" }}>Cambiar situación</h2>

        <div role="radiogroup" aria-label="Qué hacer con el evento" className="flex flex-wrap gap-2 mb-4">
          {acciones.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={accion === a.id} onClick={() => { setAccion(a.id); setError(""); }} className="rounded-full px-4 py-2 text-sm font-semibold cursor-pointer"
              style={{ background: accion === a.id ? (a.id === "cancelar" ? "var(--tp-danger)" : "var(--tp-text)") : "transparent", color: accion === a.id ? "var(--tp-bg)" : "var(--tp-text)", border: `1.5px solid ${accion === a.id ? "transparent" : "var(--tp-line)"}` }}>
              {a.texto}
            </button>
          ))}
        </div>
        <p className="m-0 mb-1 text-base">{explicacion[accion]}</p>
        <p className="m-0 mb-5 text-sm" style={{ color: "var(--tp-text-2)" }}>Este evento tiene {compradores}{e.vendidas > 0 ? ": cada comprador recibe un mail." : "."}</p>

        {accion === "reprogramar" ? (
          <div className="grid gap-3 mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
            <label className="flex flex-col gap-1.5"><span className="text-sm font-medium uppercase tracking-[0.06em]">Nueva fecha</span><input type="date" value={fecha} onChange={(x) => setFecha(x.target.value)} className={campo} style={estilo} /></label>
            <label className="flex flex-col gap-1.5"><span className="text-sm font-medium uppercase tracking-[0.06em]">Hora</span><input type="time" value={hora} onChange={(x) => setHora(x.target.value)} className={campo} style={estilo} /></label>
          </div>
        ) : (
          <label className="flex flex-col gap-1.5 mb-5">
            <span className="text-sm font-medium uppercase tracking-[0.06em]">Motivo (se incluye en el mail)</span>
            <input value={motivo} maxLength={255} onChange={(x) => setMotivo(x.target.value)} placeholder={accion === "cancelar" ? "Por ejemplo: problemas de salud del artista" : "Por ejemplo: alerta meteorológica"} className={campo} style={estilo} />
          </label>
        )}

        {error && <p role="alert" className="m-0 mb-4 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>{error}</p>}
        <div className="flex flex-wrap gap-3 justify-end">
          <button type="button" onClick={onCerrar} className="rounded-[10px] px-5 py-3 font-medium cursor-pointer bg-transparent" style={{ border: "2px solid var(--tp-line)", color: "var(--tp-text)" }}>Volver</button>
          <button type="button" onClick={confirmar} disabled={enviando || (accion === "reprogramar" && (!fecha || !hora))} className="rounded-[10px] px-6 py-3 font-bold border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            style={{ background: accion === "cancelar" ? "var(--tp-danger)" : "var(--tp-accent)", color: accion === "cancelar" ? "var(--tp-bg)" : "var(--tp-on-accent)" }}>
            {enviando ? "Guardando…" : accion === "suspender" ? "Suspender y avisar" : accion === "reprogramar" ? "Reprogramar y avisar" : "Cancelar y devolver"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
