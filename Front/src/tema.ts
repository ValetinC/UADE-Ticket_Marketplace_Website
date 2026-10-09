export type Tema = "claro" | "oscuro";

const CLAVE = "ticketpass_tema";

/** La eleccion guardada; si no hay, la preferencia del sistema operativo. */
export function temaInicial(): Tema {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado === "claro" || guardado === "oscuro") return guardado;
  } catch {
    // almacenamiento bloqueado (modo privado): se usa la preferencia del sistema
  }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "oscuro" : "claro";
}

/** Aplica el tema a toda la pagina (index.css define los colores de cada uno) y lo recuerda. */
export function aplicarTema(tema: Tema) {
  document.documentElement.dataset.theme = tema === "oscuro" ? "dark" : "light";
  try {
    localStorage.setItem(CLAVE, tema);
  } catch {
    // sin almacenamiento: el tema vale solo para esta visita
  }
}
