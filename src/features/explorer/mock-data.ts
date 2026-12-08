/**
 * Datos de ejemplo con la forma REAL de la API (sin llamar al backend).
 * Se guardan como "tablas" y las funciones arman las respuestas de
 * GET /folders y GET /folders/:id/contents, que luego pasan por adapters.ts
 * igual que pasará con la API.
 *
 * Ningún archivo de ejemplo supera 50 MB, el límite de subida del proyecto.
 */
import type {
  ApiError,
  ApiFileView,
  ApiFolderContents,
  ApiFolderView,
  ApiRootFolders,
  Permission,
} from "./types"

const KB = 1024
const MB = 1024 * KB

/** Usuario actual (alice) y otra persona que comparte con ella (bob). */
const ME = "1"
const BOB = "2"

/** Carpeta + permiso del usuario actual sobre ella (lo calcula el backend). */
type MockFolder = ApiFolderView & { permission: Permission }

const folders: MockFolder[] = [
  // Carpetas raíz de alice
  {
    id: "1",
    name: "Documentos",
    parentId: null,
    ownerId: ME,
    createdAt: "2026-11-02T10:15:00Z",
    permission: "owner",
  },
  {
    id: "2",
    name: "Fotos",
    parentId: null,
    ownerId: ME,
    createdAt: "2026-11-20T18:30:00Z",
    permission: "owner",
  },
  {
    id: "5",
    name: "Carpeta vacía",
    parentId: null,
    ownerId: ME,
    createdAt: "2026-12-06T22:45:00Z",
    permission: "owner",
  },
  {
    id: "6",
    name: "Varios",
    parentId: null,
    ownerId: ME,
    createdAt: "2026-11-10T09:00:00Z",
    permission: "owner",
  },
  // Subcarpetas de alice
  {
    id: "3",
    name: "Contratos",
    parentId: "1",
    ownerId: ME,
    createdAt: "2026-11-03T09:00:00Z",
    permission: "owner",
  },
  {
    id: "7",
    name: "2026",
    parentId: "3",
    ownerId: ME,
    createdAt: "2026-12-07T14:00:00Z",
    permission: "owner",
  },
  // Carpeta de bob compartida con alice en solo lectura. No aparece en
  // GET /folders (que solo trae las carpetas raíz propias): se entra por id.
  {
    id: "4",
    name: "Proyecto compartido",
    parentId: null,
    ownerId: BOB,
    createdAt: "2026-10-11T09:00:00Z",
    permission: "read",
  },
  {
    id: "9",
    name: "Borradores",
    parentId: "4",
    ownerId: BOB,
    createdAt: "2026-10-20T16:00:00Z",
    permission: "read",
  },
]

