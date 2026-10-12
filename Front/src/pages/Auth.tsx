import { useState, type FormEvent } from "react";
import { ApiError } from "../api";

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
    } catch (cause) {
      if (cause instanceof ApiError) {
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

  return (
    <main
      className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden"
      style={{ background: "#080810" }}
    >
      {/* Background decoration */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 30%, rgba(124,58,237,0.16), transparent 45%)",
        }}
      />

      <div
        className="absolute w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{
          background: "#7c3aed",
          top: "-150px",
          right: "-100px",
        }}
      />

      <div
        className="absolute w-80 h-80 rounded-full blur-3xl opacity-10 pointer-events-none"
        style={{
          background: "#a855f7",
          bottom: "-150px",
          left: "-100px",
        }}
      />

      {/* Auth card */}
      <section
        className="relative w-full max-w-md rounded-3xl border p-8 md:p-10"
        style={{
          background: "rgba(15,15,26,0.96)",
          borderColor: "#1e1e32",
          boxShadow: "0 25px 80px rgba(0,0,0,0.55)",
        }}
      >
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold mb-4"
            style={{
              background:
                "linear-gradient(135deg, #7c3aed, #a855f7)",
              boxShadow: "0 0 30px rgba(124,58,237,0.35)",
            }}
          >
            T
          </div>

          <h1 className="font-display font-black text-3xl text-white">
            Tick<span style={{ color: "#a855f7" }}>et</span>Pass
          </h1>

          <p
            className="text-sm mt-2 text-center"
            style={{ color: "#9090b0" }}
          >
            Tu plataforma para comprar y vender tickets
          </p>
        </div>

        {/* Tabs */}
        <div
          className="grid grid-cols-2 p-1 rounded-xl mb-7"
          style={{ background: "#080810" }}
        >
          <button
            type="button"
            onClick={() => changeMode("login")}
            className="py-2.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background:
                mode === "login"
                  ? "rgba(124,58,237,0.2)"
                  : "transparent",
              color: mode === "login" ? "#c4b5fd" : "#4a4a6a",
            }}
          >
            Iniciar sesión
          </button>

          <button
            type="button"
            onClick={() => changeMode("register")}
            className="py-2.5 rounded-lg text-sm font-semibold transition-all"
            style={{
              background:
                mode === "register"
                  ? "rgba(124,58,237,0.2)"
                  : "transparent",
              color: mode === "register" ? "#c4b5fd" : "#4a4a6a",
            }}
          >
            Registrarse
          </button>
        </div>

        {/* Title */}
        <div className="mb-6">
          <h2 className="font-display font-bold text-2xl text-white">
            {mode === "login"
              ? "Bienvenido nuevamente"
              : "Crear una cuenta"}
          </h2>

          <p
            className="text-sm mt-1"
            style={{ color: "#9090b0" }}
          >
            {mode === "login"
              ? "Ingresá para continuar con tus compras."
              : "Registrate para comprar y vender tickets."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* Nombre */}
          {mode === "register" && (
            <div>
              <label
                className="block text-sm font-medium mb-2"
                style={{ color: "#c4b5fd" }}
              >
                Nombre completo
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Valentin Caselli"
                className="w-full px-4 py-3 rounded-xl outline-none transition-all"
                style={{
                  background: "#080810",
                  border: "1px solid #1e1e32",
                  color: "#fff",
                }}
              />
            </div>
          )}

          {/* Email */}
          <div>
            <label
              className="block text-sm font-medium mb-2"
              style={{ color: "#c4b5fd" }}
            >
              Correo electrónico
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              className="w-full px-4 py-3 rounded-xl outline-none transition-all"
              style={{
                background: "#080810",
                border: "1px solid #1e1e32",
                color: "#fff",
              }}
            />
          </div>

          {/* Password */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label
                className="text-sm font-medium"
                style={{ color: "#c4b5fd" }}
              >
                Contraseña
              </label>

              {mode === "login" && (
                <button
                  type="button"
                  className="text-xs"
                  style={{ color: "#a855f7" }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              )}
            </div>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 rounded-xl outline-none transition-all"
              style={{
                background: "#080810",
                border: "1px solid #1e1e32",
                color: "#fff",
              }}
            />
          </div>

          {/* Confirm password */}
          {mode === "register" && (
            <div>
              <label
                className="block text-sm font-medium mb-2"
                style={{ color: "#c4b5fd" }}
              >
                Confirmar contraseña
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(e) =>
                  setConfirmPassword(e.target.value)
                }
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl outline-none"
                style={{
                  background: "#080810",
                  border: "1px solid #1e1e32",
                  color: "#fff",
                }}
              />
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              className="px-4 py-3 rounded-xl text-sm"
              style={{
                background: "rgba(244,63,94,0.1)",
                border: "1px solid rgba(244,63,94,0.25)",
                color: "#fb7185",
              }}
            >
              {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            className="w-full py-3.5 rounded-xl font-bold text-sm transition-all duration-200 hover:opacity-90"
            style={{
              background:
                "linear-gradient(135deg, #7c3aed, #a855f7)",
              color: "#fff",
              boxShadow: "0 8px 30px rgba(124,58,237,0.25)",
            }}
          >
            {mode === "login"
              ? "Iniciar sesión"
              : "Crear cuenta"}
          </button>
        </form>

        {/* Footer */}
        <div className="text-center mt-7">
          <p className="text-xs" style={{ color: "#4a4a6a" }}>
            {mode === "login"
              ? "¿Todavía no tenés una cuenta?"
              : "¿Ya tenés una cuenta?"}
          </p>

          <button
            type="button"
            onClick={() =>
              changeMode(
                mode === "login" ? "register" : "login"
              )
            }
            className="text-sm font-semibold mt-1"
            style={{ color: "#a855f7" }}
          >
            {mode === "login"
              ? "Registrate ahora"
              : "Iniciá sesión"}
          </button>
        </div>
      </section>
    </main>
  );
}