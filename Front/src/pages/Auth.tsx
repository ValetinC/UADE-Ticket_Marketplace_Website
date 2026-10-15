import { useEffect, useState, type FormEvent } from "react";
import Logo from "../components/Logo";
import type { Tema } from "../tema";
import { ApiError, reenviarCodigo, type RegistroPendiente } from "../api";
import BotonTema from "../components/BotonTema";

interface Props {
  initialMode?: "login" | "register";
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<RegistroPendiente>;
  onVerificar: (email: string, codigo: string) => Promise<void>;
  tema: Tema;
  onCambiarTema: () => void;
}

export default function Auth({
  initialMode = "login",
  onLogin,
  onRegister,
  onVerificar,
  tema,
  onCambiarTema,
}: Props) {
  const [mode, setMode] = useState<"login" | "register" | "verificar">(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");

  // Paso de validacion del email
  const [codigo, setCodigo] = useState("");
  const [aviso, setAviso] = useState("");
  const [espera, setEspera] = useState(0);
  const [enviando, setEnviando] = useState(false);
  // Registro e inicio de sesion: el registro espera a que salga el mail con el codigo
  const [procesando, setProcesando] = useState(false);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  function irAValidar(mensaje: string) {
    setMode("verificar");
    setCodigo("");
    setError("");
    setAviso(mensaje);
    setEspera(60);
  }

  async function validar(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (codigo.length !== 6) {
      setError("El código tiene 6 dígitos.");
      return;
    }
    setEnviando(true);
    try {
      await onVerificar(email, codigo);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "No se pudo conectar con el servidor. Intentá nuevamente.");
    } finally {
      setEnviando(false);
    }
  }

  async function reenviar() {
    setError("");
    try {
      await reenviarCodigo(email);
      setAviso(`Te enviamos un código nuevo a ${email}. El anterior ya no sirve.`);
      setEspera(60);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : "No se pudo conectar con el servidor. Intentá nuevamente.");
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Completá todos los campos obligatorios.");
      return;
    }

    if (mode === "register") {
      if (!name) {
        setError("Ingresá tu nombre.");
        return;
      }

      if (password.length < 6) {
        setError("La contraseña debe tener al menos 6 caracteres.");
        return;
      }

      if (password !== confirmPassword) {
        setError("Las contraseñas no coinciden.");
        return;
      }

      setProcesando(true);
      try {
        const pendiente = await onRegister(name, email, password);
        irAValidar(pendiente.correoEnviado
          ? `Te enviamos un código de 6 dígitos a ${pendiente.email}. Vence en ${pendiente.minutosValidez} minutos.`
          : "Creamos tu cuenta, pero no pudimos enviar el correo. Pedí un código nuevo en un minuto.");
      } catch (cause) {
        setError(cause instanceof ApiError && cause.status === 409
          ? cause.message
          : "No se pudo registrar el usuario. Verificá los datos e intentá nuevamente.");
      } finally {
        setProcesando(false);
      }
      return;
    }

    setProcesando(true);
    try {
      await onLogin(email, password);
    } catch (cause) {
      if (cause instanceof ApiError && cause.tipo === "email-no-verificado") {
        // Contrasena correcta pero el email no se valido: se envia un codigo nuevo y se pasa al paso de validacion
        let mensaje = `Tu correo todavía no está validado. Te enviamos un código nuevo a ${email}.`;
        try { await reenviarCodigo(email); }
        catch { mensaje = `Tu correo todavía no está validado. Usá el último código que te enviamos a ${email}.`; }
        irAValidar(mensaje);
      } else if (cause instanceof ApiError) {
        setError(
          cause.status === 401 || cause.status === 403
            ? "Email o contraseña incorrectos."
            : `No se pudo iniciar sesión (error ${cause.status}). Intentá nuevamente más tarde.`
        );
      } else if (cause instanceof TypeError) {
        setError("No se pudo conectar con el servidor. Verificá que el backend esté activo e intentá nuevamente.");
      } else {
        setError("Ocurrió un error inesperado al iniciar sesión. Intentá nuevamente.");
      }
    } finally {
      setProcesando(false);
    }
  }

  function changeMode(newMode: "login" | "register") {
    setAviso("");
    setCodigo("");
    setMode(newMode);
    setError("");
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  }

  const etiqueta = "block text-sm font-medium uppercase tracking-[0.08em] mb-2";
  const campo = "w-full px-4 py-3.5 rounded-[10px] text-base outline-none focus:border-[var(--tp-accent)]";
  const estiloCampo = { background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)" };

  return (
    <main className="min-h-screen relative" style={{ background: "var(--tp-bg)", color: "var(--tp-text)" }}>
      <div className="absolute top-5 right-5 md:right-10">
        <BotonTema tema={tema} onCambiar={onCambiarTema} />
      </div>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-10 min-h-screen flex flex-wrap items-center gap-x-20 gap-y-12">
        {/* Portada tipografica */}
        <div className="min-w-0" style={{ flex: "999 1 520px" }}>
          <Logo variante="icono" alto={56} className="mb-14" />
          <p className="text-sm font-medium uppercase tracking-[0.08em] mb-5">Entradas para eventos en Argentina</p>
          <h1 className="font-display m-0" style={{ fontSize: "clamp(80px, 12vw, 200px)", lineHeight: 0.82, color: "var(--tp-display)" }}>
            TicketPass
          </h1>
          <p className="font-display mt-2 mb-0" style={{ fontSize: "clamp(44px, 5.5vw, 80px)", lineHeight: 0.85, color: "var(--tp-echo)" }}>
            Tus entradas, en un solo lugar
          </p>
          <p className="mt-10 mb-0 text-xl leading-snug max-w-[40ch]">
            Recitales, fútbol, teatro y festivales. Comprá tus entradas y llevalas en el celular, con su QR.
          </p>
        </div>

        {/* Formulario */}
        <section className="w-full rounded-[20px] p-[30px]" style={{ flex: "1 1 380px", maxWidth: 480, background: "var(--tp-surface)" }} aria-labelledby="titulo-form">
          {mode === "verificar" ? (
            <ValidarEmail
              email={email}
              aviso={aviso}
              codigo={codigo}
              onCodigo={setCodigo}
              error={error}
              espera={espera}
              enviando={enviando}
              onValidar={validar}
              onReenviar={reenviar}
              onVolver={() => changeMode("register")}
            />
          ) : (<>
          <div role="tablist" aria-label="Ingresar o registrarse" className="flex gap-2 mb-8">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => changeMode(m)}
                className="px-[18px] py-2.5 rounded-full text-sm font-medium border-0 cursor-pointer"
                style={{ background: mode === m ? "var(--tp-text)" : "var(--tp-bg)", color: mode === m ? "var(--tp-bg)" : "var(--tp-text)" }}
              >
                {m === "login" ? "Iniciar sesión" : "Registrarse"}
              </button>
            ))}
          </div>

          <h2 id="titulo-form" className="font-display m-0" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" }}>
            {mode === "login" ? "Bienvenido de nuevo" : "Creá tu cuenta"}
          </h2>
          <p className="text-base mt-2 mb-8">
            {mode === "login" ? "Ingresá para seguir con tus compras." : "Registrate para comprar entradas."}
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
            {mode === "register" && (
              <div>
                <label htmlFor="auth-nombre" className={etiqueta}>Nombre</label>
                <input id="auth-nombre" type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" className={campo} style={estiloCampo} />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className={etiqueta}>Correo electrónico</label>
              <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@email.com" className={campo} style={estiloCampo} />
            </div>

            <div>
              <div className="flex justify-between items-baseline gap-3">
                <label htmlFor="auth-password" className={etiqueta}>Contraseña</label>
                {mode === "login" && (
                  <button type="button" className="text-sm font-medium bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}>
                    ¿Olvidaste tu contraseña?
                  </button>
                )}
              </div>
              <input id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={campo} style={estiloCampo} />
            </div>

            {mode === "register" && (
              <div>
                <label htmlFor="auth-confirmar" className={etiqueta}>Confirmar contraseña</label>
                <input id="auth-confirmar" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="••••••••" className={campo} style={estiloCampo} />
              </div>
            )}

            {error && (
              <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={procesando}
              className="w-full mt-2 py-4 rounded-[10px] text-xl font-bold border-0 cursor-pointer hover:opacity-90 disabled:cursor-wait disabled:opacity-80"
              style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
            >
              {procesando
                ? (mode === "login" ? "Ingresando…" : "Creando cuenta…")
                : (mode === "login" ? "Iniciar sesión" : "Crear cuenta")}
            </button>
          </form>

          <p className="mt-8 mb-0 text-base">
            {mode === "login" ? "¿Todavía no tenés cuenta? " : "¿Ya tenés cuenta? "}
            <button
              type="button"
              onClick={() => changeMode(mode === "login" ? "register" : "login")}
              className="font-bold bg-transparent border-0 cursor-pointer underline p-0"
              style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}
            >
              {mode === "login" ? "Registrate" : "Iniciá sesión"}
            </button>
          </p>
          </>)}
        </section>
      </div>
    </main>
  );
}

