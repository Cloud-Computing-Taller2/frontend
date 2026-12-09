import { fileURLToPath } from "node:url"

/**
 * URL de la app. Por defecto, `pnpm dev` (que reenvía /api a NGINX); en CI,
 * NGINX sirviendo el build: E2E_BASE_URL=http://localhost.
 */
export const BASE_URL = (
  process.env.E2E_BASE_URL ?? "http://localhost:5173"
).replace(/\/+$/, "")

/** Sesiones guardadas y usuarios de la corrida (ignorado por git). */
export const AUTH_DIR = fileURLToPath(new URL("../.auth", import.meta.url))

export const USERS_FILE = `${AUTH_DIR}/users.json`

/** Sesión guardada de cada usuario (storageState de Playwright). */
export const storageStateFile = (role: "owner" | "reader") =>
  `${AUTH_DIR}/${role}.json`

/** Clave de localStorage donde la app guarda el token (src/lib/api/token.ts). */
export const TOKEN_STORAGE_KEY = "drive:token"
