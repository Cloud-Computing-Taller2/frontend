# Pruebas de punta a punta (Playwright)

Prueban la app completa en Chromium: frontend, NGINX, API, worker, PostgreSQL
y LocalStack.

## Correrlas en local

1. Levanta el stack de DriveCloneProject (`docker compose up -d --wait`) con
   NGINX en `http://localhost`.
2. En este repo, la primera vez: `pnpm exec playwright install chromium`.
3. Levanta el frontend: `pnpm dev` (reenvía `/api` a NGINX).
4. Corre `pnpm test:e2e`.

Para probar el build que sirve NGINX en vez de `pnpm dev`:

```sh
E2E_BASE_URL=http://localhost pnpm test:e2e
```

## Cómo funcionan

- **Usuarios propios:** el proyecto `setup` (`auth.setup.e2e.ts`) registra dos
  usuarios nuevos por corrida (dueño y lector), así que las pruebas no
  dependen de los datos de ejemplo ni chocan entre corridas.
- **Un solo login por usuario:** NGINX limita el login a unos 5 por minuto. El
  dueño entra por la pantalla de login y el lector por la API, y cada sesión
  se guarda en `e2e/.auth/` con `storageState`. Las pruebas entran como el
  dueño por defecto; para el lector, usa
  `test.use({ storageState: storageStateFile("reader") })`.
- **Si el setup falla con «NGINX limitó el login (429)»**, espera un minuto y
  vuelve a correr.
- **Datos de prueba por la API:** para crear o compartir sin pasar por la
  interfaz, usa `E2EApi` de `support/api.ts`.
- **Nombres de archivo:** las pruebas se llaman `*.e2e.ts`, no `.test.ts` ni
  `.spec.ts`, para que `vp test` no las tome.
- **Typecheck:** `pnpm exec tsc -p e2e --noEmit` (el `tsconfig.json` de la
  raíz no incluye `e2e/`).
- **Archivos ignorados:** `e2e/.auth/`, `e2e/test-results/` y
  `e2e/playwright-report/` no se suben (`e2e/.gitignore`).
