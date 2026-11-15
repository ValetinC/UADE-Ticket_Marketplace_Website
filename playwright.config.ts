import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: "list",
  use: {
    baseURL: "http://localhost:8443",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node scripts/start.js",
    url: "http://localhost:8080/api/v1/eventos",
    timeout: 120_000,
    reuseExistingServer: false,
    env: {
      PORT: "8443",
      JWT_SECRET: "SECRETO-JWT-ELIMINADO-DEL-HISTORIAL-configurar-JWT_SECRET",
      SPRING_DATASOURCE_URL: "jdbc:h2:mem:ticketpass-e2e;MODE=PostgreSQL;DB_CLOSE_DELAY=-1",
      SPRING_JPA_HIBERNATE_DDL_AUTO: "create-drop",
      SPRING_H2_CONSOLE_ENABLED: "false",
      SPRING_ARTEMIS_EMBEDDED_PERSISTENT: "false",
      APP_ADMIN_EMAIL: "playwright-admin@example.test",
      APP_ADMIN_PASSWORD: "playwright-test-password",
      APP_ADMIN_NOMBRE: "Playwright QA",
    },
  },
});
