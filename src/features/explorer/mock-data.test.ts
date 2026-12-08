import { describe, expect, it } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import { fromFolderContents } from "./adapters"
import { getMockFolderContents, getMockRoot } from "./mock-data"

import type { MockUser } from "./mock-data"
import type { ApiFolderContents } from "./types"

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

const ALICE_ROOT = "100"
const BOB_ROOT = "200"
/** Carpeta de bob compartida con alice en solo lectura. */
const SHARED_WITH_ALICE = "4"
/** Carpeta de alice ("Contratos") compartida con bob en solo lectura. */
const SHARED_WITH_BOB = "3"

function contentsOf(id: string, asUser: MockUser = "alice"): ApiFolderContents {
  return getMockFolderContents(id, asUser)
}

/** Ejecuta fn y devuelve el ApiRequestError que lanza. */
function apiErrorOf(fn: () => unknown): ApiRequestError {
  try {
    fn()
  } catch (error) {
    if (error instanceof ApiRequestError) return error
    throw error
  }
  throw new Error("Se esperaba un ApiRequestError")
}

/** Recorre todo lo que alice puede ver: su Mi unidad y lo compartido. */
function allMockContents(): ApiFolderContents[] {
  const pending = [ALICE_ROOT, SHARED_WITH_ALICE]
  const seen = new Map<string, ApiFolderContents>()

  while (pending.length > 0) {
    const id = pending.pop() as string
    if (seen.has(id)) continue
    const contents = contentsOf(id)
    seen.set(id, contents)
    pending.push(...contents.folders.map((f) => f.id))
  }
  return [...seen.values()]
}

const names = (list: { name: string }[]) => list.map((a) => a.name)

describe("getMockRoot", () => {
  it("devuelve Mi unidad de alice con la forma de GET /folders/root", () => {
    const root = getMockRoot()
    expect(root.folder).toMatchObject({
      id: ALICE_ROOT,
      name: "Mi unidad",
      parentId: null,
      isRoot: true,
    })
    expect(root.ancestors).toEqual([])
    expect(root.permission).toBe("owner")
  })

  it("trae carpetas y archivos sueltos", () => {
    const root = getMockRoot()
    expect(names(root.folders)).toEqual(
      expect.arrayContaining(["Documentos", "Fotos", "Carpeta vacía"]),
    )
    expect(root.files.length).toBeGreaterThan(0)
  })

  it("es igual a pedir el contenido por su id", () => {
    expect(getMockRoot()).toEqual(contentsOf(ALICE_ROOT))
  })

  it("bob tiene su propia Mi unidad", () => {
    const root = getMockRoot("bob")
    expect(root.folder.id).toBe(BOB_ROOT)
    expect(names(root.folders)).toEqual(["Proyecto compartido"])
  })
})

