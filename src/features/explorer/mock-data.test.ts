import { describe, expect, it } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import { fromFolderContents } from "./adapters"
import {
  createMockStore,
  getMockFolderContents,
  getMockRoot,
} from "./mock-data"
import { mimeTypeFor } from "./utils/mime-types"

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

  it("los archivos usan extensiones permitidas y coherentes con su tipo", () => {
    for (const contents of allMockContents()) {
      for (const file of contents.files) {
        const type = mimeTypeFor(file.name)
        expect(type, file.name).not.toBeNull()
        expect(file.contentType ?? type, file.name).toBe(type)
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

describe("createMockStore", () => {
  it("parte con los mismos datos que getMockFolderContents", () => {
    const store = createMockStore()
    expect(store.getRoot()).toEqual(getMockRoot())
    expect(store.getFolderContents("3", "bob")).toEqual(contentsOf("3", "bob"))
  })

  it("cada store es independiente y no cambia los datos iniciales", () => {
    const a = createMockStore()
    const b = createMockStore()
    a.createFolder(ALICE_ROOT, "Solo en a")

    const names = (c: ApiFolderContents) => c.folders.map((f) => f.name)
    expect(names(a.getRoot())).toContain("Solo en a")
    expect(names(b.getRoot())).not.toContain("Solo en a")
    expect(names(getMockRoot())).not.toContain("Solo en a")
  })
})

describe("store.createFolder", () => {
  it("crea la carpeta en el padre, con el nombre sin espacios", () => {
    const store = createMockStore()
    const created = store.createFolder(ALICE_ROOT, "  Recibos  ")

    expect(created).toMatchObject({
      name: "Recibos",
      parentId: ALICE_ROOT,
      isRoot: false,
      owner: { username: "alice" },
    })
    const contents = store.getFolderContents(created.id)
    expect(contents.folder.name).toBe("Recibos")
    expect(contents.folders).toEqual([])
    expect(contents.files).toEqual([])
    expect(store.getRoot().folders.map((f) => f.id)).toContain(created.id)
  })

  it("da ids nuevos y distintos", () => {
    const store = createMockStore()
    const a = store.createFolder(ALICE_ROOT, "A")
    const b = store.createFolder(ALICE_ROOT, "B")
    expect(a.id).not.toBe(b.id)
    expect(() => contentsOf(a.id)).toThrow(ApiRequestError)
  })

  it("también se puede crear dentro de una subcarpeta", () => {
    const store = createMockStore()
    const created = store.createFolder("3", "Firmados")
    expect(store.getFolderContents(created.id).ancestors.at(-1)).toEqual({
      id: "3",
      name: "Contratos",
    })
  })

  it("DUPLICATE_NAME (409) si ya hay una carpeta con ese nombre", () => {
    const error = apiErrorOf(() =>
      createMockStore().createFolder(ALICE_ROOT, "Fotos"),
    )
    expect(error.code).toBe("DUPLICATE_NAME")
    expect(error.status).toBe(409)
  })

  it("compara tras quitar espacios y en NFC", () => {
    const store = createMockStore()
    expect(
      apiErrorOf(() => store.createFolder(ALICE_ROOT, "  Fotos ")).code,
    ).toBe("DUPLICATE_NAME")

    store.createFolder(ALICE_ROOT, "Café")
    expect(
      apiErrorOf(() => store.createFolder(ALICE_ROOT, "Cafe\u0301")).code,
    ).toBe("DUPLICATE_NAME")
  })

  it("distingue mayúsculas: 'fotos' no choca con 'Fotos'", () => {
    expect(() =>
      createMockStore().createFolder(ALICE_ROOT, "fotos"),
    ).not.toThrow()
  })

  it("un archivo con el mismo nombre no cuenta como duplicado", () => {
    expect(() =>
      createMockStore().createFolder(ALICE_ROOT, "notas.txt"),
    ).not.toThrow()
  })

  it("el mismo nombre en otra carpeta no es duplicado", () => {
    expect(() => createMockStore().createFolder("1", "Fotos")).not.toThrow()
  })

  it.each(["", "   ", "a/b", "..", "a\u0000b", "x".repeat(256)])(
    "INVALID_NAME (400) para %j",
    (name) => {
      const error = apiErrorOf(() =>
        createMockStore().createFolder(ALICE_ROOT, name),
      )
      expect(error.code).toBe("INVALID_NAME")
      expect(error.status).toBe(400)
    },
  )

  it("FORBIDDEN (403) si el permiso es read", () => {
    const store = createMockStore()
    const error = apiErrorOf(() =>
      store.createFolder(SHARED_WITH_ALICE, "Nueva"),
    )
    expect(error.code).toBe("FORBIDDEN")
    expect(error.status).toBe(403)
    expect(store.getFolderContents(SHARED_WITH_ALICE).folders).toHaveLength(
      contentsOf(SHARED_WITH_ALICE).folders.length,
    )
  })

  it("RESOURCE_NOT_FOUND (404) sin ningún acceso a la carpeta", () => {
    const error = apiErrorOf(() =>
      createMockStore().createFolder("1", "Nueva", "bob"),
    )
    expect(error.code).toBe("RESOURCE_NOT_FOUND")
    expect(error.status).toBe(404)
  })

  it("FOLDER_NOT_FOUND (404) e INVALID_ID (400) para el padre", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.createFolder("999", "A")).code).toBe(
      "FOLDER_NOT_FOUND",
    )
    expect(apiErrorOf(() => store.createFolder("abc", "A")).code).toBe(
      "INVALID_ID",
    )
  })
})

describe("store.renameFolder", () => {
  it("cambia el nombre, sin espacios en los extremos", () => {
    const store = createMockStore()
    expect(store.renameFolder("2", "  Imágenes ").name).toBe("Imágenes")
    expect(store.getFolderContents("2").folder.name).toBe("Imágenes")
    expect(getMockFolderContents("2").folder.name).toBe("Fotos")
  })

  it("se puede dejar el mismo nombre o cambiar solo mayúsculas", () => {
    const store = createMockStore()
    expect(() => store.renameFolder("2", "Fotos")).not.toThrow()
    expect(store.renameFolder("2", "FOTOS").name).toBe("FOTOS")
  })

  it("ROOT_FOLDER_LOCKED (403) en Mi unidad", () => {
    const error = apiErrorOf(() =>
      createMockStore().renameFolder(ALICE_ROOT, "Mi disco"),
    )
    expect(error.code).toBe("ROOT_FOLDER_LOCKED")
    expect(error.status).toBe(403)
  })

  it("DUPLICATE_NAME (409) con otra carpeta del mismo padre", () => {
    const error = apiErrorOf(() =>
      createMockStore().renameFolder("2", "Documentos"),
    )
    expect(error.code).toBe("DUPLICATE_NAME")
    expect(error.status).toBe(409)
  })

  it("un archivo con el mismo nombre no cuenta como duplicado", () => {
    expect(() => createMockStore().renameFolder("2", "notas.txt")).not.toThrow()
  })

  it("FORBIDDEN (403) con permiso read", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.renameFolder("9", "Otro"))).toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    })
    // La carpeta compartida misma también es de solo lectura.
    expect(
      apiErrorOf(() => store.renameFolder(SHARED_WITH_ALICE, "Otro")).code,
    ).toBe("FORBIDDEN")
  })

  it("INVALID_NAME (400) y RESOURCE_NOT_FOUND (404)", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.renameFolder("2", "a/b")).code).toBe(
      "INVALID_NAME",
    )
    expect(apiErrorOf(() => store.renameFolder("2", "X", "bob")).code).toBe(
      "RESOURCE_NOT_FOUND",
    )
  })
})