interface PropsValidar {
  email: string;
  aviso: string;
  codigo: string;
  onCodigo: (codigo: string) => void;
  error: string;
  espera: number;
  enviando: boolean;
  onValidar: (e: FormEvent) => void;
  onReenviar: () => void;
  onVolver: () => void;
}

/** Paso de validacion: el codigo de 6 digitos que llega por correo. */
function ValidarEmail({ email, aviso, codigo, onCodigo, error, espera, enviando, onValidar, onReenviar, onVolver }: PropsValidar) {
  return (
    <>
      <p className="text-sm font-medium uppercase tracking-[0.08em] m-0 mb-3">Último paso</p>
      <h2 id="titulo-form" className="font-display m-0" style={{ fontSize: 46, lineHeight: 0.9, color: "var(--tp-display)" }}>
        Revisá tu correo
      </h2>
      <p className="text-base mt-3 mb-8" aria-live="polite">{aviso}</p>

      <form onSubmit={onValidar} className="flex flex-col gap-5" noValidate>
        <div>
          <label htmlFor="auth-codigo" className="block text-sm font-medium uppercase tracking-[0.08em] mb-2">Código de validación</label>
          <input
            id="auth-codigo"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            autoFocus
            value={codigo}
            onChange={(e) => onCodigo(soloDigitos(e.target.value))}
            placeholder="······"
            aria-describedby="ayuda-codigo"
            className="w-full px-4 py-3.5 rounded-[10px] outline-none focus:border-[var(--tp-accent)] font-display text-center"
            style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-line)", color: "var(--tp-text)", fontSize: 40, letterSpacing: "0.3em" }}
          />
          <p id="ayuda-codigo" className="m-0 mt-2 text-sm" style={{ color: "var(--tp-text-2)" }}>
            Enviado a <strong>{email}</strong>. Si no lo ves, revisá la carpeta de spam.
          </p>
        </div>

        {error && (
          <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ background: "var(--tp-bg)", border: "2px solid var(--tp-danger)", color: "var(--tp-danger)" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full mt-2 py-4 rounded-[10px] text-xl font-bold border-0 cursor-pointer hover:opacity-90 disabled:cursor-wait"
          style={{ background: "var(--tp-accent)", color: "var(--tp-on-accent)" }}
        >
          {enviando ? "Validando…" : "Validar y entrar"}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-base">
        <button
          type="button"
          onClick={onReenviar}
          disabled={espera > 0}
          className="font-bold bg-transparent border-0 cursor-pointer underline p-0 disabled:no-underline disabled:cursor-default"
          style={{ color: "var(--tp-text)", textDecorationColor: "var(--tp-accent)" }}
        >
          {espera > 0 ? `Reenviar código en ${espera} s` : "Reenviar código"}
        </button>
        <button type="button" onClick={onVolver} className="bg-transparent border-0 cursor-pointer hover:underline p-0" style={{ color: "var(--tp-text)" }}>
          Usar otro correo
        </button>
      </div>
    </>
  );
}

/** Deja solo los numeros (hasta 6), por si se pega el codigo con espacios. */
function soloDigitos(texto: string) {
  return [...texto].filter((c) => c >= "0" && c <= "9").join("").slice(0, 6);
}
