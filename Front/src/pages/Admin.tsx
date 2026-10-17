import { useCallback, useEffect, useState, type ReactNode } from "react";
import GestionEventos from "../components/admin/GestionEventos";
import { ApiError, obtenerMensajeria, obtenerResumenAdmin, reintentarDlq, type MensajeriaAdmin, type ResumenAdmin } from "../api";

type Pestana = "resumen" | "eventos" | "mensajeria";

const token = () => localStorage.getItem("ticketpass_token");
const pesos = (n: number) => `$${Number(n).toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
const numero = (n: number) => Number(n).toLocaleString("es-AR");
const hora = (iso: string | null) => (iso ? new Date(iso).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—");
const fechaCorta = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("es-AR", { day: "numeric", month: "short" });
const etiqueta = "text-sm font-medium uppercase tracking-[0.08em]";
const plural = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`;
const detallePeriodo = (p: { entradas: number; compras: number }) => `${plural(p.entradas, "entrada", "entradas")} en ${plural(p.compras, "compra", "compras")}`;

function mensajeError(e: unknown) {
  if (e instanceof ApiError) return e.status === 403 ? "Tu cuenta no tiene permisos de administración." : e.message;
  return "No se pudo conectar con el servidor.";
}

/** Panel de administracion: resumen de ventas y estado de la integracion asincronica (broker, outbox, DLQ, SOAP). */
export default function Admin() {
  const [pestana, setPestana] = useState<Pestana>("resumen");

  return (
    <main className="min-h-screen pt-28 pb-20" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10">
        <p className={`${etiqueta} m-0 mb-3`}>Panel interno</p>
        <h1 className="font-display m-0" style={{ fontSize: "clamp(40px, 8vw, 120px)", lineHeight: 0.88, color: "var(--tp-display)" }}>Administración</h1>

        <div role="tablist" aria-label="Secciones del panel" className="flex flex-wrap gap-2 mt-8 mb-10">
          {([["resumen", "Resumen"], ["eventos", "Eventos"], ["mensajeria", "Integración y mensajería"]] as const).map(([id, texto]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestana === id}
              onClick={() => setPestana(id)}
              className="px-[18px] py-2.5 rounded-full text-sm font-medium border-0 cursor-pointer"
              style={{ background: pestana === id ? "var(--tp-text)" : "var(--tp-surface)", color: pestana === id ? "var(--tp-bg)" : "var(--tp-text)" }}
            >
              {texto}
            </button>
          ))}
        </div>

        {pestana === "resumen" && <PanelResumen />}
        {pestana === "eventos" && <GestionEventos />}
        {pestana === "mensajeria" && <PanelMensajeria />}
      </div>
    </main>
  );
}

// ---------------------------------------------------------------- Resumen

