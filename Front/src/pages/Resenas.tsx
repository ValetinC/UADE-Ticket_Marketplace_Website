import { useEffect, useState } from "react";
import { IconoEstrella, IconoVacio } from "../components/Iconos";
import Estrellas from "../components/resenas/Estrellas";
import FormularioResena from "../components/resenas/FormularioResena";
import TarjetaResena from "../components/resenas/TarjetaResena";
import { listarResenas, mensajeDeError } from "../api";
import type { Page, Review, Ticket } from "../types";

interface Props {
  onNavigate: (page: Page, id?: string) => void;
  /** Admin o vista previa: se leen las reseñas pero no se escriben, votan ni reportan. */
  soloLectura: boolean;
  tickets: Ticket[] | null;
}

export default function Resenas({ onNavigate, soloLectura, tickets }: Props) {
  const [resenas, setResenas] = useState<Review[] | null>(null);
  const [eventos, setEventos] = useState<{ id: string; titulo: string }[]>([]);
  const [error, setError] = useState("");
  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [filtro, setFiltro] = useState<number | "todas">("todas");

  useEffect(() => {
    listarResenas().then(setResenas).catch((e) => { setResenas([]); setError(mensajeDeError(e, "No se pudieron cargar las reseñas.")); });
  }, []);

  useEffect(() => {
    const eventosComprados = new Map<string, string>();
    for (const ticket of tickets ?? []) {
      if (ticket.estadoVenta === "CONFIRMADA") eventosComprados.set(ticket.eventId, ticket.eventTitle);
    }
    for (const resena of resenas ?? []) {
      if (resena.esMia) eventosComprados.delete(String(resena.eventoId));
    }
    setEventos([...eventosComprados].map(([id, titulo]) => ({ id, titulo })));
  }, [tickets, resenas]);

  const lista = resenas ?? [];
  const conResenas = [...new Map(lista.map((r) => [r.eventoId, r.evento])).entries()];
  const visibles = filtro === "todas" ? lista : lista.filter((r) => r.eventoId === filtro);
  const distribucion = [5, 4, 3, 2, 1].map((n) => {
    const cantidad = lista.filter((r) => r.rating === n).length;
    return { n, cantidad, pct: lista.length ? Math.round((cantidad / lista.length) * 100) : 0 };
  });
  const promedio = lista.length ? lista.reduce((s, r) => s + r.rating, 0) / lista.length : 0;

  const actualizar = (r: Review) => setResenas((prev) => (prev ?? []).map((x) => (x.id === r.id ? r : x)));
  const quitar = (id: number) => setResenas((prev) => (prev ?? []).filter((x) => x.id !== id));
  const chip = (activo: boolean) => ({
    background: activo ? "var(--tp-accent)" : "var(--tp-surface)",
    color: activo ? "var(--tp-on-accent)" : "var(--tp-text-2)",
    border: `1px solid ${activo ? "transparent" : "var(--tp-line)"}`,
  });

  return (
    <div className="min-h-screen pt-24 pb-20" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: "var(--tp-accent)" }}>Opiniones de la comunidad</p>
            <h1 className="font-display m-0" style={{ fontSize: "clamp(64px, 10vw, 160px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Reseñas</h1>
          </div>
          {!soloLectura && (
            <button type="button" disabled={eventos.length === 0} onClick={() => setMostrarFormulario((v) => !v)} className="px-5 py-3 rounded-xl font-semibold text-sm border-0 cursor-pointer disabled:cursor-not-allowed" style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)", opacity: eventos.length === 0 ? 0.55 : 1 }}>
              + Nueva reseña
            </button>
          )}
        </div>

        <div className="mb-8 p-6 rounded-2xl flex flex-wrap items-center gap-6" style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)" }}>
          <div>
            <p className="font-display m-0" style={{ fontSize: 64, lineHeight: 1 }}>{lista.length ? promedio.toFixed(1) : "—"}</p>
            <Estrellas valor={promedio} />
            <p className="text-xs mt-2 mb-0" style={{ color: "var(--tp-text-2)" }}>{lista.length} {lista.length === 1 ? "reseña" : "reseñas"} en total</p>
          </div>
          <div className="flex-1 space-y-2" style={{ minWidth: 200 }}>
            {distribucion.map((d) => (
              <div key={d.n} className="flex items-center gap-2">
                <span className="text-xs w-3 text-right" style={{ color: "var(--tp-text-2)" }}>{d.n}</span>
                <div className="flex-1 h-1.5 rounded-full" style={{ background: "var(--tp-line)" }}>
                  <div className="h-1.5 rounded-full" style={{ width: `${d.pct}%`, background: "var(--tp-accent)" }} />
                </div>
                <span className="text-xs w-6" style={{ color: "var(--tp-text-2)" }}>{d.cantidad}</span>
              </div>
            ))}
          </div>
        </div>

        {mostrarFormulario && (
          eventos.length === 0 ? (
            <div className="mb-6 p-5 rounded-2xl text-sm" style={{ background: "var(--tp-surface)", border: "1px solid var(--tp-line)", color: "var(--tp-text-2)" }}>
              Solo podés reseñar eventos que tengan una entrada confirmada en Mis Tickets.
            </div>
          ) : (
            <FormularioResena
              eventos={eventos}
              onCreada={(r) => { setResenas((prev) => [r, ...(prev ?? [])]); setMostrarFormulario(false); }}
              onCancelar={() => setMostrarFormulario(false)}
            />
          )
        )}

        {conResenas.length > 1 && (
          <div className="flex gap-2 flex-wrap mb-6" role="group" aria-label="Filtrar por evento">
            <button type="button" aria-pressed={filtro === "todas"} onClick={() => setFiltro("todas")} className="px-4 py-2 rounded-full text-sm font-medium cursor-pointer" style={chip(filtro === "todas")}>Todas</button>
            {conResenas.map(([id, titulo]) => (
              <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)} className="px-4 py-2 rounded-full text-sm font-medium cursor-pointer truncate max-w-56" style={chip(filtro === id)}>
                {titulo}
              </button>
            ))}
          </div>
        )}

        {error && <p role="alert" style={{ color: "var(--tp-danger)" }}>{error}</p>}
        {resenas === null ? (
          <p>Cargando…</p>
        ) : visibles.length === 0 ? (
          <div className="text-center py-16" style={{ color: "var(--tp-text-2)" }}>
            <IconoVacio><IconoEstrella tamano={34} /></IconoVacio>
            <p className="text-lg" style={{ color: "var(--tp-text)" }}>No hay reseñas todavía</p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibles.map((r) => (
              <TarjetaResena key={r.id} resena={r} puedeInteractuar={!soloLectura} onIrAEvento={(id) => onNavigate("event-detail", String(id))} onActualizada={actualizar} onEliminada={quitar} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
