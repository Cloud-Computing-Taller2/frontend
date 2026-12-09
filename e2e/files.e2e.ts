/**
 * Subir un archivo con el botón "Subir archivo" de "Mi unidad", esperar que
 * quede listo en la lista y descargarlo, como el dueño.
 *
 * La carga pasa por todo el stack: API, cola (SQS), worker y S3
 * (LocalStack). La descarga usa la URL firmada de S3.
 */
import { readFile } from "node:fs/promises"

import { expect, test } from "@playwright/test"

import { itemRow, openItemMenu } from "./support/explorer"

/** Tiempo máximo para que el worker deje el archivo listo. */
const READY_TIMEOUT_MS = 60_000

test("sube un archivo, lo muestra listo y lo descarga", async ({ page }) => {
  // La carga y el worker pueden tardar más que el límite por defecto (30 s).
  test.setTimeout(READY_TIMEOUT_MS + 30_000)
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
  const fileName = `archivo-e2e-${id}.txt`
  const content = `Contenido de prueba e2e ${id}\n`

  await page.goto("/drive")

  await test.step("elige el archivo con «Subir archivo»", async () => {
    // El <input type="file"> está oculto: se usa el selector de archivos que
    // abre el botón, como lo haría una persona.
    const fileChooserPromise = page.waitForEvent("filechooser")
    await page.getByRole("button", { name: "Subir archivo" }).click()
    const fileChooser = await fileChooserPromise
    await fileChooser.setFiles({
      name: fileName,
      mimeType: "text/plain",
      buffer: Buffer.from(content),
    })
  })

  const row = itemRow(page, fileName)
  // Si la carga falla, el panel de cargas (módulo de carga) la marca como
  // "Error · …" con el mensaje de la API: se usa para fallar enseguida y
  // con ese mensaje, en vez de esperar todo el plazo.
  const failedUpload = page
    .getByRole("region", { name: "Cargas de archivos" })
    .getByRole("listitem")
    .filter({ hasText: fileName })
    .filter({ has: page.getByRole("status").filter({ hasText: /^Error/ }) })

  await test.step("aparece listo en la lista", async () => {
    await expect(row.or(failedUpload)).toBeVisible({
      timeout: READY_TIMEOUT_MS,
    })
    if (await failedUpload.isVisible()) {
      throw new Error(
        `La carga falló en el backend: ${await failedUpload.innerText()}`,
      )
    }
    // Listo: sin indicador de carga ni de error, y se puede abrir.
    await expect(row).not.toHaveAttribute("aria-busy", "true")
    await expect(row.getByRole("status")).toHaveCount(0)
    await expect(
      row.getByRole("button", { name: fileName, exact: true }),
    ).toBeEnabled()
  })

  await test.step("lo descarga desde el menú de acciones", async () => {
    const menu = await openItemMenu(page, fileName)
    const downloadPromise = page.waitForEvent("download")
    await menu.getByRole("menuitem", { name: "Descargar" }).click()
    const download = await downloadPromise

    expect(download.suggestedFilename()).toBe(fileName)
    expect(await download.failure()).toBeNull()
    const downloaded = await readFile(await download.path())
    expect(downloaded.toString("utf8")).toBe(content)
  })
})
