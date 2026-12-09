import { api } from "@/lib/api"

export type ShareResourceType = "file" | "folder"
export type SharePermission = "read" | "edit"

/** Resultado de GET /users?q= (sin email). */
export interface UserSummary {
  id: string
  username: string
}

/** Un acceso directo a un archivo o carpeta. */
export interface Share {
  id: string
  resourceType: ShareResourceType
  resourceId: string
  permission: SharePermission
  grantee: { id: string; username: string }
  createdAt: string
}

export interface ShareResource {
  type: ShareResourceType
  id: string
}

/** GET /users?q=: hasta 10 usuarios cuyo nombre empieza con q (mínimo 2 letras). */
export async function searchUsers(
  q: string,
  signal?: AbortSignal,
): Promise<UserSummary[]> {
  const { data } = await api.get<UserSummary[]>("/users", {
    params: { q },
    signal,
  })
  return data
}

/** GET /shares: quién tiene acceso al recurso (solo lo puede ver el dueño). */
export async function listShares(resource: ShareResource): Promise<Share[]> {
  const { data } = await api.get<Share[]>("/shares", {
    params: { resourceType: resource.type, resourceId: resource.id },
  })
  return data
}

/** POST /shares: comparte, o cambia el permiso si esa persona ya tenía acceso. */
export async function createShare(
  resource: ShareResource,
  username: string,
  permission: SharePermission,
): Promise<Share> {
  const { data } = await api.post<Share>("/shares", {
    resourceType: resource.type,
    resourceId: resource.id,
    username,
    permission,
  })
  return data
}

/** DELETE /shares/:id: quita el acceso. */
export async function deleteShare(id: string): Promise<void> {
  await api.delete(`/shares/${encodeURIComponent(id)}`)
}
