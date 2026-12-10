import fs from "node:fs"
import { resolve } from "node:path"
import { TanStackRouterVite } from "@tanstack/router-vite-plugin"
import react from "@vitejs/plugin-react"
import unfonts from "unplugin-fonts/vite"
import { defineConfig, lazyPlugins, loadEnv } from "vite-plus"
import checker from "vite-plugin-checker"
import eslintPlugin from "vite-plugin-eslint"
import svgr from "vite-plugin-svgr"

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    semi: false,
    arrowParens: "always",
    trailingComma: "all",
    printWidth: 80,
    sortPackageJson: false,
    sortTailwindcss: {
      config: "./tailwind.config.ts",
    },
    ignorePatterns: [],
  },
  server: {
    https:
      mode === "development" &&
      fs.existsSync("ssl/key.pem") &&
      fs.existsSync("ssl/cert.pem")
        ? {
            key: fs.readFileSync("ssl/key.pem"),
            cert: fs.readFileSync("ssl/cert.pem"),
          }
        : undefined,
    proxy: {
      "/api": {
        target: `http://localhost:${loadEnv(mode, resolve("."), "").HTTP_PORT ?? 8080}`,
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": resolve("src"),
    },
  },
  plugins: lazyPlugins(() => [
    TanStackRouterVite({
      routesDirectory: "./src/app",
      generatedRouteTree: "./src/routes.gen.ts",
      quoteStyle: "double",
      semicolons: false,
    }),
    react(),
    svgr(),
    unfonts({
      custom: {
        families: [
          {
            name: "Geist",
            src: "./fonts/geist-sans/*.woff2",
          },
          {
            name: "Geist Mono",
            src: "./fonts/geist-mono/*.woff2",
          },
        ],
      },
    }),
    checker({
      typescript: true,
      overlay: false,
    }),
    eslintPlugin({ cache: false }),
  ]),
}))
