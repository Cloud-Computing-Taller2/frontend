import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { ApiRequestError } from "@/lib/api"

import { getDownloadUrl } from "./api"
import { downloadFile, startDownload } from "./download"

vi.mock("./api", () => ({ getDownloadUrl: vi.fn() }))

/**
 * document falso: solo lo que usa startDownload. Registra el orden de
 * las llamadas y si el <a> está en el body al momento del click.
 */
function fakeDocument() {
  const calls: string[] = []
  const children = new Set<unknown>()
  const link = {
    href: "",
    connectedOnClick: false,
    click: vi.fn(() => {
      calls.push("click")
      link.connectedOnClick = children.has(link)
    }),
    remove: vi.fn(() => {
      calls.push("remove")
      children.delete(link)
    }),
  }
  const body = {
    append: vi.fn((node: unknown) => {
      calls.push("append")
      children.add(node)
    }),
  }
  const doc = { createElement: vi.fn(() => link), body }
  return { doc: doc as unknown as Document, link, body, calls, children }
}

const URL_FIRMADA = "https://storage.example/a.pdf?firma=abc"

beforeEach(() => vi.clearAllMocks())

describe("startDownload", () => {
  it("agrega un <a> con la URL al body, le hace clic y lo quita", () => {
    const { doc, link, calls, children } = fakeDocument()

    startDownload(URL_FIRMADA, doc)

    expect(doc.createElement).toHaveBeenCalledWith("a")
    expect(link.href).toBe(URL_FIRMADA)
    expect(calls).toEqual(["append", "click", "remove"])
    expect(link.connectedOnClick).toBe(true)
    expect(children.size).toBe(0)
  })

  it("quita el <a> aunque el click falle", () => {
    const { doc, link, children } = fakeDocument()
    const error = new Error("click falló")
    link.click.mockImplementation(() => {
      throw error
    })

    expect(() => startDownload(URL_FIRMADA, doc)).toThrow(error)
    expect(link.remove).toHaveBeenCalledOnce()
    expect(children.size).toBe(0)
  })
})

describe("downloadFile", () => {
  it("pide la URL del archivo y la abre", async () => {
    vi.mocked(getDownloadUrl).mockResolvedValue({
      url: URL_FIRMADA,
      expiresIn: 300,
      expiresAt: "2026-12-08T17:05:00.000Z",
    })
    const { doc, link, calls } = fakeDocument()

    await downloadFile("42", doc)

    expect(getDownloadUrl).toHaveBeenCalledWith("42")
    expect(link.href).toBe(URL_FIRMADA)
    expect(calls).toEqual(["append", "click", "remove"])
  })

  it("si falla la API, propaga el error y no toca el documento", async () => {
    const error = new ApiRequestError("No listo.", "FILE_NOT_READY", 409)
    vi.mocked(getDownloadUrl).mockRejectedValue(error)
    const { doc, body } = fakeDocument()

    await expect(downloadFile("42", doc)).rejects.toBe(error)
    expect(doc.createElement).not.toHaveBeenCalled()
    expect(body.append).not.toHaveBeenCalled()
  })
})
