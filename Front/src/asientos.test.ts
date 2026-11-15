import { describe, expect, it } from "vitest";
import { describirAsiento, describirAsientos } from "./asientos";

describe("describirAsiento", () => {
  it("muestra la fila y el numero sin ceros a la izquierda", () => {
    expect(describirAsiento("platea-baja-C-05")).toBe("Fila C · Asiento 5");
  });
});

describe("describirAsientos", () => {
  it("devuelve null para listas vacias o ausentes", () => {
    expect(describirAsientos([])).toBeNull();
    expect(describirAsientos(null)).toBeNull();
    expect(describirAsientos(undefined)).toBeNull();
  });

  it("describe y separa todos los asientos", () => {
    expect(describirAsientos(["platea-baja-A-01", "platea-alta-F-08"])).toBe(
      "Fila A · Asiento 1, Fila F · Asiento 8",
    );
  });
});
