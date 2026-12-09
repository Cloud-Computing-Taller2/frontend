/**
 * Compartir desde la interfaz: el dueño comparte una carpeta con el lector
 * (permiso Lectura) con el diálogo "Compartir", y el lector la ve en
 * "Compartido conmigo" y puede abrirla.
 *
 * La carpeta (con una subcarpeta adentro, para saber que se abrió) la crea
 * el dueño por la API; lo que se prueba es compartir y abrir.
 */
import { expect, test } from "@playwright/test"

import { E2EApi } from "./support/api"
import { storageStateFile } from "./support/env"
import {
  itemButton,
  itemRow,
  openItemMenu,
  uniqueName,
} from "./support/explorer"
import { readRunUsers } from "./support/users"

import type { FolderRef } from "./support/api"

let folder: FolderRef
let child: FolderRef

test.beforeAll(async () => {
  const owner = await E2EApi.as("owner")
  try {
    folder = await owner.createFolder(uniqueName("Para compartir e2e"))
    child = await owner.createFolder(uniqueName("Adentro e2e"), folder.id)
  } finally {
    await owner.dispose()
  }
})

test("el dueño comparte una carpeta y el lector la abre desde «Compartido conmigo»", async ({
  page,
  browser,
}) => {
  const reader = readRunUsers().reader.username

  await test.step("el dueño la comparte con Lectura", async () => {
    await page.goto("/drive")
    const menu = await openItemMenu(page, folder.name)
    await menu.getByRole("menuitem", { name: "Compartir" }).click()

    const dialog = page.getByRole("dialog", {
      name: `Compartir «${folder.name}»`,
    })
    await dialog.getByLabel("Agregar persona").fill(reader)
    await dialog.getByRole("button", { name: reader, exact: true }).click()

    await dialog.getByRole("combobox", { name: "Permiso", exact: true }).click()
    await page.getByRole("option", { name: "Lectura" }).click()
    await dialog.getByRole("button", { name: "Compartir", exact: true }).click()

    // No hay aviso de éxito: la confirmación es que aparece en
    // "Personas con acceso", con su propio selector de permiso.
    await expect(
      dialog.getByRole("combobox", { name: `Permiso de ${reader}` }),
    ).toHaveText("Lectura")

    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
  })

  const readerContext = await browser.newContext({
    storageState: storageStateFile("reader"),
  })
  try {
    const readerPage = await readerContext.newPage()

    await test.step("el lector la ve en «Compartido conmigo»", async () => {
      await readerPage.goto("/drive")
      await readerPage.getByRole("link", { name: "Compartido conmigo" }).click()
      await expect(readerPage).toHaveURL(/\/shared$/)
      await expect(itemRow(readerPage, folder.name)).toBeVisible()
    })

    await test.step("y puede abrirla", async () => {
      await itemButton(readerPage, folder.name).click()
      await expect(readerPage).toHaveURL(new RegExp(`/folder/${folder.id}$`))
      await expect(itemRow(readerPage, child.name)).toBeVisible()
    })
  } finally {
    await readerContext.close()
  }
})