const files: ApiFileView[] = [
  // Documentos (1)
  {
    id: "20",
    name: "currículum.pdf",
    folderId: "1",
    contentType: "application/pdf",
    sizeBytes: 230 * KB,
    status: "ready",
    createdAt: "2026-11-04T15:30:00Z",
  },
  {
    id: "21",
    name: "gastos.csv",
    folderId: "1",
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
    contentType: "image/png",
    sizeBytes: Math.round(4.8 * MB),
    status: "ready",
    createdAt: "2026-11-21T19:40:00Z",
  },
  {
    id: "31",
    name: "perfil.webp",
    folderId: "2",
    contentType: "image/webp",
    sizeBytes: 96 * KB,
    status: "ready",
    createdAt: "2026-11-22T10:05:00Z",
  },
  {
    id: "32",
    name: "panorámica.jpg",
    folderId: "2",
    contentType: "image/jpeg",
    sizeBytes: Math.round(12.6 * MB),
    status: "uploading",
    createdAt: "2026-12-07T13:55:00Z",
  },
  // Varios (6): todos los tipos y estados
  {
    id: "10",
    name: "presentación-final.pdf",
    folderId: "6",
    contentType: "application/pdf",
    sizeBytes: Math.round(3.4 * MB),
    status: "ready",
    createdAt: "2026-12-01T16:20:00Z",
  },
  {
    id: "11",
    name: "vacaciones.jpg",
    folderId: "6",
    contentType: "image/jpeg",
    sizeBytes: Math.round(2.1 * MB),
    status: "ready",
    createdAt: "2026-11-28T12:00:00Z",
  },
  {
    id: "12",
    name: "podcast-episodio-3.mp3",
    folderId: "6",
    contentType: "audio/mpeg",
    sizeBytes: 48 * MB,
    status: "ready",
    createdAt: "2026-11-15T08:10:00Z",
  },
  {
    id: "13",
    name: "demo-proyecto.mp4",
    folderId: "6",
    contentType: "video/mp4",
    sizeBytes: Math.round(42.7 * MB),
    status: "uploading",
    createdAt: "2026-12-07T13:58:00Z",
  },
  {
    id: "14",
    name: "informe-semestral.docx",
    folderId: "6",
    contentType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    sizeBytes: 87 * KB,
    status: "ready",
    createdAt: "2026-09-30T19:45:00Z",
  },
  {
    id: "15",
    name: "presupuesto-2027.xlsx",
    folderId: "6",
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    sizeBytes: 152 * KB,
    status: "queued",
    createdAt: "2026-12-07T13:59:00Z",
  },
  {
    id: "16",
    name: "respaldo.zip",
    folderId: "6",
    contentType: "application/zip",
    sizeBytes: 35 * MB,
    status: "ready",
    createdAt: "2026-08-14T07:00:00Z",
  },
  {
    id: "17",
    name: "notas.txt",
    folderId: "6",
    contentType: "text/plain",
    sizeBytes: 512,
    status: "ready",
    createdAt: "2026-12-05T11:11:00Z",
  },
  // contentType null: el tipo se deduce de la extensión.
  {
    id: "22",
    name: "diagrama.svg",
    folderId: "6",
    contentType: null,
    sizeBytes: 18 * KB,
    status: "ready",
    createdAt: "2026-12-02T09:30:00Z",
  },
  // Estos dos NO deben mostrarse en la grilla.
  {
    id: "18",
    name: "subida-fallida.png",
    folderId: "6",
    contentType: "image/png",
    sizeBytes: 900 * KB,
    status: "error",
    createdAt: "2026-12-07T10:00:00Z",
  },
  {
    id: "19",
    name: "subida-cancelada.mov",
    folderId: "6",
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
    contentType: "application/pdf",
    sizeBytes: Math.round(1.2 * MB),
    status: "ready",
    createdAt: "2026-10-11T09:30:00Z",
  },
  {
    id: "41",
    name: "planificación.xlsx",
    folderId: "4",
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    sizeBytes: 45 * KB,
    status: "ready",
    createdAt: "2026-10-15T14:00:00Z",
  },
]

/** Quita el permiso: la API no lo incluye dentro de cada FolderView. */
function toView(folder: MockFolder): ApiFolderView {
  const { id, name, parentId, ownerId, createdAt } = folder
  return { id, name, parentId, ownerId, createdAt }
}

/** GET /folders */
export function getMockRootFolders(): ApiRootFolders {
  return folders
    .filter((f) => f.parentId === null && f.ownerId === ME)
    .map(toView)
}

/** GET /folders/:id/contents. Devuelve un ApiError si el id no sirve. */
export function getMockFolderContents(
  id: string,
): ApiFolderContents | ApiError {
  if (!/^\d+$/.test(id)) {
    return { code: "INVALID_ID", message: "El identificador no es válido." }
  }

  const folder = folders.find((f) => f.id === id)
  if (!folder) {
    return {
      code: "FOLDER_NOT_FOUND",
      message: "La carpeta no existe o fue eliminada.",
    }
  }

  return {
    folder: toView(folder),
    permission: folder.permission,
    folders: folders.filter((f) => f.parentId === id).map(toView),
    files: files.filter((f) => f.folderId === id),
  }
}
