import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { UserMinus } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "@/components/ui/use-toast"
import { getErrorMessage, refreshExplorer } from "@/features/explorer"

import { createShare, deleteShare, listShares, searchUsers } from "./api"
import { useDebouncedValue } from "./use-debounced-value"

import type { FormEvent } from "react"
import type { Share, SharePermission, ShareResource, UserSummary } from "./api"

/** Lo que se va a compartir. */
export interface ShareTarget extends ShareResource {
  name: string
}

interface ShareDialogProps {
  /** Se guarda aparte de `open` para que el texto no desaparezca al cerrar. */
  target: ShareTarget | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShareDialog({ target, open, onOpenChange }: ShareDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid-cols-[minmax(0,1fr)] sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="pr-6 [overflow-wrap:anywhere]">
            Compartir «{target?.name}»
          </DialogTitle>
          <DialogDescription>
            Lectura: puede ver y descargar. Edición: además puede crear,
            renombrar y eliminar.
          </DialogDescription>
        </DialogHeader>
        {/* key: al abrir otro elemento, el formulario parte de cero. */}
        {target && (
          <ShareDialogBody
            key={`${target.type}-${target.id}`}
            target={target}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function ShareDialogBody({ target }: { target: ShareTarget }) {
  const queryClient = useQueryClient()
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<UserSummary | null>(null)
  const [permission, setPermission] = useState<SharePermission>("read")
  const search = useDebouncedValue(query.trim().toLowerCase(), 300)

  const resource: ShareResource = { type: target.type, id: target.id }
  const sharesKey = ["shares", target.type, target.id]

  const sharesQuery = useQuery({
    queryKey: ["shares", target.type, target.id],
    queryFn: () => listShares({ type: target.type, id: target.id }),
  })

  const usersQuery = useQuery({
    queryKey: ["users", search],
    queryFn: ({ signal }) => searchUsers(search, signal),
    enabled: search.length >= 2 && selected === null,
  })

  // Tras un cambio se recarga la lista y el explorador (ícono de compartido).
  const handleChanged = () => {
    void queryClient.invalidateQueries({ queryKey: sharesKey })
    void refreshExplorer(queryClient)
  }

  const shareMutation = useMutation({
    mutationFn: (input: { username: string; permission: SharePermission }) =>
      createShare(resource, input.username, input.permission),
    onSuccess: handleChanged,
    onError: (error) =>
      toast({
        variant: "destructive",
        title: "No se pudo compartir",
        description: getErrorMessage(error),
      }),
  })

  const removeMutation = useMutation({
    mutationFn: (share: Share) => deleteShare(share.id),
    onSuccess: handleChanged,
    onError: (error) =>
      toast({
        variant: "destructive",
        title: "No se pudo quitar el acceso",
        description: getErrorMessage(error),
      }),
  })

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!selected) return
    shareMutation.mutate(
      { username: selected.username, permission },
      {
        onSuccess: () => {
          setSelected(null)
          setQuery("")
        },
      },
    )
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Label htmlFor="share-user">Agregar persona</Label>

        {selected ? (
          <div className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
            <span className="truncate">{selected.username}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSelected(null)}
            >
              Cambiar
            </Button>
          </div>
        ) : (
          <>
            <Input
              id="share-user"
              placeholder="Busca por nombre de usuario"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {search.length >= 2 && (
              <ul className="max-h-40 overflow-y-auto rounded-md border">
                {usersQuery.isPending ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">
                    Buscando...
                  </li>
                ) : usersQuery.isError ? (
                  <li className="px-3 py-2 text-sm text-destructive">
                    {getErrorMessage(usersQuery.error)}
                  </li>
                ) : usersQuery.data.length === 0 ? (
                  <li className="px-3 py-2 text-sm text-muted-foreground">
                    No hay usuarios con ese nombre
                  </li>
                ) : (
                  usersQuery.data.map((user) => (
                    <li key={user.id}>
                      <button
                        type="button"
                        className="w-full px-3 py-2 text-left text-sm hover:bg-accent"
                        onClick={() => setSelected(user)}
                      >
                        {user.username}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </>
        )}

        <div className="flex gap-2">
          <PermissionSelect
            value={permission}
            onChange={setPermission}
            label="Permiso"
          />
          <Button
            type="submit"
            className="flex-1"
            disabled={!selected || shareMutation.isPending}
          >
            {shareMutation.isPending ? "Compartiendo..." : "Compartir"}
          </Button>
        </div>
      </form>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">Personas con acceso</h3>
        {sharesQuery.isPending ? (
          <p className="text-sm text-muted-foreground">Cargando...</p>
        ) : sharesQuery.isError ? (
          <p className="text-sm text-destructive">
            {getErrorMessage(sharesQuery.error)}
          </p>
        ) : sharesQuery.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no lo compartiste con nadie.
          </p>
        ) : (
          <ul className="space-y-2">
            {sharesQuery.data.map((share) => (
              <li key={share.id} className="flex items-center gap-2">
                <span className="min-w-0 flex-1 truncate text-sm">
                  {share.grantee.username}
                </span>
                <PermissionSelect
                  value={share.permission}
                  label={`Permiso de ${share.grantee.username}`}
                  disabled={shareMutation.isPending}
                  onChange={(next) =>
                    shareMutation.mutate({
                      username: share.grantee.username,
                      permission: next,
                    })
                  }
                />
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Quitar acceso a ${share.grantee.username}`}
                  disabled={removeMutation.isPending}
                  onClick={() => removeMutation.mutate(share)}
                >
                  <UserMinus aria-hidden className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

interface PermissionSelectProps {
  value: SharePermission
  onChange: (permission: SharePermission) => void
  label: string
  disabled?: boolean
}

function PermissionSelect({
  value,
  onChange,
  label,
  disabled,
}: PermissionSelectProps) {
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next === "read" || next === "edit") onChange(next)
      }}
    >
      <SelectTrigger className="w-32" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="read">Lectura</SelectItem>
        <SelectItem value="edit">Edición</SelectItem>
      </SelectContent>
    </Select>
  )
}
