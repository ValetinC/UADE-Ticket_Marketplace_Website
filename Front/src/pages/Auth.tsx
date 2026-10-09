import { useState, type FormEvent } from "react";

interface Props {
  initialMode?: "login" | "register";
  onLogin: (email: string, password: string) => Promise<void>;
  onRegister: (name: string, email: string, password: string) => Promise<void>;
}

export default function Auth({
  initialMode = "login",
  onLogin,
  onRegister,
}: Props) {
  const [mode, setMode] = useState<"login" | "register">(initialMode);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [error, setError] = useState("");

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

      try {
        await onRegister(name, email, password);
      } catch {
        setError("No se pudo registrar el usuario. Verificá los datos e intentá nuevamente.");
      }
      return;
    }

    try {
      await onLogin(email, password);
    } catch {
      setError("Email o contraseña incorrectos.");
    }
  }

  function changeMode(newMode: "login" | "register") {
    setMode(newMode);
    setError("");
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
  }

  const etiqueta = "block text-sm font-medium uppercase tracking-[0.08em] mb-2";
  const campo = "w-full px-4 py-3.5 rounded-[10px] text-base outline-none focus:border-[#db3c8a]";
  const estiloCampo = { background: "#fff8f6", border: "2px solid #f2c6ba", color: "#00522d" };

  return (
    <main className="min-h-screen" style={{ background: "#fff8f6", color: "#00522d" }}>
      <div className="max-w-[1440px] mx-auto px-5 md:px-10 py-10 min-h-screen flex flex-wrap items-center gap-x-20 gap-y-12">
        {/* Portada tipografica */}
        <div className="min-w-0" style={{ flex: "999 1 520px" }}>
          <div className="flex items-center justify-center mb-14" style={{ width: 50, height: 50, borderRadius: 9999, background: "#db3c8a" }} aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#000000" strokeWidth="2" strokeLinejoin="round">
              <path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12L13 2z" />
            </svg>
          </div>
          <p className="text-sm font-medium uppercase tracking-[0.08em] mb-5">Entradas para lo que viene · Buenos Aires</p>
          <h1 className="font-display m-0" style={{ fontSize: "clamp(80px, 12vw, 200px)", lineHeight: 0.82, color: "#db3c8a" }}>
            TicketPass
          </h1>
          <p className="font-display mt-2 mb-0" style={{ fontSize: "clamp(44px, 5.5vw, 80px)", lineHeight: 0.85, color: "#f29ebd" }}>
            Tu próxima noche
          </p>
          <p className="mt-10 mb-0 text-xl leading-snug max-w-[40ch]">
            Recitales, fútbol, teatro y festivales. Comprá tus entradas y llevalas en el celular, con su QR.
          </p>
        </div>

        {/* Formulario */}
        <section className="w-full rounded-[20px] p-[30px]" style={{ flex: "1 1 380px", maxWidth: 480, background: "#fce5df" }} aria-labelledby="titulo-form">
          <div role="tablist" aria-label="Ingresar o registrarse" className="flex gap-2 mb-8">
            {(["login", "register"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => changeMode(m)}
                className="px-[18px] py-2.5 rounded-full text-sm font-medium border-0 cursor-pointer"
                style={{ background: mode === m ? "#00522d" : "#fff8f6", color: mode === m ? "#fff8f6" : "#00522d" }}
              >
                {m === "login" ? "Iniciar sesión" : "Registrarse"}
              </button>
            ))}
          </div>

          <h2 id="titulo-form" className="font-display m-0" style={{ fontSize: 46, lineHeight: 0.9, color: "#db3c8a" }}>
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
                  <button type="button" className="text-sm font-medium bg-transparent border-0 cursor-pointer hover:underline" style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}>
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
              <p role="alert" className="m-0 px-4 py-3 rounded-[10px] text-sm font-medium" style={{ background: "#fff8f6", border: "2px solid #b42318", color: "#b42318" }}>
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full mt-2 py-4 rounded-[10px] text-xl font-bold border-0 cursor-pointer hover:opacity-90"
              style={{ background: "#db3c8a", color: "#fff8f6" }}
            >
              {mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
            </button>
          </form>

          <p className="mt-8 mb-0 text-base">
            {mode === "login" ? "¿Todavía no tenés cuenta? " : "¿Ya tenés cuenta? "}
            <button
              type="button"
              onClick={() => changeMode(mode === "login" ? "register" : "login")}
              className="font-bold bg-transparent border-0 cursor-pointer underline p-0"
              style={{ color: "#00522d", textDecorationColor: "#db3c8a" }}
            >
              {mode === "login" ? "Registrate" : "Iniciá sesión"}
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}
