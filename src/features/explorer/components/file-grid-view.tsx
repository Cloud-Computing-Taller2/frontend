import { cn } from "@/lib/utils"

import { FileGridCard } from "./file-grid-card"

import type { ExplorerItem, FileItem, NavTarget } from "../types"

interface FileGridViewProps {
  /** Elementos ya filtrados y ordenados. */
  items: ExplorerItem[]
  onNavigate: (target: NavTarget) => void
  onOpenFile: (item: FileItem) => void
  className?: string
}

const gridClass = "grid grid-cols-[repeat(auto-fill,minmax(10rem,1fr))] gap-3"

/** Vista de cuadrícula: primero la sección de carpetas y luego la de archivos. */
export function FileGridView({
  items,
  onNavigate,
  onOpenFile,
  className,
}: FileGridViewProps) {
  const open = (item: ExplorerItem) =>
    item.type === "folder"
      ? onNavigate({ kind: "folder", id: item.id })
      : onOpenFile(item)

  const folders = items.filter((item) => item.type === "folder")
  const files = items.filter((item) => item.type === "file")

  const section = (title: string, sectionItems: ExplorerItem[]) =>
    sectionItems.length > 0 && (
      <section aria-label={title} className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
        <ul className={gridClass}>
          {sectionItems.map((item) => (
            <li key={`${item.type}-${item.id}`}>
              <FileGridCard item={item} onOpen={open} />
            </li>
          ))}
        </ul>
      </section>
    )

  return (
    <div className={cn("space-y-6", className)}>
      {section("Carpetas", folders)}
      {section("Archivos", files)}
    </div>
  )
}
