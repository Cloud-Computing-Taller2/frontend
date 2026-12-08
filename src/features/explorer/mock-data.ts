/**
 * Datos de ejemplo con la forma REAL de la API (sin llamar al backend).
 * Se guardan como "tablas" y las funciones arman las respuestas de
 * GET /folders/root y GET /folders/:id/contents para un usuario, que luego
 * pasan por adapters.ts igual que pasará con la API.
 *
 * Cada usuario tiene su carpeta raíz real "Mi unidad" (isRoot: true):
 * alice (por defecto) la "100" y bob la "200". bob ve "Contratos" de alice
 * porque se la compartieron en solo lectura (escenario de entrada directa).
 *
 * Ningún archivo de ejemplo supera 50 MB, el límite de subida del proyecto.
 */
import type {
  ApiError,
  ApiFileView,
  ApiFolderContents,
  ApiFolderView,
  ApiOwnerRef,
  Permission,
} from "./types"

const KB = 1024
const MB = 1024 * KB

export const MOCK_USERS = {
  alice: { id: "1", username: "alice" },
  bob: { id: "2", username: "bob" },
} as const satisfies Record<string, ApiOwnerRef>

export type MockUser = keyof typeof MOCK_USERS

const ALICE = MOCK_USERS.alice.id
const BOB = MOCK_USERS.bob.id

interface MockFolder {
  id: string
  name: string
  parentId: string | null
  ownerId: string
  createdAt: string
  /** Solo la carpeta raíz "Mi unidad" de cada usuario. */
  isRoot?: boolean
}

type MockFile = Omit<ApiFileView, "owner" | "shared"> & { ownerId: string }

/** Id de la carpeta raíz "Mi unidad" de cada usuario. */
const ROOT_IDS: Record<MockUser, string> = { alice: "100", bob: "200" }

const folders: MockFolder[] = [
  // Raíces reales: una "Mi unidad" por usuario.
  {
    id: ROOT_IDS.alice,
    name: "Mi unidad",
    parentId: null,
    ownerId: ALICE,
    createdAt: "2026-09-01T08:00:00Z",
    isRoot: true,
  },
  {
    id: ROOT_IDS.bob,
    name: "Mi unidad",
    parentId: null,
    ownerId: BOB,
    createdAt: "2026-09-01T08:00:00Z",
    isRoot: true,
  },
  // Dentro de Mi unidad de alice
  {
    id: "1",
    name: "Documentos",
    parentId: ROOT_IDS.alice,
    ownerId: ALICE,
    createdAt: "2026-11-02T10:15:00Z",
  },
  {
    id: "2",
    name: "Fotos",
    parentId: ROOT_IDS.alice,
    ownerId: ALICE,
    createdAt: "2026-11-20T18:30:00Z",
  },
  {
    id: "5",
    name: "Carpeta vacía",
    parentId: ROOT_IDS.alice,
    ownerId: ALICE,
    createdAt: "2026-12-06T22:45:00Z",
  },
  {
    id: "3",
    name: "Contratos",
    parentId: "1",
    ownerId: ALICE,
    createdAt: "2026-11-03T09:00:00Z",
  },
  {
    id: "7",
    name: "2026",
    parentId: "3",
    ownerId: ALICE,
    createdAt: "2026-12-07T14:00:00Z",
  },
  // Dentro de Mi unidad de bob; compartida con alice en solo lectura.
  {
    id: "4",
    name: "Proyecto compartido",
    parentId: ROOT_IDS.bob,
    ownerId: BOB,
    createdAt: "2026-10-11T09:00:00Z",
  },
  {
    id: "9",
    name: "Borradores",
    parentId: "4",
    ownerId: BOB,
    createdAt: "2026-10-20T16:00:00Z",
  },
]

/** Shares directos vigentes sobre carpetas. */
const shares: { folderId: string; userId: string; permission: Permission }[] = [
  { folderId: "4", userId: ALICE, permission: "read" },
  { folderId: "3", userId: BOB, permission: "read" },
]

/** Archivos con share directo (no da acceso en estos datos: solo el ícono). */
const sharedFileIds = new Set(["1", "11"])

