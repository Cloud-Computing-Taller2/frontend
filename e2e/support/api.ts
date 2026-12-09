/**
 * Llamadas directas a la API para preparar datos (registrar usuarios,
 * crear carpetas, compartir) sin pasar por la interfaz. Van por la misma
 * URL que la app (/api), así que pasan por el proxy de Vite o por NGINX.
 */
import { readFileSync } from "node:fs"

import { request } from "@playwright/test"

import type { APIRequestContext, APIResponse } from "@playwright/test"

import { BASE_URL, storageStateFile, TOKEN_STORAGE_KEY } from "./env"
import type { E2EUser, UserRole } from "./users"

const API_URL = `${BASE_URL}/api/`

/** Lanza un error con el cuerpo de la respuesta si no fue 2xx. */
async function expectOk(response: APIResponse, what: string): Promise<void> {
  if (response.ok()) return
  throw new Error(
    `${what} respondió ${response.status()}: ${await response.text()}`,
  )
}

/** POST /auth/register. No inicia sesión (no cuenta para el límite de login). */
export async function registerUser(user: E2EUser): Promise<void> {
  const context = await request.newContext({ baseURL: API_URL })
  try {
    const response = await context.post("auth/register", { data: user })
    await expectOk(response, `Registrar a ${user.username}`)
  } finally {
    await context.dispose()
  }
}

/** Mensaje cuando NGINX limita el login (unos 5 por minuto por IP). */
export const LOGIN_RATE_LIMITED_MESSAGE =
  "NGINX limitó el login (429). Espera un minuto antes de volver a correr las pruebas."

/**
 * POST /auth/login. Cuenta para el límite de NGINX: úsalo solo en el
 * setup, una vez por usuario. Ante un 429 falla sin reintentar.
 */
export async function loginToken(user: E2EUser): Promise<string> {
  const context = await request.newContext({ baseURL: API_URL })
  try {
    const response = await context.post("auth/login", {
      data: { username: user.username, password: user.password },
    })
    if (response.status() === 429) throw new Error(LOGIN_RATE_LIMITED_MESSAGE)
    await expectOk(response, `Login de ${user.username}`)
    const { accessToken } = (await response.json()) as { accessToken: string }
    return accessToken
  } finally {
    await context.dispose()
  }
}

/** Token guardado en el storageState de un usuario (lo dejó el setup). */
export function tokenFromStorageState(role: UserRole): string {
  const state = JSON.parse(readFileSync(storageStateFile(role), "utf8")) as {
    origins: { localStorage: { name: string; value: string }[] }[]
  }
  for (const origin of state.origins) {
    const entry = origin.localStorage.find((e) => e.name === TOKEN_STORAGE_KEY)
    if (entry) return entry.value
  }
  throw new Error(`La sesión guardada de ${role} no tiene token.`)
}

export interface FolderRef {
  id: string
  name: string
}

/** Cliente de la API con la sesión de un usuario. Llama a dispose() al final. */
export class E2EApi {
  private constructor(private readonly context: APIRequestContext) {}

  static async as(role: UserRole): Promise<E2EApi> {
    const context = await request.newContext({
      baseURL: API_URL,
      extraHTTPHeaders: {
        Authorization: `Bearer ${tokenFromStorageState(role)}`,
      },
    })
    return new E2EApi(context)
  }

  /** Id de "Mi unidad" (GET /folders/root). */
  async rootFolderId(): Promise<string> {
    const response = await this.context.get("folders/root")
    await expectOk(response, "GET /folders/root")
    const body = (await response.json()) as { folder: { id: string } }
    return body.folder.id
  }

  /** POST /folders. Sin parentId, la crea en "Mi unidad". */
  async createFolder(name: string, parentId?: string): Promise<FolderRef> {
    const response = await this.context.post("folders", {
      data: { name, parentId: parentId ?? (await this.rootFolderId()) },
    })
    await expectOk(response, `Crear la carpeta «${name}»`)
    const body = (await response.json()) as { id: string; name: string }
    return { id: body.id, name: body.name }
  }

  /** POST /shares { resourceType, resourceId, username, permission }. */
  async share(input: {
    resourceType: "file" | "folder"
    resourceId: string
    username: string
    permission: "read" | "edit"
  }): Promise<void> {
    const response = await this.context.post("shares", { data: input })
    await expectOk(response, "Compartir")
  }

  async dispose(): Promise<void> {
    await this.context.dispose()
  }
}