describe("store.renameFile", () => {
  /** "vacaciones.jpg" (image/jpeg) en Mi unidad de alice. */
  const JPG = "11"
  /** "esquema.png" con contentType null. */
  const NO_TYPE = "22"

  const fileName = (store: ReturnType<typeof createMockStore>, id: string) =>
    store.getRoot().files.find((f) => f.id === id)?.name

  it("cambia el nombre manteniendo el tipo", () => {
    const store = createMockStore()
    expect(store.renameFile(JPG, " playa.jpg ").name).toBe("playa.jpg")
    expect(fileName(store, JPG)).toBe("playa.jpg")
  })

  it.each(["playa.JPG", "playa.jpeg", "playa.JPEG"])(
    "acepta %s (mismo MIME)",
    (name) => {
      expect(createMockStore().renameFile(JPG, name).name).toBe(name)
    },
  )

  it.each(["playa.png", "playa", "playa.svg", "playa."])(
    "EXTENSION_CHANGE_NOT_ALLOWED para %s",
    (name) => {
      const error = apiErrorOf(() => createMockStore().renameFile(JPG, name))
      expect(error.code).toBe("EXTENSION_CHANGE_NOT_ALLOWED")
      expect(error.status).toBe(400)
    },
  )

  it("sin contentType usa el tipo de la extensión actual", () => {
    const store = createMockStore()
    expect(store.renameFile(NO_TYPE, "plano.PNG").name).toBe("plano.PNG")
    expect(apiErrorOf(() => store.renameFile(NO_TYPE, "plano.jpg")).code).toBe(
      "EXTENSION_CHANGE_NOT_ALLOWED",
    )
  })

  it("DUPLICATE_NAME (409) con otro archivo de la misma carpeta", () => {
    const error = apiErrorOf(() =>
      createMockStore().renameFile(NO_TYPE, "subida-fallida.png"),
    )
    expect(error.code).toBe("DUPLICATE_NAME")
    expect(error.status).toBe(409)
  })

  it("una carpeta con el mismo nombre o un archivo de otra carpeta no chocan", () => {
    const store = createMockStore()
    store.createFolder(ALICE_ROOT, "x.pdf")
    expect(() => store.renameFile("10", "x.pdf")).not.toThrow()
    // "currículum.pdf" está en Documentos, no en Mi unidad.
    expect(() => store.renameFile("10", "currículum.pdf")).not.toThrow()
  })

  it("FORBIDDEN (403) con permiso read", () => {
    expect(
      apiErrorOf(() => createMockStore().renameFile("40", "otro.pdf")),
    ).toMatchObject({ code: "FORBIDDEN", status: 403 })
  })

  it("FILE_NOT_FOUND (404), INVALID_ID (400) e INVALID_NAME (400)", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.renameFile("999", "a.pdf")).code).toBe(
      "FILE_NOT_FOUND",
    )
    expect(apiErrorOf(() => store.renameFile("abc", "a.pdf")).code).toBe(
      "INVALID_ID",
    )
    expect(apiErrorOf(() => store.renameFile(JPG, "..")).code).toBe(
      "INVALID_NAME",
    )
  })

  it("RESOURCE_NOT_FOUND (404) sin acceso a la carpeta del archivo", () => {
    expect(
      apiErrorOf(() => createMockStore().renameFile(JPG, "a.jpg", "bob")).code,
    ).toBe("RESOURCE_NOT_FOUND")
  })
})

