import { useMutation, useQueryClient } from "@tanstack/react-query"

import { createFolder } from "../api"
import { deleteItem, refreshExplorer, renameItem } from "../queries"
import type { ExplorerItem } from "../types"

/**
 * Mutaciones del explorador. Al terminar bien, cada una refresca todas
 * las consultas del explorador, y mutateAsync no se resuelve hasta que
 * las que están en pantalla ya se volvieron a pedir. Así, cuando un
 * diálogo se cierra, la lista ya muestra el cambio.
 */
export function useExplorerMutations() {
  const queryClient = useQueryClient()
  const onSuccess = () => refreshExplorer(queryClient)

  const create = useMutation({
    mutationFn: ({ name, parentId }: { name: string; parentId: string }) =>
      createFolder(name, parentId),
    onSuccess,
  })

  const rename = useMutation({
    mutationFn: ({ item, name }: { item: ExplorerItem; name: string }) =>
      renameItem(item, name),
    onSuccess,
  })

  const remove = useMutation({
    mutationFn: (item: ExplorerItem) => deleteItem(item),
    onSuccess,
  })

  return { create, rename, remove }
}
