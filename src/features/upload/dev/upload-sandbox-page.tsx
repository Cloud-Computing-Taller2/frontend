import { useState } from "react"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"

import { UploadButton, UploadDropzone } from "../components/upload-dropzone"
import { UploadPanel } from "../components/upload-panel"
import { UploadsProvider } from "../uploads-provider"
import { fakeUploadApi } from "./fake-api"

/**
 * Página para probar el módulo de carga mientras no está montado en el
 * explorador. Solo existe en desarrollo (pnpm dev).
 */
export function UploadSandboxPage() {
  const [simulated, setSimulated] = useState(true)
  const [folderId, setFolderId] = useState("1")

  if (!import.meta.env.DEV) {
    return (
      <p className="p-8">Esta página solo está disponible en desarrollo.</p>
    )
  }

  return (
    // key: al cambiar de modo se crea un provider nuevo con la otra API.
    <UploadsProvider
      key={simulated ? "fake" : "real"}
      api={simulated ? fakeUploadApi : undefined}
    >
      <div className="container space-y-6 py-12">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Pruebas de carga</h1>
          <p className="text-sm text-muted-foreground">
            Arrastra archivos al recuadro o usa el botón. En modo simulado no se
            necesita backend; un archivo con «error» en el nombre termina en
            error.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-6">
          <div className="flex items-center gap-2">
            <Switch
              id="simulated"
              checked={simulated}
              onCheckedChange={setSimulated}
            />
            <Label htmlFor="simulated">API simulada</Label>
          </div>
          {!simulated && (
            <div className="space-y-1">
              <Label htmlFor="folder">Id de la carpeta destino</Label>
              <Input
                id="folder"
                value={folderId}
                onChange={(event) => setFolderId(event.target.value)}
                className="w-40"
              />
            </div>
          )}
          <UploadButton folderId={folderId} />
        </div>

        <UploadDropzone folderId={folderId}>
          <div className="flex h-72 items-center justify-center rounded-lg border-2 border-dashed text-muted-foreground">
            Aquí iría la carpeta abierta del explorador
          </div>
        </UploadDropzone>
      </div>
      <UploadPanel />
    </UploadsProvider>
  )
}