describe("getMockFolderContents", () => {
  it("recorre varias carpetas de ejemplo", () => {
    expect(allMockContents().length).toBeGreaterThan(6)
  })

  it("las subcarpetas y archivos pertenecen a la carpeta pedida", () => {
    for (const contents of allMockContents()) {
      const id = contents.folder.id
      expect(contents.folders.every((f) => f.parentId === id)).toBe(true)
      expect(contents.files.every((f) => f.folderId === id)).toBe(true)
      expect(contents.folder).not.toHaveProperty("permission")
    }
  })

  it("isRoot es true solo en Mi unidad", () => {
    for (const contents of allMockContents()) {
      expect(contents.folder.isRoot).toBe(contents.folder.id === ALICE_ROOT)
      expect(contents.folders.every((f) => !f.isRoot)).toBe(true)
    }
  })

  it("ningún archivo supera el límite de subida de 50 MB", () => {
    for (const contents of allMockContents()) {
      for (const file of contents.files) {
        expect(file.sizeBytes, file.name).toBeLessThanOrEqual(MAX_UPLOAD_BYTES)
      }
    }
  })

  it("shared es true solo con shares directos", () => {
    expect(contentsOf("1").folders.find((f) => f.id === "3")?.shared).toBe(true)
    // "Borradores" está dentro de una carpeta compartida: no es directo.
    expect(contentsOf(SHARED_WITH_ALICE).folders[0]?.shared).toBe(false)
  })

  it("lanza FOLDER_NOT_FOUND (404) si la carpeta no existe", () => {
    expect(apiErrorOf(() => getMockFolderContents("999"))).toMatchObject({
      code: "FOLDER_NOT_FOUND",
      status: 404,
    })
  })

  it("lanza INVALID_ID (400) si el id no es numérico", () => {
    expect(apiErrorOf(() => getMockFolderContents("abc"))).toMatchObject({
      code: "INVALID_ID",
      status: 400,
    })
  })

  it("lanza RESOURCE_NOT_FOUND (404) si el usuario no tiene ningún acceso", () => {
    const error = apiErrorOf(() => getMockFolderContents("1", "bob"))
    expect(error).toMatchObject({ code: "RESOURCE_NOT_FOUND", status: 404 })
    expect(error.message).toBe("El recurso no existe")
  })

  it("la Mi unidad de otro usuario no es accesible", () => {
    expect(
      apiErrorOf(() => getMockFolderContents(BOB_ROOT, "alice")),
    ).toMatchObject({ code: "RESOURCE_NOT_FOUND" })
  })

  it("los archivos de ejemplo usan extensiones permitidas por el backend", () => {
    const allowed =
      /\.(png|jpe?g|webp|gif|raw|mp3|wav|ogg|m4a|flac|aac|mp4|mov|mkv|avi|pdf|docx?|pptx?|xlsx?|odt|txt|csv|md)$/i
    for (const contents of allMockContents()) {
      for (const file of contents.files) {
        expect(file.name, file.name).toMatch(allowed)
      }
    }
  })

  it("no manda archivos cancelados, pero sí los que fallaron al subir", () => {
    const statuses = allMockContents().flatMap((c) =>
      c.files.map((f) => f.status),
    )
    expect(statuses).not.toContain("cancelled")
    expect(statuses).toContain("error")
  })
})

describe("ancestors y parentId", () => {
  it("Mi unidad: ancestors vacío y parentId null", () => {
    const contents = contentsOf(ALICE_ROOT)
    expect(contents.ancestors).toEqual([])
    expect(contents.folder.parentId).toBeNull()
  })

  it("carpeta propia de primer nivel: ancestors empieza en Mi unidad", () => {
    const contents = contentsOf("1")
    expect(contents.permission).toBe("owner")
    expect(contents.ancestors).toEqual([{ id: ALICE_ROOT, name: "Mi unidad" }])
    expect(contents.folder.parentId).toBe(ALICE_ROOT)
  })

  it("owner: desde Mi unidad hasta el padre, sin la actual", () => {
    const contents = contentsOf("7")
    expect(contents.ancestors).toEqual([
      { id: ALICE_ROOT, name: "Mi unidad" },
      { id: "1", name: "Documentos" },
      { id: "3", name: "Contratos" },
    ])
    expect(contents.folder.parentId).toBe("3")
  })

  it("bob entra directo a Contratos: read, ancestors vacío, parentId null", () => {
    const contents = contentsOf(SHARED_WITH_BOB, "bob")
    expect(contents.permission).toBe("read")
    expect(contents.ancestors).toEqual([])
    expect(contents.folder.parentId).toBeNull()
    expect(contents.folder.owner.username).toBe("alice")
  })

  it("bob dentro de lo compartido: ancestors solo hasta lo visible", () => {
    const contents = contentsOf("7", "bob")
    expect(contents.permission).toBe("read")
    expect(contents.ancestors).toEqual([{ id: "3", name: "Contratos" }])
    expect(contents.folder.parentId).toBe("3")
  })

  it("alice dentro de la carpeta compartida por bob: no ve su Mi unidad", () => {
    const contents = contentsOf("9")
    expect(contents.permission).toBe("read")
    expect(contents.ancestors).toEqual([
      { id: SHARED_WITH_ALICE, name: "Proyecto compartido" },
    ])
  })
})

describe("mock-data + adapters", () => {
  it("todas las respuestas pasan por los adaptadores", () => {
    for (const contents of allMockContents()) {
      const ui = fromFolderContents(contents)
      expect(ui.items).toHaveLength(
        contents.folders.length + contents.files.length,
      )
      expect(ui.items.every((i) => i.ownerName !== undefined)).toBe(true)
    }
  })
})
