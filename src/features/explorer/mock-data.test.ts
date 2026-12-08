import { describe, expect, it } from "vite-plus/test"

import { fromFolderContents, fromRootFolders, isApiError } from "./adapters"
import { getMockFolderContents, getMockRootFolders } from "./mock-data"

import type { MockUser } from "./mock-data"
import type { ApiFolderContents } from "./types"

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

/** Carpeta de bob compartida con alice en solo lectura. */
const SHARED_WITH_ALICE = "4"
/** Carpeta de alice ("Contratos") compartida con bob en solo lectura. */
const SHARED_WITH_BOB = "3"

function contentsOf(id: string, asUser: MockUser = "alice"): ApiFolderContents {
  const result = getMockFolderContents(id, asUser)
  if (isApiError(result)) throw new Error(`${id}: ${result.code}`)
  return result
}

/** Recorre todas las carpetas alcanzables desde la raíz y la compartida. */
function allMockContents(): ApiFolderContents[] {
  const pending = [...getMockRootFolders().map((f) => f.id), SHARED_WITH_ALICE]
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

describe("getMockRootFolders", () => {
  it("devuelve solo carpetas raíz propias de alice", () => {
    const roots = getMockRootFolders()
    expect(roots.length).toBeGreaterThan(0)
    expect(roots.every((f) => f.parentId === null)).toBe(true)
    expect(roots.every((f) => f.owner.username === "alice")).toBe(true)
    expect(roots.map((f) => f.id)).not.toContain(SHARED_WITH_ALICE)
  })

  it("para bob devuelve sus propias carpetas raíz", () => {
    expect(names(getMockRootFolders("bob"))).toEqual(["Proyecto compartido"])
  })

  it("tiene la forma de la API (owner y shared, sin permission)", () => {
    for (const folder of getMockRootFolders()) {
      expect(folder).not.toHaveProperty("permission")
      expect(folder.owner.id).toBe(folder.ownerId)
      expect(typeof folder.shared).toBe("boolean")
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

  it("shared es true solo con shares directos", () => {
    expect(contentsOf("1").folders.find((f) => f.id === "3")?.shared).toBe(true)
    // "Borradores" está dentro de una carpeta compartida: no es directo.
    expect(contentsOf(SHARED_WITH_ALICE).folders[0]?.shared).toBe(false)
  })

  it("devuelve FOLDER_NOT_FOUND si la carpeta no existe", () => {
    expect(getMockFolderContents("999")).toMatchObject({
      code: "FOLDER_NOT_FOUND",
    })
  })

  it("devuelve INVALID_ID si el id no es numérico", () => {
    expect(getMockFolderContents("abc")).toMatchObject({ code: "INVALID_ID" })
  })

  it("devuelve RESOURCE_NOT_FOUND si el usuario no tiene ningún acceso", () => {
    expect(getMockFolderContents("1", "bob")).toEqual({
      code: "RESOURCE_NOT_FOUND",
      message: "El recurso no existe",
    })
  })
})

describe("ancestors y parentId", () => {
  it("raíz propia: ancestors vacío y parentId null", () => {
    const contents = contentsOf("1")
    expect(contents.permission).toBe("owner")
    expect(contents.ancestors).toEqual([])
    expect(contents.folder.parentId).toBeNull()
  })

  it("owner: desde la carpeta raíz hasta el padre, sin la actual", () => {
    const contents = contentsOf("7")
    expect(contents.ancestors).toEqual([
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

  it("alice dentro de la carpeta compartida por bob", () => {
    const contents = contentsOf("9")
    expect(contents.permission).toBe("read")
    expect(contents.ancestors).toEqual([
      { id: "4", name: "Proyecto compartido" },
    ])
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
      expect(ui.items.every((i) => i.ownerName !== undefined)).toBe(true)
    }
  })
})