describe("store.deleteFolder", () => {
  it("elimina la carpeta con todas sus subcarpetas y archivos", () => {
    const store = createMockStore()
    // Documentos (1) > Contratos (3) > 2026 (7), con archivos en 1 y 3.
    store.deleteFolder("1")

    expect(store.getRoot().folders.map((f) => f.id)).not.toContain("1")
    for (const id of ["1", "3", "7"]) {
      expect(apiErrorOf(() => store.getFolderContents(id)).code, id).toBe(
        "FOLDER_NOT_FOUND",
      )
    }
    // Los archivos de dentro tampoco existen (contrato-2026.pdf es el 1).
    expect(apiErrorOf(() => store.deleteFile("1")).code).toBe("FILE_NOT_FOUND")
  })

  it("no toca las carpetas hermanas ni los datos iniciales", () => {
    const store = createMockStore()
    store.deleteFolder("1")
    const names = store.getRoot().folders.map((f) => f.name)
    expect(names).toEqual(expect.arrayContaining(["Fotos", "Carpeta vacía"]))
    expect(getMockFolderContents("3").folder.name).toBe("Contratos")
  })

  it("ROOT_FOLDER_LOCKED (403) en Mi unidad", () => {
    const error = apiErrorOf(() => createMockStore().deleteFolder(ALICE_ROOT))
    expect(error.code).toBe("ROOT_FOLDER_LOCKED")
    expect(error.status).toBe(403)
  })

  it("FORBIDDEN (403) con permiso read", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.deleteFolder("9"))).toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    })
    expect(store.getFolderContents("9").folder.name).toBe("Borradores")
  })

  it("RESOURCE_NOT_FOUND, FOLDER_NOT_FOUND e INVALID_ID", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.deleteFolder("1", "bob")).code).toBe(
      "RESOURCE_NOT_FOUND",
    )
    expect(apiErrorOf(() => store.deleteFolder("999")).code).toBe(
      "FOLDER_NOT_FOUND",
    )
    expect(apiErrorOf(() => store.deleteFolder("abc")).code).toBe("INVALID_ID")
  })
})

describe("store.deleteFile", () => {
  const fileIds = (store: ReturnType<typeof createMockStore>) =>
    store.getRoot().files.map((f) => f.id)

  it("elimina solo ese archivo", () => {
    const store = createMockStore()
    const before = fileIds(store)
    store.deleteFile("17")
    expect(fileIds(store)).toEqual(before.filter((id) => id !== "17"))
  })

  it.each([
    ["13", "uploading"],
    ["15", "queued"],
    ["18", "error"],
  ])("también elimina el archivo %s (%s)", (id) => {
    const store = createMockStore()
    store.deleteFile(id)
    expect(fileIds(store)).not.toContain(id)
  })

  it("FORBIDDEN (403) con permiso read", () => {
    expect(apiErrorOf(() => createMockStore().deleteFile("40"))).toMatchObject({
      code: "FORBIDDEN",
      status: 403,
    })
  })

  it("FILE_NOT_FOUND, INVALID_ID y RESOURCE_NOT_FOUND", () => {
    const store = createMockStore()
    expect(apiErrorOf(() => store.deleteFile("999")).code).toBe(
      "FILE_NOT_FOUND",
    )
    expect(apiErrorOf(() => store.deleteFile("abc")).code).toBe("INVALID_ID")
    expect(apiErrorOf(() => store.deleteFile("17", "bob")).code).toBe(
      "RESOURCE_NOT_FOUND",
    )
  })
})
