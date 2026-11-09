import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchEvents, login, mensajeDeError } from "./api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cliente de API", () => {
  it("mapea los eventos del backend al modelo usado por el frontend", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify([
          {
            id: 8,
            titulo: "Festival",
            artista: "Artista",
            venue: "Estadio",
            ciudad: "Buenos Aires",
            fecha: "2030-01-02",
            hora: "21:00",
            categoria: "musica",
            precio: 4500,
            stock: 120,
            descripcion: "En vivo",
            imagenId: "foto",
            rating: 4.5,
            cantidadResenas: 3,
            asientosNumerados: false,
            situacion: "NORMAL",
            motivoSituacion: null,
            fechaOriginal: null,
            horaOriginal: null,
          },
        ]),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchEvents()).resolves.toMatchObject([
      { id: "8", title: "Festival", price: 4500, hasAssignedSeats: false, situacion: "NORMAL" },
    ]);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/eventos",
      expect.objectContaining({ headers: { "Content-Type": "application/json" } }),
    );
  });

  it("preserva el estado y tipo de Problem Details al fallar el inicio de sesion", async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          type: "https://ticketpass.com/problemas/autenticacion-requerida",
          title: "Autenticacion requerida",
          status: 401,
          detail: "Credenciales invalidas",
        }),
        { status: 401, headers: { "Content-Type": "application/problem+json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const error = login("persona@example.test", "incorrecta").catch((value: unknown) => value);
    const result = await error;
    expect(result).toBeInstanceOf(ApiError);
    expect(result).toMatchObject({ status: 401, tipo: "autenticacion-requerida", message: "Credenciales invalidas" });
    expect(mensajeDeError(result, "Error")).toBe("Credenciales invalidas");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/auth/login",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ email: "persona@example.test", password: "incorrecta" }),
      }),
    );
  });

  it("explica los errores de red sin ocultarlos", () => {
    expect(mensajeDeError(new TypeError("fetch failed"), "No disponible")).toBe(
      "No se pudo conectar con el servidor. Verificá que el backend esté encendido.",
    );
  });
});
