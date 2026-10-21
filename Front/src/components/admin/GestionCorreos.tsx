import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  enviarCorreoManual, listarEnviosCorreo, mensajeDeError, obtenerAudienciaCorreos,
  type AudienciaCorreos, type EnvioCorreo, type EnvioCorreoForm, type TemaSuscripcion,
} from "../../api";

const TEMAS: { id: TemaSuscripcion; texto: string }[] = [
  { id: "promociones", texto: "Promociones" },
  { id: "noticias", texto: "Noticias" },
  { id: "sorteos", texto: "Sorteos de entradas" },
];

const VACIO: EnvioCorreoForm = { destino: "persona", email: "", temas: [], asunto: "", mensaje: "", textoBoton: "", urlBoton: "" };

const campo = "w-full px-3 py-2.5 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)]";
const estilo = { background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" };
const fechaHora = (iso: string) => new Date(iso).toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Correos escritos a mano: a una persona (cliente o cualquier direccion) o a los suscriptores de uno o mas temas.
 * El backend los manda de a uno por la cola de correos; el historial muestra cuantos ya salieron.
 */
export default function GestionCorreos() {
  const [audiencia, setAudiencia] = useState<AudienciaCorreos | null>(null);
  const [envios, setEnvios] = useState<EnvioCorreo[]>([]);
  const [datos, setDatos] = useState<EnvioCorreoForm>(VACIO);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const set = <K extends keyof EnvioCorreoForm>(k: K, v: EnvioCorreoForm[K]) => { setDatos((d) => ({ ...d, [k]: v })); setConfirmando(false); };

  const cargarEnvios = useCallback(() => listarEnviosCorreo().then(setEnvios).catch(() => {}), []);

  useEffect(() => {
    obtenerAudienciaCorreos().then(setAudiencia).catch((e) => setError(mensajeDeError(e, "No se pudieron cargar los destinatarios.")));
    cargarEnvios();
  }, [cargarEnvios]);

  // Mientras haya correos en la cola, el historial se actualiza solo
  const enCurso = envios.some((e) => e.enviados < e.destinatarios);
  useEffect(() => {
    if (!enCurso) return;
    const t = setInterval(cargarEnvios, 2000);
    return () => clearInterval(t);
  }, [enCurso, cargarEnvios]);

  // Suscriptores (con el correo validado) que reciben el envio: cada persona una sola vez aunque tenga varios temas
  const cantidad = useMemo(() => {
    if (datos.destino === "persona") return datos.email.trim() ? 1 : 0;
    return (audiencia?.usuarios ?? []).filter((u) => u.verificado && datos.temas.some((t) => u[t])).length;
  }, [datos.destino, datos.email, datos.temas, audiencia]);

  const cuenta = audiencia?.usuarios.find((u) => u.email.toLowerCase() === datos.email.trim().toLowerCase());

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setError("");
    setAviso("");
    // A los suscriptores se pide una segunda confirmacion: es un envio masivo
    if (datos.destino === "suscriptores" && !confirmando) { setConfirmando(true); return; }
    setEnviando(true);
    try {
      const envio = await enviarCorreoManual({ ...datos, temas: datos.destino === "suscriptores" ? datos.temas : [] });
      setAviso(envio.destinatarios === 1 ? `Listo: el correo para ${envio.destino} quedó en la cola de envío.`
        : `Listo: ${envio.destinatarios} correos quedaron en la cola. Salen de a uno; el avance se ve en "Enviados".`);
      setDatos((d) => ({ ...VACIO, destino: d.destino, temas: d.temas }));
      setConfirmando(false);
      cargarEnvios();
    } catch (err) {
      setError(mensajeDeError(err, "No se pudo enviar el correo."));
      setConfirmando(false);
    } finally {
      setEnviando(false);
    }
  }

  const textoBoton = enviando ? "Enviando…"
    : datos.destino === "persona" ? "Enviar correo"
    : confirmando ? `Confirmar: enviar a ${cantidad} ${cantidad === 1 ? "persona" : "personas"}`
    : `Enviar a ${cantidad} ${cantidad === 1 ? "suscriptor" : "suscriptores"}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
      <section aria-labelledby="titulo-nuevo-correo" className="lg:col-span-2">
        <h2 id="titulo-nuevo-correo" className="font-display m-0 mb-2" style={{ fontSize: 40, lineHeight: 0.9, color: "var(--tp-display)" }}>Nuevo correo</h2>
        <p className="m-0 mb-6 text-base max-w-[62ch]">Sale con el diseño de TicketPass. Se envía por la misma cola que el resto de los correos, así que si el servidor de correo falla se reintenta solo.</p>

        <form onSubmit={enviar} className="flex flex-col gap-5">
          <fieldset className="m-0 p-0 border-0">
            <legend className="text-sm font-medium uppercase tracking-[0.06em] mb-2">Para</legend>
            <div className="flex flex-wrap gap-2" role="group">
              {([["persona", "Una persona"], ["suscriptores", "Suscriptores"]] as const).map(([id, texto]) => (
                <button key={id} type="button" aria-pressed={datos.destino === id} onClick={() => set("destino", id)} className="rounded-full px-4 py-2 text-sm font-medium cursor-pointer"
                  style={{ background: datos.destino === id ? "var(--tp-text)" : "transparent", color: datos.destino === id ? "var(--tp-bg)" : "var(--tp-text)", border: `1.5px solid ${datos.destino === id ? "var(--tp-text)" : "var(--tp-line)"}` }}>
                  {texto}
                </button>
              ))}
            </div>
          </fieldset>

          {datos.destino === "persona" ? (
            <Campo etiqueta="Correo del destinatario" ayuda={cuenta ? `Cliente: ${cuenta.nombre}. El correo empieza con "Hola ${cuenta.nombre}".` : "Elegí un cliente de la lista o escribí cualquier dirección."}>
              <input type="email" required list="clientes-correo" value={datos.email} onChange={(e) => set("email", e.target.value)} placeholder="nombre@correo.com" className={campo} style={estilo} />
              <datalist id="clientes-correo">
                {audiencia?.usuarios.map((u) => <option key={u.email} value={u.email}>{u.nombre}</option>)}
              </datalist>
            </Campo>
          ) : (
            <fieldset className="m-0 p-0 border-0">
              <legend className="text-sm font-medium uppercase tracking-[0.06em] mb-2">Suscriptos a</legend>
              <div className="flex flex-wrap gap-3">
                {TEMAS.map((t) => {
                  const activo = datos.temas.includes(t.id);
                  return (
                    <label key={t.id} className="flex items-center gap-2.5 rounded-[12px] px-4 py-3 cursor-pointer"
                      style={{ border: `2px solid ${activo ? "var(--tp-accent)" : "var(--tp-line)"}`, background: activo ? "var(--tp-surface)" : "transparent" }}>
                      <input type="checkbox" checked={activo} className="w-5 h-5" style={{ accentColor: "var(--tp-accent)" }}
                        onChange={() => set("temas", activo ? datos.temas.filter((x) => x !== t.id) : [...datos.temas, t.id])} />
                      <span className="font-medium">{t.texto}</span>
                      <span className="text-sm" style={{ color: "var(--tp-text-2)" }}>{audiencia ? audiencia[t.id] : "…"}</span>
                    </label>
                  );
                })}
              </div>
              <p className="m-0 mt-2 text-xs" style={{ color: "var(--tp-text-2)" }}>
                Solo cuentas con el correo validado. Quien está en varios temas recibe un solo correo, y al pie se le explica por qué lo recibe y cómo darse de baja.
              </p>
            </fieldset>
          )}

          <Campo etiqueta="Asunto"><input required maxLength={150} value={datos.asunto} onChange={(e) => set("asunto", e.target.value)} className={campo} style={estilo} /></Campo>
          <Campo etiqueta="Mensaje" ayuda="Dejá una línea en blanco para separar párrafos.">
            <textarea required rows={8} maxLength={5000} value={datos.mensaje} onChange={(e) => set("mensaje", e.target.value)} className={`${campo} resize-y`} style={estilo} />
          </Campo>
          <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))" }}>
            <Campo etiqueta="Botón (opcional)"><input maxLength={40} value={datos.textoBoton} onChange={(e) => set("textoBoton", e.target.value)} placeholder="Ver la promo" className={campo} style={estilo} /></Campo>
            <Campo etiqueta="Enlace del botón"><input type="url" value={datos.urlBoton} onChange={(e) => set("urlBoton", e.target.value)} placeholder="https://…" className={campo} style={estilo} /></Campo>
          </div>

          {error && <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>{error}</p>}
          {aviso && <p role="status" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ border: "2px solid var(--tp-accent)" }}>{aviso}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <button type="submit" disabled={enviando || cantidad === 0} className="rounded-[10px] px-6 py-3 font-bold border-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
              style={{ background: confirmando ? "var(--tp-danger)" : "var(--tp-accent)", color: "var(--tp-on-accent)" }}>
              {textoBoton}
            </button>
            {confirmando && <button type="button" onClick={() => setConfirmando(false)} className="text-sm font-semibold bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "var(--tp-text-2)" }}>Cancelar</button>}
            {datos.destino === "suscriptores" && datos.temas.length > 0 && cantidad === 0 && audiencia && (
              <span className="text-sm" style={{ color: "var(--tp-text-2)" }}>Nadie está suscripto a esos temas todavía.</span>
            )}
          </div>
        </form>
      </section>

      <section aria-labelledby="titulo-enviados">
        <h2 id="titulo-enviados" className="font-display m-0 mb-6" style={{ fontSize: 40, lineHeight: 0.9, color: "var(--tp-display)" }}>Enviados</h2>
        {envios.length === 0 ? (
          <p style={{ color: "var(--tp-text-2)" }}>Todavía no se mandaron correos desde el panel.</p>
        ) : (
          <ul className="list-none m-0 p-0 flex flex-col gap-3">
            {envios.map((e) => {
              const listo = e.enviados >= e.destinatarios;
              return (
                <li key={e.id} className="rounded-[16px] p-4" style={{ background: "var(--tp-surface)" }}>
                  <p className="m-0 font-semibold">{e.asunto}</p>
                  <p className="m-0 mt-1 text-sm break-words">{e.destino}</p>
                  <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                    <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>{fechaHora(e.fecha)}</span>
                    <span className="text-xs font-semibold" style={{ color: listo ? "var(--tp-text)" : "var(--tp-accent)" }}>
                      {listo ? `${e.enviados} ${e.enviados === 1 ? "enviado" : "enviados"}` : `Enviando… ${e.enviados} de ${e.destinatarios}`}
                    </span>
                  </div>
                  {!listo && (
                    <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--tp-bg)" }} aria-hidden="true">
                      <div className="h-full rounded-full" style={{ width: `${(100 * e.enviados) / e.destinatarios}%`, background: "var(--tp-accent)" }} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="m-0 mt-4 text-xs" style={{ color: "var(--tp-text-2)" }}>Si alguno queda trabado, revisá Mensajería: los que fallan van a la DLQ y se pueden reintentar.</p>
      </section>
    </div>
  );
}

function Campo({ etiqueta, ayuda, children }: { etiqueta: string; ayuda?: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium uppercase tracking-[0.06em]">{etiqueta}</span>
      {children}
      {ayuda && <span className="text-xs" style={{ color: "var(--tp-text-2)" }}>{ayuda}</span>}
    </label>
  );
}
