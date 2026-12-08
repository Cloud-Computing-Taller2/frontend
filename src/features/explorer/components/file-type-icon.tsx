import {
  File,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Folder,
} from "lucide-react"

import { cn } from "@/lib/utils"

import { FILE_KIND_LABELS } from "../utils/file-kind"

import type { LucideIcon } from "lucide-react"
import type { FileKind } from "../utils/file-kind"

const ICONS: Record<FileKind, { icon: LucideIcon; className: string }> = {
  folder: { icon: Folder, className: "fill-amber-400/30 text-amber-500" },
  image: { icon: FileImage, className: "text-fuchsia-500" },
  audio: { icon: FileAudio, className: "text-violet-500" },
  video: { icon: FileVideo, className: "text-orange-500" },
  pdf: { icon: FileText, className: "text-red-600" },
  document: { icon: FileText, className: "text-blue-600" },
  spreadsheet: { icon: FileSpreadsheet, className: "text-emerald-600" },
  other: { icon: File, className: "text-muted-foreground" },
}

interface FileTypeIconProps {
  kind: FileKind
  className?: string
}

/** Ícono de color según el tipo de archivo; anuncia el tipo a lectores de pantalla. */
export function FileTypeIcon({ kind, className }: FileTypeIconProps) {
  const { icon: Icon, className: colorClass } = ICONS[kind]

  return (
    <Icon
      role="img"
      aria-label={FILE_KIND_LABELS[kind]}
      className={cn("size-5 shrink-0", colorClass, className)}
    />
  )
}
