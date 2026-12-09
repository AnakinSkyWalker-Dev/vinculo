import { defineConfig, devices } from "@playwright/test";

/**
 * Configuracao do teste end-to-end.
 *
 * A URL base vem de E2E_BASE_URL (padrao: servidor de producao local em 3113).
 * As credenciais sao as de demonstracao criadas pelo seed local.
 */
const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3113";

export default defineConfig({
  testDir: "./e2e",
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
  ],
});
