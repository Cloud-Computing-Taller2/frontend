/**
 * Crear, renombrar y eliminar una carpeta en "Mi unidad" desde la interfaz,
 * como el dueño (sesión guardada por el setup).
 */
import { expect, test } from "@playwright/test"

import {
  itemButton,
  itemRow,
  openItemMenu,
  toast,
  uniqueName,
} from "./support/explorer"

test("crea, renombra y elimina una carpeta", async ({ page }) => {
  const name = uniqueName("Carpeta e2e")
  const renamed = `${name} renombrada`

  await page.goto("/drive")

  await test.step("crea la carpeta con «Nueva carpeta»", async () => {
    await page.getByRole("button", { name: "Nueva carpeta" }).click()
    const dialog = page.getByRole("dialog", { name: "Nueva carpeta" })
    await dialog.getByLabel("Nombre").fill(name)
    await dialog.getByRole("button", { name: "Crear" }).click()

    await expect(dialog).toBeHidden()
    await expect(toast(page, "Carpeta creada")).toBeVisible()
    await expect(itemRow(page, name)).toBeVisible()
  })

  await test.step("la renombra desde el menú de acciones", async () => {
    const menu = await openItemMenu(page, name)
    await menu.getByRole("menuitem", { name: "Renombrar" }).click()

    const dialog = page.getByRole("dialog", { name: "Renombrar carpeta" })
    const input = dialog.getByLabel("Nombre")
    await expect(input).toHaveValue(name)
    await input.fill(renamed)
    await dialog.getByRole("button", { name: "Guardar" }).click()

    await expect(dialog).toBeHidden()
    await expect(toast(page, "Nombre actualizado")).toBeVisible()
    await expect(itemRow(page, renamed)).toBeVisible()
    await expect(itemButton(page, name)).toHaveCount(0)
  })

  await test.step("el nuevo nombre persiste al recargar", async () => {
    await page.reload()
    await expect(itemRow(page, renamed)).toBeVisible()
  })

  await test.step("la elimina tras confirmar", async () => {
    const menu = await openItemMenu(page, renamed)
    await menu.getByRole("menuitem", { name: "Eliminar" }).click()

    const dialog = page.getByRole("alertdialog", {
      name: "¿Eliminar la carpeta?",
    })
    await expect(dialog).toContainText(`«${renamed}»`)
    await dialog.getByRole("button", { name: "Eliminar" }).click()

    await expect(dialog).toBeHidden()
    await expect(toast(page, "Eliminado")).toBeVisible()
    await expect(itemButton(page, renamed)).toHaveCount(0)
  })

  await test.step("sigue eliminada al recargar", async () => {
    await page.reload()
    await expect(
      page.getByRole("button", { name: "Nueva carpeta" }),
    ).toBeVisible()
    await expect(itemButton(page, renamed)).toHaveCount(0)
  })
})
