import { useEffect, useState, type AnimationEvent } from "react";
import { EntradaLogo, LOGO_ANCHO, MarcaLogo } from "./Logo";

const CLAVE = "ticketpass_intro_vista";

/** La intro se ve una vez por sesion y nunca si el usuario pidio reducir el movimiento. */
function debeMostrarse() {
  try {
    if (sessionStorage.getItem(CLAVE)) return false;
  } catch {
    // sin sessionStorage (modo privado estricto): se muestra igual
  }
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Animacion de entrada: aparece el logo en grande, se marca el troquel y el talon de la entrada
 * se corta y cae. Despues la pantalla se desvanece y queda la pagina. Un clic o una tecla la saltea.
 */
export default function IntroTicket() {
  const [visible, setVisible] = useState(debeMostrarse);
  const [salteada, setSalteada] = useState(false);

  useEffect(() => {
    if (!visible) return;
    try { sessionStorage.setItem(CLAVE, "1"); } catch { /* nada */ }
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const saltear = () => setSalteada(true);
    window.addEventListener("keydown", saltear);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", saltear);
    };
  }, [visible]);

  // Respaldo por si no llega el animationend (por ejemplo, si el navegador no pinta la pestana)
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), salteada ? 250 : 3100);
    return () => clearTimeout(t);
  }, [visible, salteada]);

  if (!visible) return null;

  function alTerminar(e: AnimationEvent<HTMLDivElement>) {
    // Las animaciones de los hijos tambien llegan aca: solo cuenta la salida de la pantalla
    if (e.target === e.currentTarget && e.animationName.startsWith("intro-salida")) setVisible(false);
  }

  return (
    <div
      aria-hidden="true"
      onClick={() => setSalteada(true)}
      onAnimationEnd={alTerminar}
      className={`intro-pantalla fixed inset-0 z-[200] flex items-center justify-center cursor-pointer ${salteada ? "intro-salteada" : ""}`}
      style={{ background: "var(--tp-bg)" }}
    >
      {/* Horizontal en pantallas anchas, apilado en el celular para que la entrada se vea grande */}
      <svg viewBox={`0 0 ${LOGO_ANCHO} 70`} className="intro-logo hidden sm:block" style={{ width: "min(84vw, 980px)", overflow: "visible" }}>
        <EntradaLogo animada />
        <MarcaLogo className="intro-marca" />
      </svg>
      <svg viewBox="0 0 260 175" className="intro-logo sm:hidden" style={{ width: "min(86vw, 420px)", overflow: "visible" }}>
        <g transform="translate(53 0) scale(1.4)"><EntradaLogo animada /></g>
        <g transform="translate(-121.7 115.1) scale(0.99)"><MarcaLogo className="intro-marca" /></g>
      </svg>
    </div>
  );
}
