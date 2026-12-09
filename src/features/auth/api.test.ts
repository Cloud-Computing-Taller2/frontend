import { beforeEach, describe, expect, it, vi } from "vite-plus/test"

import { api } from "@/lib/api"

import { getMe, loginRequest, registerRequest } from "./api"

vi.mock("@/lib/api", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}))

const alice = { id: "1", username: "alice", email: "alice@example.com" }

beforeEach(() => vi.clearAllMocks())

describe("auth api", () => {
  it("loginRequest hace POST /auth/login con username y password", async () => {
    const body = {
      accessToken: "jwt",
      tokenType: "Bearer",
      expiresIn: 3600,
      user: alice,
    }
    vi.mocked(api.post).mockResolvedValue({ data: body })

    await expect(loginRequest("alice", "Password123!")).resolves.toEqual(body)
    expect(api.post).toHaveBeenCalledWith("/auth/login", {
      username: "alice",
      password: "Password123!",
    })
  })

  it("registerRequest hace POST /auth/register y no devuelve nada", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { id: "2" } })
    const input = {
      username: "nuevo",
      email: "nuevo@example.com",
      password: "clave1234",
    }

    await expect(registerRequest(input)).resolves.toBeUndefined()
    expect(api.post).toHaveBeenCalledWith("/auth/register", input)
  })

  it("getMe hace GET /auth/me", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: alice })

    await expect(getMe()).resolves.toEqual(alice)
    expect(api.get).toHaveBeenCalledWith("/auth/me")
  })
})
