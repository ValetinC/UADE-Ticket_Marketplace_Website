import { describe, expect, it } from "vitest";
import { eventoFinalizado, hoyISO } from "./fechas";

describe("hoyISO", () => {
  it("devuelve una fecha ISO que se puede comparar lexicograficamente", () => {
    expect(hoyISO()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("eventoFinalizado", () => {
  it("considera finalizados solo los eventos anteriores a hoy", () => {
    expect(eventoFinalizado("2000-01-01")).toBe(true);
    expect(eventoFinalizado(hoyISO())).toBe(false);
    expect(eventoFinalizado("2999-12-31")).toBe(false);
    expect(eventoFinalizado(null)).toBe(false);
    expect(eventoFinalizado(undefined)).toBe(false);
    expect(eventoFinalizado("")).toBe(false);
  });
});