const files: MockFile[] = [
  // Documentos (1)
  {
    id: "20",
    name: "currículum.pdf",
    folderId: "1",
    ownerId: ALICE,
    contentType: "application/pdf",
    sizeBytes: 230 * KB,
    status: "ready",
    createdAt: "2026-11-04T15:30:00Z",
  },
  {
    id: "21",
    name: "gastos.csv",
    folderId: "1",
    ownerId: ALICE,
    contentType: "text/csv",
    sizeBytes: 14 * KB,
    status: "ready",
    createdAt: "2026-11-25T20:00:00Z",
  },
  // Contratos (3): ejemplo del contrato provisorio
  {
    id: "1",
    name: "contrato-2026.pdf",
    folderId: "3",
    ownerId: ALICE,
    contentType: "application/pdf",
    sizeBytes: 204800,
    status: "ready",
    createdAt: "2026-12-07T14:05:00Z",
  },
  // Fotos (2)
  {
    id: "30",
    name: "atardecer.png",
    folderId: "2",
    ownerId: ALICE,
    contentType: "image/png",
    sizeBytes: Math.round(4.8 * MB),
    status: "ready",
    createdAt: "2026-11-21T19:40:00Z",
  },
  {
    id: "31",
    name: "perfil.webp",
    folderId: "2",
    ownerId: ALICE,
    contentType: "image/webp",
    sizeBytes: 96 * KB,
    status: "ready",
    createdAt: "2026-11-22T10:05:00Z",
  },
  {
    id: "32",
    name: "panorámica.jpg",
    folderId: "2",
    ownerId: ALICE,
    contentType: "image/jpeg",
    sizeBytes: Math.round(12.6 * MB),
    status: "uploading",
    createdAt: "2026-12-07T13:55:00Z",
  },
  // Archivos sueltos en Mi unidad de alice: todos los tipos y estados
  {
    id: "10",
    name: "presentación-final.pdf",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "application/pdf",
    sizeBytes: Math.round(3.4 * MB),
    status: "ready",
    createdAt: "2026-12-01T16:20:00Z",
  },
  {
    id: "11",
    name: "vacaciones.jpg",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "image/jpeg",
    sizeBytes: Math.round(2.1 * MB),
    status: "ready",
    createdAt: "2026-11-28T12:00:00Z",
  },
  {
    id: "12",
    name: "podcast-episodio-3.mp3",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "audio/mpeg",
    sizeBytes: 48 * MB,
    status: "ready",
    createdAt: "2026-11-15T08:10:00Z",
  },
  {
    id: "13",
    name: "demo-proyecto.mp4",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "video/mp4",
    sizeBytes: Math.round(42.7 * MB),
    status: "uploading",
    createdAt: "2026-12-07T13:58:00Z",
  },
  {
    id: "14",
    name: "informe-semestral.docx",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    sizeBytes: 87 * KB,
    status: "ready",
    createdAt: "2026-09-30T19:45:00Z",
  },
  {
    id: "15",
    name: "presupuesto-2027.xlsx",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    sizeBytes: 152 * KB,
    status: "queued",
    createdAt: "2026-12-07T13:59:00Z",
  },
  {
    id: "16",
    name: "respaldo.zip",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "application/zip",
    sizeBytes: 35 * MB,
    status: "ready",
    createdAt: "2026-08-14T07:00:00Z",
  },
  {
    id: "17",
    name: "notas.txt",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "text/plain",
    sizeBytes: 512,
    status: "ready",
    createdAt: "2026-12-05T11:11:00Z",
  },
  // contentType null: el tipo se deduce de la extensión.
  {
    id: "22",
    name: "diagrama.svg",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: null,
    sizeBytes: 18 * KB,
    status: "ready",
    createdAt: "2026-12-02T09:30:00Z",
  },
  // Estos dos NO deben mostrarse en la grilla.
  {
    id: "18",
    name: "subida-fallida.png",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "image/png",
    sizeBytes: 900 * KB,
    status: "error",
    createdAt: "2026-12-07T10:00:00Z",
  },
  {
    id: "19",
    name: "subida-cancelada.mov",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "video/quicktime",
    sizeBytes: 28 * MB,
    status: "cancelled",
    createdAt: "2026-12-07T10:05:00Z",
  },
  // Proyecto compartido (4)
  {
    id: "40",
    name: "enunciado-taller.pdf",
    folderId: "4",
    ownerId: BOB,
    contentType: "application/pdf",
    sizeBytes: Math.round(1.2 * MB),
    status: "ready",
    createdAt: "2026-10-11T09:30:00Z",
  },
  {
    id: "41",
    name: "planificación.xlsx",
    folderId: "4",
    ownerId: BOB,
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    sizeBytes: 45 * KB,
    status: "ready",
    createdAt: "2026-10-15T14:00:00Z",
  },
]