function PanelResumen() {
  const [datos, setDatos] = useState<ResumenAdmin | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    obtenerResumenAdmin(token()).then(setDatos).catch((e) => setError(mensajeError(e)));
  }, []);

  if (error) return <Aviso>{error}</Aviso>;
  if (!datos) return <p>Cargando…</p>;

  return (
    <>
      <div className="grid gap-4 mb-12" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
        <Dato titulo="Recaudación de hoy" valor={pesos(datos.hoy.recaudacion)} detalle={detallePeriodo(datos.hoy)} />
        <Dato titulo="Recaudación del mes" valor={pesos(datos.mes.recaudacion)} detalle={detallePeriodo(datos.mes)} />
        <Dato titulo="Usuarios" valor={numero(datos.usuarios)} detalle={`${numero(datos.usuariosVerificados)} con el mail validado`} />
        <Dato titulo="Suscriptos a novedades" valor={numero(datos.suscriptos)} detalle="Noticias, promociones o sorteos" />
      </div>

      <h2 className="font-display m-0 mb-5" style={{ fontSize: 40, lineHeight: 0.9, color: "var(--tp-display)" }}>Próximos eventos</h2>
      {datos.proximosEventos.length === 0 ? (
        <p>No hay eventos próximos.</p>
      ) : (
        <ul className="list-none m-0 p-0 flex flex-col gap-3">
          {datos.proximosEventos.map((e) => {
            const porcentaje = e.capacidad > 0 ? Math.round((e.vendidas / e.capacidad) * 100) : 0;
            // "Por agotarse": vendido en un 80 % o con 20 entradas o menos
            const poco = porcentaje >= 80 || (e.stock > 0 && e.stock <= 20) || e.stock === 0;
            return (
              <li key={e.id} className="rounded-[20px] p-5" style={{ background: "var(--tp-surface)" }}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 mb-3">
                  <p className="m-0 text-lg font-bold">{e.titulo}</p>
                  <p className="m-0 text-sm" style={{ color: "var(--tp-text-2)" }}>{fechaCorta(e.fecha)} · {e.venue}</p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--tp-bg)" }} role="progressbar" aria-valuenow={porcentaje} aria-valuemin={0} aria-valuemax={100} aria-label={`Ocupación de ${e.titulo}`}>
                    <div className="h-full rounded-full" style={{ width: `${porcentaje}%`, background: poco ? "var(--tp-danger)" : "var(--tp-accent)" }} />
                  </div>
                  <span className="text-sm font-bold shrink-0 w-12 text-right">{porcentaje}%</span>
                </div>
                <p className="m-0 mt-2 text-sm" style={{ color: "var(--tp-text-2)" }}>
                  {numero(e.vendidas)} vendidas de {numero(e.capacidad)} · {e.stock === 0 ? <strong style={{ color: "var(--tp-danger)" }}>agotado</strong> : poco ? <strong style={{ color: "var(--tp-danger)" }}>quedan {numero(e.stock)}</strong> : `quedan ${numero(e.stock)}`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

// ---------------------------------------------------------------- Mensajeria

function PanelMensajeria() {
  const [datos, setDatos] = useState<MensajeriaAdmin | null>(null);
  const [error, setError] = useState("");
  const [enVivo, setEnVivo] = useState(true);
  const [actualizado, setActualizado] = useState<Date | null>(null);
  const [aviso, setAviso] = useState("");
  const [reintentando, setReintentando] = useState(false);

  const cargar = useCallback(() => {
    obtenerMensajeria(token())
      .then((d) => { setDatos(d); setError(""); setActualizado(new Date()); })
      .catch((e) => setError(mensajeError(e)));
  }, []);

  // En vivo: se actualiza cada 3 segundos para ver los mensajes pasar mientras se hace una compra
  useEffect(() => {
    cargar();
    if (!enVivo) return;
    const t = setInterval(cargar, 3000);
    return () => clearInterval(t);
  }, [enVivo, cargar]);

  async function reintentar() {
    setReintentando(true);
    try {
      const r = await reintentarDlq(token());
      setAviso(r.reintentados === 0 ? "No había mensajes para reintentar." : `${r.reintentados} ${r.reintentados === 1 ? "mensaje volvió" : "mensajes volvieron"} a su cola.`);
      cargar();
    } catch (e) {
      setAviso(mensajeError(e));
    } finally {
      setReintentando(false);
    }
  }

  if (error && !datos) return <Aviso>{error}</Aviso>;
  if (!datos) return <p>Cargando…</p>;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <p className="m-0 text-lg max-w-[60ch]">
          Cada compra guarda sus eventos en el <strong>outbox</strong>; el relay los publica en el tópico <strong>{datos.topico}</strong> y cada suscripción los recibe por separado.
        </p>
        <div className="flex items-center gap-3 text-sm">
          <span aria-live="polite" style={{ color: "var(--tp-text-2)" }}>Actualizado {actualizado ? hora(actualizado.toISOString()) : "—"}</span>
          <button
            type="button"
            role="switch"
            aria-checked={enVivo}
            onClick={() => setEnVivo((v) => !v)}
            className="rounded-full px-4 py-2 font-medium cursor-pointer"
            style={{ background: enVivo ? "var(--tp-accent)" : "transparent", color: enVivo ? "var(--tp-on-accent)" : "var(--tp-text)", border: `1.5px solid ${enVivo ? "var(--tp-accent)" : "var(--tp-line)"}` }}
          >
            {enVivo ? "● En vivo" : "En pausa"}
          </button>
          {!enVivo && (
            <button type="button" onClick={cargar} className="rounded-full px-4 py-2 font-medium cursor-pointer bg-transparent" style={{ border: "1.5px solid var(--tp-line)", color: "var(--tp-text)" }}>
              Actualizar
            </button>
          )}
        </div>
      </div>
      {error && <Aviso>{error}</Aviso>}

      {/* Flujo: outbox -> topico -> suscripciones */}
      <div className="grid gap-4 items-stretch mb-12" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
        <Tarjeta titulo="Outbox" subtitulo="Eventos guardados junto con la compra">
          <Cifras items={[["Pendientes", datos.outbox.pendientes], ["Publicados", datos.outbox.publicados]]} />
        </Tarjeta>
        {datos.colas.map((c) => (
          <Tarjeta key={c.nombre} titulo={c.nombre} subtitulo={c.descripcion} marca={c.consumidores > 0 ? "Escuchando" : "Sin consumidor"} marcaOk={c.consumidores > 0}>
            <Cifras items={[["En cola", c.pendientes], ["Recibidos", c.recibidos], ["Consumidos", c.consumidos]]} />
          </Tarjeta>
        ))}
      </div>

      {/* DLQ */}
      <section className="rounded-[20px] p-6 mb-12" style={{ background: "var(--tp-surface)", border: datos.dlq.mensajes > 0 ? "2px solid var(--tp-danger)" : "2px solid transparent" }} aria-labelledby="titulo-dlq">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="titulo-dlq" className="font-display m-0" style={{ fontSize: 36, lineHeight: 0.9, color: datos.dlq.mensajes > 0 ? "var(--tp-danger)" : "var(--tp-display)" }}>
              Cola de errores (DLQ) · {numero(datos.dlq.mensajes)}
            </h2>
            <p className="m-0 mt-2 text-base max-w-[70ch]">
              Mensajes que fallaron 5 veces seguidas (reintentos a los 5, 10, 20 y 40 segundos). Cuando el problema se resuelve, por ejemplo el servidor de correo vuelve a funcionar, se pueden reintentar.
            </p>
          </div>
          <button
            type="button"
            onClick={reintentar}
            disabled={reintentando || datos.dlq.mensajes === 0}
            className="rounded-[10px] px-5 py-3 font-bold border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
          >
            {reintentando ? "Reintentando…" : "Reintentar todos"}
          </button>
        </div>
        {aviso && <p className="m-0 mt-3 text-sm font-medium" aria-live="polite">{aviso}</p>}
        {datos.dlq.ultimos.length > 0 && (
          <Tabla
            columnas={["Evento", "Cola", "Fecha", "Motivo del fallo", "Contenido"]}
            filas={datos.dlq.ultimos.map((m) => [
              m.tipo ?? "—",
              m.colaOriginal ?? "—",
              hora(m.fecha),
              <span key="m" className="text-xs font-medium" style={{ color: "var(--tp-danger)" }}>{m.motivo ?? "Sin registro (falló antes de esta versión)"}</span>,
              <code key="c" className="text-xs break-all">{m.contenido ?? "—"}</code>,
            ])}
          />
        )}
      </section>

      <div className="grid gap-10" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 520px), 1fr))" }}>
        <section aria-labelledby="titulo-outbox">
          <h2 id="titulo-outbox" className="font-display m-0 mb-4" style={{ fontSize: 32, lineHeight: 0.9, color: "var(--tp-display)" }}>Últimos eventos</h2>
          <Tabla
            columnas={["#", "Evento", "Estado", "Creado", "Publicado"]}
            filas={datos.outbox.ultimos.map((e) => [
              e.id,
              e.tipo,
              <Estado key="e" ok={e.estado === "PUBLICADO"} texto={e.estado === "PUBLICADO" ? "Publicado" : `Pendiente (${e.intentos})`} />,
              hora(e.creado),
              hora(e.publicado),
            ])}
            vacio="Todavía no hubo eventos."
          />
        </section>
        <section aria-labelledby="titulo-soap">
          <h2 id="titulo-soap" className="font-display m-0 mb-4" style={{ fontSize: 32, lineHeight: 0.9, color: "var(--tp-display)" }}>Notificaciones SOAP</h2>
          <Tabla
            columnas={["Código", "Destinatario", "Canal", "Hora"]}
            filas={datos.notificacionesSoap.map((n) => [n.codigo, n.destinatario, n.tipo, hora(n.fecha)])}
            vacio="El servicio SOAP todavía no registró notificaciones."
          />
        </section>
      </div>
    </>
  );
}

// ---------------------------------------------------------------- Piezas

function Dato({ titulo, valor, detalle }: { titulo: string; valor: string; detalle: string }) {
  return (
    <div className="rounded-[20px] p-6" style={{ background: "var(--tp-surface)" }}>
      <p className="m-0 text-sm" style={{ color: "var(--tp-text-2)" }}>{titulo}</p>
      <p className="font-display m-0 mt-2" style={{ fontSize: 44, lineHeight: 1, color: "var(--tp-display)" }}>{valor}</p>
      <p className="m-0 mt-2 text-sm" style={{ color: "var(--tp-text-2)" }}>{detalle}</p>
    </div>
  );
}

function Tarjeta({ titulo, subtitulo, marca, marcaOk, children }: { titulo: string; subtitulo: string; marca?: string; marcaOk?: boolean; children: ReactNode }) {
  return (
    <div className="rounded-[20px] p-5 flex flex-col" style={{ background: "var(--tp-surface)" }}>
      <div className="flex items-start justify-between gap-2">
        <p className="m-0 text-lg font-bold">{titulo}</p>
        {marca && <Estado ok={!!marcaOk} texto={marca} />}
      </div>
      <p className="m-0 mt-1 mb-4 text-sm" style={{ color: "var(--tp-text-2)" }}>{subtitulo}</p>
      <div className="mt-auto">{children}</div>
    </div>
  );
}

function Cifras({ items }: { items: [string, number][] }) {
  return (
    <dl className="m-0 grid gap-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
      {items.map(([t, v]) => (
        <div key={t}>
          <dt className="text-xs" style={{ color: "var(--tp-text-2)" }}>{t}</dt>
          <dd className="m-0 font-display" style={{ fontSize: 32, lineHeight: 1, color: "var(--tp-display)" }}>{numero(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

function Estado({ ok, texto }: { ok: boolean; texto: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0" style={{ background: "var(--tp-bg)", color: ok ? "var(--tp-text)" : "var(--tp-danger)" }}>
      <span className="w-2 h-2 rounded-full" style={{ background: ok ? "var(--tp-text)" : "var(--tp-danger)" }} aria-hidden="true" />
      {texto}
    </span>
  );
}

function Tabla({ columnas, filas, vacio }: { columnas: string[]; filas: ReactNode[][]; vacio?: string }) {
  if (filas.length === 0) return <p className="m-0 mt-2 text-sm" style={{ color: "var(--tp-text-2)" }}>{vacio}</p>;
  return (
    <div className="overflow-x-auto mt-4">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>{columnas.map((c) => <th key={c} scope="col" className="text-left font-semibold py-2 pr-4" style={{ borderBottom: "2px solid var(--tp-line)", color: "var(--tp-text-2)" }}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((f, i) => (
            <tr key={i}>{f.map((celda, j) => <td key={j} className="py-2.5 pr-4 align-top" style={{ borderBottom: "1px solid var(--tp-line)" }}>{celda}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Aviso({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="m-0 mb-6 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>
      {children}
    </p>
  );
}
