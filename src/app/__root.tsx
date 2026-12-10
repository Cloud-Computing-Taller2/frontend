import { createRootRoute, Link, Outlet } from "@tanstack/react-router"

import { Toaster } from "@/components/ui/toaster"
import { TooltipProvider } from "@/components/ui/tooltip"
import { AuthProvider } from "@/features/auth"

import "unfonts.css"
import "./globals.css"

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: () => (
    <div className="flex h-dvh w-full flex-col items-center justify-center gap-4 bg-background text-foreground">
      <div className="flex items-center space-x-3">
        <h1 className="text-2xl">404</h1>
        <span className="h-10 w-px bg-accent" />
        <span className="text-sm">Esta página no existe</span>
      </div>
      <Link to="/drive" className="text-sm underline">
        Volver a Mi unidad
      </Link>
    </div>
  ),
})

export default function RootLayout() {
  return (
    <TooltipProvider>
      <AuthProvider>
        <div className="min-h-dvh w-full">
          <Outlet />
        </div>
      </AuthProvider>
      <Toaster />
    </TooltipProvider>
  )
}
