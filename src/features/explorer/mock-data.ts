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
 *
 * getMockFolderContents y getMockRoot leen los datos iniciales (fijos).
 * createMockStore() entrega una copia editable con las acciones que imitan
 * las reglas y los errores del backend (la usa /dev-explorer).
 */
import { ApiRequestError } from "@/lib/api"

import {
  normalizeName,
  validateFileRename,
  validateName,
} from "./utils/validate-name"

import type {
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

const SEED_FOLDERS: readonly MockFolder[] = [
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

const SEED_FILES: readonly MockFile[] = [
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
    name: "acta-reunión.md",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: "text/markdown",
    sizeBytes: 6 * KB,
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
    name: "esquema.png",
    folderId: ROOT_IDS.alice,
    ownerId: ALICE,
    contentType: null,
    sizeBytes: 18 * KB,
    status: "ready",
    createdAt: "2026-12-02T09:30:00Z",
  },
  // Subida fallida: se muestra con la marca "Error al subir" y solo se
  // puede eliminar (si se ocultara, ocuparía el nombre sin poder borrarse).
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

/** Las "tablas" que se pueden consultar y, en el store, modificar. */
interface MockDb {
  folders: MockFolder[]
  files: MockFile[]
}

const SEED_DB: MockDb = {
  folders: SEED_FOLDERS as MockFolder[],
  files: SEED_FILES as MockFile[],
}

const userRef = (id: string): ApiOwnerRef =>
  Object.values(MOCK_USERS).find((u) => u.id === id) ?? {
    id,
    username: "desconocido",
  }

/** La carpeta y sus padres, de la más cercana a la más alta. */
function chainOf(db: MockDb, folder: MockFolder): MockFolder[] {
  const findFolder = (id: string) => db.folders.find((f) => f.id === id)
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
  db: MockDb,
  folder: MockFolder,
  userId: string,
): { permission: Permission; top: MockFolder } | null {
  const chain = chainOf(db, folder)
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

/**
 * Busca la carpeta y el acceso del usuario, con los mismos errores que el
 * backend: INVALID_ID (400), FOLDER_NOT_FOUND (404) y, sin ningún acceso,
 * RESOURCE_NOT_FOUND (404) para no revelar que existe.
 */
function findAccessibleFolder(db: MockDb, id: string, asUser: MockUser) {
  if (!/^\d+$/.test(id)) {
    throw new ApiRequestError(
      "El identificador no es válido.",
      "INVALID_ID",
      400,
    )
  }

  const folder = db.folders.find((f) => f.id === id)
  if (!folder) {
    throw new ApiRequestError(
      "La carpeta no existe o fue eliminada.",
      "FOLDER_NOT_FOUND",
      404,
    )
  }

  const access = accessOf(db, folder, MOCK_USERS[asUser].id)
  if (!access) {
    throw new ApiRequestError("El recurso no existe", "RESOURCE_NOT_FOUND", 404)
  }

  return { folder, ...access }
}

function folderContents(
  db: MockDb,
  id: string,
  asUser: MockUser,
): ApiFolderContents {
  const { folder, permission, top } = findAccessibleFolder(db, id, asUser)

  // Padres visibles, desde el más alto hasta el padre directo.
  const chain = chainOf(db, folder)
  const topIndex = chain.indexOf(top)
  const ancestors = chain
    .slice(1, topIndex + 1)
    .reverse()
    .map((f) => ({ id: f.id, name: f.name }))

  return {
    folder: toFolderView(folder, folder === top),
    ancestors,
    permission,
    folders: db.folders
      .filter((f) => f.parentId === id)
      .map((f) => toFolderView(f)),
    files: db.files.filter((f) => f.folderId === id).map(toFileView),
  }
}

/**
 * GET /folders/:id/contents sobre los datos iniciales. Si no se puede ver,
 * lanza un ApiRequestError con el mismo code, message y status que el
 * cliente real.
 */
export function getMockFolderContents(
  id: string,
  asUser: MockUser = "alice",
): ApiFolderContents {
  return folderContents(SEED_DB, id, asUser)
}

/** GET /folders/root: contenido de "Mi unidad" del usuario. */
export function getMockRoot(asUser: MockUser = "alice"): ApiFolderContents {
  return getMockFolderContents(ROOT_IDS[asUser], asUser)
}

export interface MockStore {
  getRoot: (asUser?: MockUser) => ApiFolderContents
  getFolderContents: (id: string, asUser?: MockUser) => ApiFolderContents
  /** POST /folders: crea una carpeta dentro de parentId. */
  createFolder: (
    parentId: string,
    name: string,
    asUser?: MockUser,
  ) => ApiFolderView
  /** PATCH /folders/:id: cambia el nombre de una carpeta. */
  renameFolder: (id: string, name: string, asUser?: MockUser) => ApiFolderView
  /** PATCH /files/:id: cambia el nombre de un archivo (sin cambiar su tipo). */
  renameFile: (id: string, name: string, asUser?: MockUser) => ApiFileView
  /** DELETE /folders/:id: elimina la carpeta y todo su contenido. */
  deleteFolder: (id: string, asUser?: MockUser) => void
  /** DELETE /files/:id: elimina el archivo (también si está subiendo o falló). */
  deleteFile: (id: string, asUser?: MockUser) => void
}

/**
 * Copia editable de los datos de ejemplo. Cada store es independiente, así
 * que las pruebas y /dev-explorer no se afectan entre sí. Valida en el
 * mismo orden que el backend: primero el cuerpo (INVALID_ID, INVALID_NAME),
 * luego el acceso (404), Mi unidad (ROOT_FOLDER_LOCKED 403), el permiso
 * (FORBIDDEN 403), la extensión (EXTENSION_CHANGE_NOT_ALLOWED 400) y los
 * conflictos (DUPLICATE_NAME 409).
 */
export function createMockStore(): MockStore {
  const db: MockDb = {
    folders: SEED_FOLDERS.map((f) => ({ ...f })),
    files: SEED_FILES.map((f) => ({ ...f })),
  }
  let nextId = 1000

  const assertCanEdit = (permission: Permission) => {
    if (permission === "read") {
      throw new ApiRequestError(
        "No tienes permiso para realizar esta acción.",
        "FORBIDDEN",
        403,
      )
    }
  }

  const assertValidName = (name: string) => {
    const message = validateName(name)
    if (message) throw new ApiRequestError(message, "INVALID_NAME", 400)
  }

  /**
   * DUPLICATE_NAME si en la carpeta ya hay otro elemento del mismo tipo
   * con ese nombre (tras trim y NFC). Una carpeta y un archivo con el mismo
   * nombre no chocan. exceptId excluye al propio elemento al renombrar.
   */
  const assertUniqueName = (
    type: "folder" | "file",
    parentId: string,
    name: string,
    exceptId?: string,
  ) => {
    const normalized = normalizeName(name)
    const siblings =
      type === "folder"
        ? db.folders.filter((f) => f.parentId === parentId)
        : db.files.filter((f) => f.folderId === parentId)
    if (
      siblings.some(
        (s) => s.id !== exceptId && normalizeName(s.name) === normalized,
      )
    ) {
      throw new ApiRequestError(
        type === "folder"
          ? "Ya existe una carpeta con ese nombre en esta ubicación."
          : "Ya existe un archivo con ese nombre en esta ubicación.",
        "DUPLICATE_NAME",
        409,
      )
    }
  }

  const getFolderContents = (id: string, asUser: MockUser = "alice") =>
    folderContents(db, id, asUser)

  /** Mi unidad no se puede renombrar ni eliminar. */
  const assertNotRoot = (folder: MockFolder) => {
    if (folder.isRoot) {
      throw new ApiRequestError(
        "La carpeta raíz no se puede modificar.",
        "ROOT_FOLDER_LOCKED",
        403,
      )
    }
  }

  /**
   * Busca el archivo con los errores del backend: INVALID_ID (400),
   * FILE_NOT_FOUND (404) y los de su carpeta, porque el acceso a un archivo
   * es el de la carpeta que lo contiene.
   */
  const findAccessibleFile = (id: string, asUser: MockUser) => {
    if (!/^\d+$/.test(id)) {
      throw new ApiRequestError(
        "El identificador no es válido.",
        "INVALID_ID",
        400,
      )
    }
    const file = db.files.find((f) => f.id === id)
    if (!file) {
      throw new ApiRequestError(
        "El archivo no existe o fue eliminado.",
        "FILE_NOT_FOUND",
        404,
      )
    }
    const { permission } = findAccessibleFolder(db, file.folderId, asUser)
    return { file, permission }
  }

  return {
    getFolderContents,
    getRoot: (asUser = "alice") => getFolderContents(ROOT_IDS[asUser], asUser),

    createFolder(parentId, name, asUser = "alice") {
      assertValidName(name)
      const { folder: parent, permission } = findAccessibleFolder(
        db,
        parentId,
        asUser,
      )
      assertCanEdit(permission)

      assertUniqueName("folder", parent.id, name)

      const folder: MockFolder = {
        id: String(nextId++),
        name: normalizeName(name),
        parentId: parent.id,
        // La carpeta nueva es del dueño de la carpeta padre, así quien la
        // creó con permiso edit la sigue viendo por el mismo share.
        ownerId: parent.ownerId,
        createdAt: new Date().toISOString(),
      }
      db.folders.push(folder)
      return toFolderView(folder)
    },

    renameFolder(id, name, asUser = "alice") {
      assertValidName(name)
      const { folder, permission, top } = findAccessibleFolder(db, id, asUser)
      assertNotRoot(folder)
      assertCanEdit(permission)
      if (folder.parentId !== null) {
        assertUniqueName("folder", folder.parentId, name, folder.id)
      }

      folder.name = normalizeName(name)
      return toFolderView(folder, folder === top)
    },

    renameFile(id, name, asUser = "alice") {
      assertValidName(name)
      const { file, permission } = findAccessibleFile(id, asUser)
      assertCanEdit(permission)

      const extensionError = validateFileRename(
        file.name,
        file.contentType,
        name,
      )
      if (extensionError) {
        throw new ApiRequestError(
          extensionError,
          "EXTENSION_CHANGE_NOT_ALLOWED",
          400,
        )
      }
      assertUniqueName("file", file.folderId, name, file.id)

      file.name = normalizeName(name)
      return toFileView(file)
    },

    deleteFolder(id, asUser = "alice") {
      const { folder, permission } = findAccessibleFolder(db, id, asUser)
      assertNotRoot(folder)
      assertCanEdit(permission)

      // La carpeta, todas sus subcarpetas y los archivos de cada una.
      const removed = new Set([folder.id])
      let grew = true
      while (grew) {
        grew = false
        for (const f of db.folders) {
          if (
            f.parentId !== null &&
            removed.has(f.parentId) &&
            !removed.has(f.id)
          ) {
            removed.add(f.id)
            grew = true
          }
        }
      }
      db.folders = db.folders.filter((f) => !removed.has(f.id))
      db.files = db.files.filter((f) => !removed.has(f.folderId))
    },

    deleteFile(id, asUser = "alice") {
      const { file, permission } = findAccessibleFile(id, asUser)
      assertCanEdit(permission)
      db.files = db.files.filter((f) => f.id !== file.id)
    },
  }
}
