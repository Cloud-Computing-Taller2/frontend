import { useRef, useState, type DragEvent, type ReactNode } from "react"
import { Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import { useUploads } from "../uploads-context"
import { ACCEPT_ATTRIBUTE } from "../utils/validation"

/** true si lo que se arrastra trae archivos (y no texto o un enlace). */
function hasFiles(event: DragEvent): boolean {
  return Array.from(event.dataTransfer.types).includes("Files")
}

interface UploadDropzoneProps {
  /** Carpeta donde quedan los archivos soltados. */
  folderId: string
  /** Si es false no acepta archivos (por ej. permiso solo lectura). */
  enabled?: boolean
  children: ReactNode
  className?: string
}

/**
 * Envuelve la carpeta abierta: al arrastrar archivos encima la resalta y al
 * soltarlos los manda a la cola de cargas.
 */
export function UploadDropzone({
  folderId,
  enabled = true,
  children,
  className,
}: UploadDropzoneProps) {
  const { addFiles } = useUploads()
  // Contador: dragenter/dragleave también se disparan al pasar por los hijos.
  const depth = useRef(0)
  const [over, setOver] = useState(false)

  const onDragEnter = (event: DragEvent) => {
    if (!enabled || !hasFiles(event)) return
    event.preventDefault()
    depth.current++
    setOver(true)
  }

  const onDragOver = (event: DragEvent) => {
    if (!enabled || !hasFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }

  const onDragLeave = (event: DragEvent) => {
    if (!enabled || !hasFiles(event)) return
    depth.current = Math.max(0, depth.current - 1)
    if (depth.current === 0) setOver(false)
  }

  const onDrop = (event: DragEvent) => {
    if (!enabled || !hasFiles(event)) return
    event.preventDefault()
    depth.current = 0
    setOver(false)
    addFiles(Array.from(event.dataTransfer.files), folderId)
  }

  return (
    <div
      className={cn("relative", className)}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {children}
      {over && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-40 flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-primary bg-primary/10 text-primary"
        >
          <Upload className="size-8" />
          <p className="text-sm font-medium">
            Suelta los archivos para subirlos
          </p>
        </div>
      )}
    </div>
  )
}

interface UploadButtonProps {
  folderId: string
  disabled?: boolean
  className?: string
}

/** Botón «Subir archivo»: alternativa al drag&drop. */
export function UploadButton({
  folderId,
  disabled,
  className,
}: UploadButtonProps) {
  const { addFiles } = useUploads()
  const input = useRef<HTMLInputElement>(null)

  return (
    <>
      <Button
        className={className}
        disabled={disabled}
        onClick={() => input.current?.click()}
      >
        <Upload className="mr-2 size-4" />
        Subir archivo
      </Button>
      <input
        ref={input}
        type="file"
        multiple
        accept={ACCEPT_ATTRIBUTE}
        className="hidden"
        onChange={(event) => {
          const files = Array.from(event.target.files ?? [])
          if (files.length > 0) addFiles(files, folderId)
          // Permite volver a elegir el mismo archivo.
          event.target.value = ""
        }}
      />
    </>
  )
}
