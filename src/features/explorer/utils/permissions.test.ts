import { describe, expect, it } from "vite-plus/test"

import { can } from "./permissions"

import type { Permission } from "../types"
import type { ExplorerAction } from "./permissions"

const cases: [ExplorerAction, Record<Permission, boolean>][] = [
  ["open", { owner: true, edit: true, read: true }],
  ["download", { owner: true, edit: true, read: true }],
  ["createFolder", { owner: true, edit: true, read: false }],
  ["rename", { owner: true, edit: true, read: false }],
  ["delete", { owner: true, edit: true, read: false }],
  ["share", { owner: true, edit: false, read: false }],
]

describe("can", () => {
  describe.each(cases)("%s", (action, expected) => {
    it.each(["owner", "edit", "read"] as const)("%s", (permission) => {
      expect(can(permission, action)).toBe(expected[permission])
    })
  })
})
