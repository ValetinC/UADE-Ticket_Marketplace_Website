/** Fecha de hoy en formato YYYY-MM-DD (hora local), comparable con las fechas de los eventos. */
export function hoyISO() {
  return new Date().toLocaleDateString("en-CA");
}

/** Un evento esta finalizado a partir del dia siguiente a su fecha (el mismo criterio que usa el backend). */
export function eventoFinalizado(fecha?: string | null) {
  return !!fecha && fecha < hoyISO();
}
