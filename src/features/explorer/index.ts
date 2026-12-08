// API pública del módulo explorador de archivos.
export { ExplorerPage } from "./explorer-page"
export type { ExplorerPageProps, ExplorerStatus } from "./explorer-page"
export { useBreadcrumbTrail } from "./hooks/use-breadcrumb-trail"
export {
  fromFolderContents,
  fromRootFolders,
  isApiError,
  ROOT_FOLDER,
} from "./adapters"
export type { ExplorerView } from "./components/explorer-toolbar"
export type { SortBy, SortDirection, SortState } from "./utils/sort-items"
export type * from "./types"
