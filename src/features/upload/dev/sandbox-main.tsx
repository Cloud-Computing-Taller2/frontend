import React from "react"
import ReactDOM from "react-dom/client"

// Solo se leen los estilos globales de la app; no se modifican.
import "@/app/globals.css"

import { UploadSandboxPage } from "./upload-sandbox-page"

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <UploadSandboxPage />
  </React.StrictMode>,
)
