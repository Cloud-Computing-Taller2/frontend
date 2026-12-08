import { describe, expect, it } from "vite-plus/test"

import { fromFolderContents, fromRootFolders, isApiError } from "./adapters"
import { getMockFolderContents, getMockRootFolders } from "./mock-data"

import type { ApiFolderContents } from "./types"

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

/** Carpeta compartida en solo lectura: no sale en GET /folders. */
const SHARED_FOLDER_ID = "4"

function contentsOf(id: string): ApiFolderContents {
  const result = getMockFolderContents(id)
  if (isApiError(result)) throw new Error(`${id}: ${result.code}`)
  return result
}

/** Recorre todas las carpetas alcanzables desde la raíz y la compartida. */
function allMockContents(): ApiFolderContents[] {
  const pending = [...getMockRootFolders().map((f) => f.id), SHARED_FOLDER_ID]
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

describe("getMockRootFolders", () => {
  it("devuelve solo carpetas raíz propias", () => {
    const roots = getMockRootFolders()
    expect(roots.length).toBeGreaterThan(0)
    expect(roots.every((f) => f.parentId === null)).toBe(true)
    expect(roots.map((f) => f.id)).not.toContain(SHARED_FOLDER_ID)
  })

  it("tiene la forma de la API (sin permission)", () => {
    for (const folder of getMockRootFolders()) {
      expect(folder).not.toHaveProperty("permission")
    }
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

  it("ningún archivo supera el límite de subida de 50 MB", () => {
    for (const contents of allMockContents()) {
      for (const file of contents.files) {
        expect(file.sizeBytes, file.name).toBeLessThanOrEqual(MAX_UPLOAD_BYTES)
      }
    }
  })

  it("la carpeta compartida es de solo lectura", () => {
    expect(contentsOf(SHARED_FOLDER_ID).permission).toBe("read")
  })

  it("devuelve FOLDER_NOT_FOUND si la carpeta no existe", () => {
    expect(getMockFolderContents("999")).toMatchObject({
      code: "FOLDER_NOT_FOUND",
    })
  })

  it("devuelve INVALID_ID si el id no es numérico", () => {
    expect(getMockFolderContents("abc")).toMatchObject({ code: "INVALID_ID" })
  })
})

describe("mock-data + adapters", () => {
  it("todas las respuestas pasan por los adaptadores", () => {
    expect(() => fromRootFolders(getMockRootFolders())).not.toThrow()
    for (const contents of allMockContents()) {
      const ui = fromFolderContents(contents)
      expect(ui.items).toHaveLength(
        contents.folders.length + contents.files.length,
      )
    }
  })
})
