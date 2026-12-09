/**
 * Pruebas de punta a punta contra la app real (frontend + backend en
 * Docker). Ver e2e/README.md.
 *
 * Los archivos se llaman *.e2e.ts para que `vp test` (Vitest) no los tome.
 */
import { defineConfig, devices } from "@playwright/test"

import { BASE_URL, storageStateFile } from "./e2e/support/env"

const isCI = !!process.env.CI

export default defineConfig({
  testDir: "./e2e",
  testMatch: /.*\.e2e\.ts$/,
  outputDir: "./e2e/test-results",
  // Las pruebas crean sus propios datos con nombres únicos, así que pueden
  // correr en paralelo; se limita en CI para no saturar el stack.
  fullyParallel: true,
  workers: isCI ? 2 : undefined,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI
    ? [
        ["list"],
        ["html", { outputFolder: "./e2e/playwright-report", open: "never" }],
      ]
    : [["list"]],
  use: {
    baseURL: BASE_URL,
    locale: "es-CL",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      // Registra a los usuarios e inicia sesión una sola vez por usuario.
      name: "setup",
      testMatch: /auth\.setup\.e2e\.ts$/,
    },
    {
      name: "chromium",
      testIgnore: /auth\.setup\.e2e\.ts$/,
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        // Por defecto, las pruebas entran como el dueño de los datos.
        storageState: storageStateFile("owner"),
      },
    },
  ],
})
