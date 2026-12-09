import { describe, expect, it } from "vite-plus/test"

import { panelTitle, STATUS_LABELS } from "./status-labels"

describe("status-labels", () => {
  it("tiene un texto para cada estado", () => {
    expect(Object.keys(STATUS_LABELS).sort()).toEqual([
      "cancelled",
      "error",
      "pending",
      "queued",
      "ready",
      "sending",
      "uploading",
    ])
  })

  it("el título cuenta las cargas activas o resume las terminadas", () => {
    expect(panelTitle(1, 3)).toBe("Subiendo 1 archivo")
    expect(panelTitle(2, 3)).toBe("Subiendo 2 archivos")
    expect(panelTitle(0, 1)).toBe("1 carga terminada")
    expect(panelTitle(0, 4)).toBe("4 cargas terminadas")
  })
})
