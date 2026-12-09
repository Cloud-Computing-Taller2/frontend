import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { api } from "@/lib/api"

import {
  createShare,
  deleteShare,
  getSharedWithMe,
  listShares,
  searchUsers,
} from "./api"

vi.mock("@/lib/api", () => ({
  api: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

const folder = { type: "folder", id: "7" } as const

const share = {
  id: "50",
  resourceType: "folder",
  resourceId: "7",
  permission: "read",
  grantee: { id: "2", username: "bob" },
  createdAt: "2026-12-09T12:00:00.000Z",
} as const

beforeEach(() => vi.clearAllMocks())

describe("share api", () => {
  it("searchUsers hace GET /users con q", async () => {
    const users = [{ id: "2", username: "bob" }]
    vi.mocked(api.get).mockResolvedValue({ data: users })
    const signal = new AbortController().signal

    await expect(searchUsers("bo", signal)).resolves.toEqual(users)
    expect(api.get).toHaveBeenCalledWith("/users", {
      params: { q: "bo" },
      signal,
    })
  })

  it("listShares hace GET /shares con resourceType y resourceId", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [share] })

    await expect(listShares(folder)).resolves.toEqual([share])
    expect(api.get).toHaveBeenCalledWith("/shares", {
      params: { resourceType: "folder", resourceId: "7" },
    })
  })

  it("createShare hace POST /shares con el usuario y el permiso", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: share })

    await expect(createShare(folder, "bob", "read")).resolves.toEqual(share)
    expect(api.post).toHaveBeenCalledWith("/shares", {
      resourceType: "folder",
      resourceId: "7",
      username: "bob",
      permission: "read",
    })
  })

  it("deleteShare hace DELETE /shares/:id con el id codificado", async () => {
    vi.mocked(api.delete).mockResolvedValue({ data: undefined })

    await deleteShare("a/b")
    expect(api.delete).toHaveBeenCalledWith("/shares/a%2Fb")
  })

  it("getSharedWithMe hace GET /shared-with-me", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: [] })

    await expect(getSharedWithMe()).resolves.toEqual([])
    expect(api.get).toHaveBeenCalledWith("/shared-with-me")
  })
})
