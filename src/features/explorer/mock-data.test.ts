import { describe, expect, it } from "vite-plus/test"

import { getMockContents } from "./mock-data"

import type { FolderId } from "./types"

const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

/** Recorre todas las carpetas de ejemplo alcanzables desde la raíz. */
function allMockFolders(): FolderId[] {
  const seen: FolderId[] = []
  const pending: FolderId[] = [null]

  while (pending.length > 0) {
    const id = pending.pop() as FolderId
    const contents = getMockContents(id)
    if (!contents || seen.includes(id)) continue
    seen.push(id)
    for (const item of contents.items) {
      if (item.type === "folder") pending.push(item.id)
    }
  }
  return seen
}

describe("mock-data", () => {
  it("recorre varias carpetas de ejemplo", () => {
    expect(allMockFolders().length).toBeGreaterThan(5)
  })

  it("ningún archivo supera el límite de subida de 50 MB", () => {
    for (const id of allMockFolders()) {
      for (const item of getMockContents(id)?.items ?? []) {
        if (item.type === "file") {
          expect(item.sizeBytes, item.name).toBeLessThanOrEqual(
            MAX_UPLOAD_BYTES,
          )
        }
      }
    }
  })
})
