import { readFileSync } from "node:fs"

import { USERS_FILE } from "./env"

export interface E2EUser {
  username: string
  email: string
  password: string
}

/** Usuarios de una corrida: dueño de los datos y alguien con quien compartir. */
export interface RunUsers {
  owner: E2EUser
  reader: E2EUser
}

export type UserRole = keyof RunUsers

const PASSWORD = "E2e-Password123!"

/**
 * Usuarios nuevos con nombres únicos por corrida. El backend exige
 * /^[a-z0-9._-]{3,30}$/; aquí quedan de unos 17 caracteres.
 */
export function makeRunUsers(): RunUsers {
  const runId = Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const user = (suffix: string): E2EUser => {
    const username = `e2e${runId}${suffix}`
    return { username, email: `${username}@e2e.test`, password: PASSWORD }
  }
  return { owner: user("o"), reader: user("r") }
}

/** Usuarios que dejó el setup de esta corrida. */
export function readRunUsers(): RunUsers {
  return JSON.parse(readFileSync(USERS_FILE, "utf8")) as RunUsers
}
