/**
 * Proyecto "setup": corre una vez antes de las pruebas.
 * 1. Registra dos usuarios nuevos (dueño y lector) por la API.
 * 2. El dueño inicia sesión por la pantalla de login (flujo probado).
 * 3. El lector inicia sesión por la API.
 * Cada sesión se guarda con storageState y las pruebas la reutilizan: NGINX
 * limita el login a unos 5 por minuto, así que no hay login por prueba.
 */
import { mkdirSync, writeFileSync } from "node:fs"

import { expect, test as setup } from "@playwright/test"

import {
  LOGIN_RATE_LIMITED_MESSAGE,
  loginToken,
  registerUser,
} from "./support/api"
import {
  AUTH_DIR,
  BASE_URL,
  storageStateFile,
  TOKEN_STORAGE_KEY,
  USERS_FILE,
} from "./support/env"
import { makeRunUsers } from "./support/users"

setup(
  "registra a los usuarios e inicia sesión una vez con cada uno",
  async ({ page }) => {
    const users = makeRunUsers()
    mkdirSync(AUTH_DIR, { recursive: true })

    await setup.step("registra al dueño y al lector por la API", async () => {
      await registerUser(users.owner)
      await registerUser(users.reader)
      writeFileSync(USERS_FILE, JSON.stringify(users, null, 2))
    })

    await setup.step("el dueño inicia sesión por la pantalla", async () => {
      await page.goto("/login")
      await expect(
        page.getByRole("heading", { name: "Iniciar sesión" }),
      ).toBeVisible()

      await page.getByLabel("Usuario o correo").fill(users.owner.username)
      await page.getByLabel("Contraseña").fill(users.owner.password)

      const loginResponse = page.waitForResponse(
        (response) =>
          response.url().endsWith("/api/auth/login") &&
          response.request().method() === "POST",
      )
      await page.getByRole("button", { name: "Entrar" }).click()
      if ((await loginResponse).status() === 429) {
        throw new Error(LOGIN_RATE_LIMITED_MESSAGE)
      }

      await expect(page).toHaveURL(/\/drive$/)
      // La ruta de navegación muestra la carpeta actual: "Mi unidad".
      await expect(page.getByText("Mi unidad").first()).toBeVisible()
      await page.context().storageState({ path: storageStateFile("owner") })
    })

    await setup.step("el lector inicia sesión por la API", async () => {
      const token = await loginToken(users.reader)
      // Misma forma que guarda Playwright: el token en el localStorage del origen.
      const state = {
        cookies: [],
        origins: [
          {
            origin: new URL(BASE_URL).origin,
            localStorage: [{ name: TOKEN_STORAGE_KEY, value: token }],
          },
        ],
      }
      writeFileSync(storageStateFile("reader"), JSON.stringify(state, null, 2))
    })
  },
)
