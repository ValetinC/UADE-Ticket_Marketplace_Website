import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const adminEmail = "playwright-admin@example.test";
const adminPassword = "playwright-test-password";

async function loginAsAdmin(page: Page) {
  await page.goto("/");
  await page.getByLabel("Correo electrónico").fill(adminEmail);
  await page.getByLabel("Contraseña").fill(adminPassword);
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resumen" })).toBeVisible();
}

test("inicia sesión y carga el resumen administrativo desde la API", async ({ page }) => {
  await loginAsAdmin(page);
  await expect(page.getByRole("heading", { name: "Próximos eventos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver como usuario" })).toBeVisible();
});

test("navega a la cartelera de eventos administrada por el backend", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("button", { name: "Eventos", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Eventos", exact: true }).first()).toBeVisible();
  await expect(page.getByText("Festival Lollapalooza Argentina", { exact: true })).toBeVisible();
});

test("consulta el estado de mensajería y la cola de errores", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("button", { name: "Mensajería", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Integración y mensajería" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Cola de errores \(DLQ\)/ })).toBeVisible();
});

test("previsualiza el sitio como cliente y abre un evento", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("button", { name: "Ver como usuario" }).click();
  await expect(page.getByRole("heading", { name: "Tus entradas, en un solo lugar" })).toBeVisible();
  await page.getByRole("button", { name: /Festival Lollapalooza Argentina/ }).first().click();
  await expect(page.getByRole("heading", { name: "Festival Lollapalooza Argentina" })).toBeVisible();
});

test("el inicio conserva el tema elegido y no desborda en anchos habituales", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await loginAsAdmin(page);
  await page.getByRole("button", { name: "Ver como usuario" }).click();

  for (const width of [360, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole("heading", { name: "Tus entradas, en un solo lugar" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
      overflowing: [...document.querySelectorAll("body *")]
        .map((element) => ({ element, rect: element.getBoundingClientRect() }))
        .filter(({ rect }) => rect.right > document.documentElement.clientWidth + 1)
        .slice(0, 10)
        .map(({ element, rect }) => ({
          tag: element.tagName,
          className: element.getAttribute("class"),
          right: rect.right,
          width: rect.width,
          text: element.textContent?.trim().slice(0, 80),
        })),
    }));
    expect(dimensions.content, JSON.stringify(dimensions.overflowing)).toBeLessThanOrEqual(dimensions.viewport);
  }

  await page.getByRole("button", { name: /Activar modo oscuro|Activar modo claro/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", /dark|light/);
  await expect(page.evaluate(() => localStorage.getItem("ticketpass_tema"))).resolves.toMatch(/claro|oscuro/);
});

test("la pantalla de acceso no tiene violaciones WCAG A/AA", async ({ page }) => {
  await page.goto("/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  expect(results.violations.map(({ id, impact, help }) => ({ id, impact, help }))).toEqual([]);
});

test("un error de autenticación se muestra sin iniciar sesión", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Correo electrónico").fill(adminEmail);
  await page.getByLabel("Contraseña").fill("clave-incorrecta");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  await expect(page.getByText("Email o contraseña incorrectos.")).toBeVisible();
  await expect(page).toHaveURL("http://localhost:8443/");
});