const userRef = (id: string): ApiOwnerRef =>
  Object.values(MOCK_USERS).find((u) => u.id === id) ?? {
    id,
    username: "desconocido",
  }

const findFolder = (id: string) => folders.find((f) => f.id === id)

/** La carpeta y sus padres, de la más cercana a la más alta. */
function chainOf(folder: MockFolder): MockFolder[] {
  const chain = [folder]
  let parent = folder.parentId ? findFolder(folder.parentId) : undefined
  while (parent) {
    chain.push(parent)
    parent = parent.parentId ? findFolder(parent.parentId) : undefined
  }
  return chain
}

/**
 * Permiso del usuario y carpeta visible más alta: la raíz si es owner, o
 * la carpeta compartida más cercana. null si no tiene acceso.
 */
function accessOf(
  folder: MockFolder,
  userId: string,
): { permission: Permission; top: MockFolder } | null {
  const chain = chainOf(folder)
  if (folder.ownerId === userId) {
    return { permission: "owner", top: chain[chain.length - 1] ?? folder }
  }
  for (const ancestor of chain) {
    const share = shares.find(
      (s) => s.folderId === ancestor.id && s.userId === userId,
    )
    if (share) return { permission: share.permission, top: ancestor }
  }
  return null
}

function toFolderView(folder: MockFolder, isTop = false): ApiFolderView {
  return {
    id: folder.id,
    name: folder.name,
    // Lo más alto que ve el usuario viene con parentId null.
    parentId: isTop ? null : folder.parentId,
    ownerId: folder.ownerId,
    createdAt: folder.createdAt,
    owner: userRef(folder.ownerId),
    shared: shares.some((s) => s.folderId === folder.id),
    isRoot: folder.isRoot ?? false,
  }
}

function toFileView({ ownerId, ...file }: MockFile): ApiFileView {
  return {
    ...file,
    owner: userRef(ownerId),
    shared: sharedFileIds.has(file.id),
  }
}

/** GET /folders/:id/contents. Devuelve un ApiError si no se puede ver. */
export function getMockFolderContents(
  id: string,
  asUser: MockUser = "alice",
): ApiFolderContents | ApiError {
  if (!/^\d+$/.test(id)) {
    return { code: "INVALID_ID", message: "El identificador no es válido." }
  }

  const folder = findFolder(id)
  if (!folder) {
    return {
      code: "FOLDER_NOT_FOUND",
      message: "La carpeta no existe o fue eliminada.",
    }
  }

  // Sin ningún acceso, el backend responde 404 para no revelar que existe.
  const access = accessOf(folder, MOCK_USERS[asUser].id)
  if (!access) {
    return { code: "RESOURCE_NOT_FOUND", message: "El recurso no existe" }
  }

  // Padres visibles, desde el más alto hasta el padre directo.
  const chain = chainOf(folder)
  const topIndex = chain.indexOf(access.top)
  const ancestors = chain
    .slice(1, topIndex + 1)
    .reverse()
    .map((f) => ({ id: f.id, name: f.name }))

  return {
    folder: toFolderView(folder, folder === access.top),
    ancestors,
    permission: access.permission,
    folders: folders
      .filter((f) => f.parentId === id)
      .map((f) => toFolderView(f)),
    files: files.filter((f) => f.folderId === id).map(toFileView),
  }
}

/** GET /folders/root: contenido de "Mi unidad" del usuario. */
export function getMockRoot(asUser: MockUser = "alice"): ApiFolderContents {
  const result = getMockFolderContents(ROOT_IDS[asUser], asUser)
  if ("code" in result) throw new Error("La raíz de ejemplo siempre existe")
  return result
}
