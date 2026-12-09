/**
 * Un lector (carpeta compartida con permiso "read") abre /folder/<id> y no
 * ve las acciones de edición: ni "Nueva carpeta" ni "Subir archivo" en la
 * barra, ni Renombrar ni Eliminar en el menú de los elementos.
 *
 * Los datos los prepara el dueño por la API: crea una carpeta con una
 * subcarpeta adentro y la comparte con el lector.
 */
import { expect, test } from "@playwright/test"

import { E2EApi } from "./support/api"
import { storageStateFile } from "./support/env"
import { itemRow, openItemMenu, uniqueName } from "./support/explorer"
import { readRunUsers } from "./support/users"

import type { FolderRef } from "./support/api"

test.use({ storageState: storageStateFile("reader") })

let shared: FolderRef
let child: FolderRef

test.beforeAll(async () => {
  const owner = await E2EApi.as("owner")
  try {
    shared = await owner.createFolder(uniqueName("Compartida e2e"))
    child = await owner.createFolder(uniqueName("Subcarpeta e2e"), shared.id)
    await owner.share({
      resourceType: "folder",
      resourceId: shared.id,
      username: readRunUsers().reader.username,
      permission: "read",
    })
  } finally {
    await owner.dispose()
  }
})

test("el lector no ve acciones de edición en una carpeta compartida", async ({
  page,
}) => {
  await page.goto(`/folder/${shared.id}`)

  await test.step("ve la carpeta y su contenido", async () => {
    // Antes de comprobar lo que falta, hay que asegurar que la carpeta
    // cargó: si no, los botones faltarían por un error y no por el permiso.
    await expect(itemRow(page, child.name)).toBeVisible()
  })

  await test.step("la barra no tiene «Nueva carpeta» ni «Subir archivo»", async () => {
    await expect(
      page.getByRole("button", { name: "Nueva carpeta" }),
    ).toHaveCount(0)
    await expect(
      page.getByRole("button", { name: "Subir archivo" }),
    ).toHaveCount(0)
  })

  await test.step("el menú del elemento no tiene Renombrar ni Eliminar", async () => {
    const menu = await openItemMenu(page, child.name)
    await expect(menu.getByRole("menuitem", { name: "Abrir" })).toBeVisible()
    await expect(menu.getByRole("menuitem", { name: "Renombrar" })).toHaveCount(
      0,
    )
    await expect(menu.getByRole("menuitem", { name: "Eliminar" })).toHaveCount(
      0,
    )
    await expect(menu.getByRole("menuitem", { name: "Compartir" })).toHaveCount(
      0,
    )
  })
})
