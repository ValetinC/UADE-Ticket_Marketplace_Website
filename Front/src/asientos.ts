/** "platea-baja-C-05" -> "Fila C · Asiento 5" */
export function describirAsiento(id: string) {
  const [fila, numero] = id.split("-").slice(-2);
  return `Fila ${fila} · Asiento ${Number(numero)}`;
}

/** Lista de asientos legible, o null si no hay (eventos sin asientos numerados). */
export function describirAsientos(ids?: string[] | null) {
  return ids && ids.length > 0 ? ids.map(describirAsiento).join(", ") : null;
}
