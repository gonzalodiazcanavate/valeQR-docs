# 07 — Stack tecnológico

Criterios: ligero, eficiente, sencillo, escalable, un único lenguaje (TypeScript) para facilitar el trabajo de los agentes y compartir esquemas, y operable por una sola persona.

## Resumen

| Capa | Elección | Alternativa descartada y motivo |
|---|---|---|
| Lenguaje | TypeScript (strict) en todo | Go/Kotlin/Swift: más rendimiento bruto o nativo, pero tres bases de código y sin tipos compartidos |
| Runtime backend | Node.js LTS | Bun/Deno: menos madurez en operación |
| Framework API | **Fastify** + `fastify-type-provider-zod` | Express (más lento, menos tipado); NestJS (más pesado, más ceremonia) |
| Validación/contratos | **Zod** → tipos + OpenAPI | — |
| ORM / SQL | **Drizzle ORM** + migraciones SQL | Prisma (más pesado, RLS y SQL fino más incómodos) |
| Base de datos | **PostgreSQL** (última LTS soportada) | MySQL/SQLite: sin RLS/WAL-archive equivalentes; Mongo: modelo muy relacional |
| Colas / jobs | **pg-boss** (sobre PostgreSQL) | Redis+BullMQ: servicio extra innecesario hoy |
| Auth | Sesiones opacas en BD + argon2id + TOTP (`otplib`) + WebAuthn (`@simplewebauthn`) en fase S | JWT: difícil de revocar; Auth0/Clerk: coste y dependencia |
| Frontend | **React + Vite + TypeScript** | Next.js: SSR innecesario para una app autenticada |
| Web pública (`valeqr.es`) | **Astro 7** (salida estática, sin JS por defecto) + **Tailwind CSS 4** + `@astrojs/sitemap` ([20](20-web-publica.md), [ADR-019](16-decisiones-adr.md)) | Next.js/SSR: servidor innecesario; añadir páginas a la SPA: HTML sin renderizar, mal SEO y tamaño de la app; WordPress: superficie de ataque y mantenimiento |
| Routing / datos | TanStack Router + TanStack Query | — |
| UI | **Tailwind CSS** + componentes **shadcn/ui** (Radix) | Material UI (pesado) |
| Gráficas | **Recharts** (o uPlot si hay series grandes) | — |
| Formularios | React Hook Form + Zod | — |
| i18n | `i18next` o Lingui (decidir en ADR al empezar) | — |
| Móvil | **Ninguna app nativa**: la misma SPA como **PWA** instalable (manifest + service worker de caché estática y push) y escáner con la cámara del navegador ([ADR-018](16-decisiones-adr.md)) | Capacitor, React Native/Expo y Flutter: cuentas de tienda, revisión, compilación iOS y una segunda cadena de despliegue para un caso que el navegador ya cubre |
| Email | SMTP/API de proveedor UE transaccional (p. ej. Brevo, Postmark UE, Scaleway TEM) vía abstracción `Mailer` | Servidor SMTP propio: mala entregabilidad |
| Push | **Web Push (VAPID)** con la librería `web-push` desde el worker, sin cuentas de terceros | FCM/APNs: cuenta de Firebase/Apple y credenciales fuera del VPS ([ADR-018](16-decisiones-adr.md)) |
| QR y PDF | `qrcode-generator` (matriz del QR, también en `app`) + `pdfkit` con DejaVu Sans (`dejavu-fonts-ttf`); PDF imprimible bajo demanda, sin almacenar (T55) | Servicios externos de PDF: envían datos a terceros |
| Lectura de QR en la web | `BarcodeDetector` y, donde no existe, `jsQR` (Apache-2.0, JavaScript puro, cumple la CSP; se descarga solo al hacer falta, unos 48 kB comprimido) (T62) | `zxing-wasm` (WebAssembly), `qr-scanner` (worker) |
| Reverse proxy | **Caddy** (TLS automático, HTTP/3) | Nginx+certbot: más configuración |
| Contenedores | Docker + Docker Compose | Kubernetes: sobredimensionado |
| Backups | `pg_dump` lógico diario cifrado con `age`, solo en el VPS (D124); pgBackRest y bucket S3 descartados | — |
| CI/CD | GitHub Actions: hoy solo el despliegue manual (`deploy.yml` en infra); la CI de validación se eliminó hasta que el proyecto avance | — |
| Registro de imágenes | GHCR | — |
| Errores | Sentry SaaS región UE (plan gratuito) | GlitchTip autoalojado: consume recursos que el presupuesto inicial no cubre |
| Uptime | Uptime Kuma (externo al VPS o VPS mínimo aparte) | — |
| Tests | Vitest, Testcontainers (PostgreSQL real), Playwright, Maestro (E2E móvil, opcional) | — |
| Calidad | ESLint, Prettier (o Biome), `tsc --noEmit`, Renovate, Trivy/`npm audit`, gitleaks | — |
| Gestor de paquetes | pnpm | — |

## Decisiones destacables

### Un cliente para todo
Una sola UI web (también en el móvil) como PWA ([ADR-018](16-decisiones-adr.md), que sustituye a Capacitor del ADR-003). Coste: sin funciones nativas (sin brillo/pantalla encendida forzados; Web Push en iOS solo con la PWA instalada). Ventaja: sin tiendas, sin revisión, un único despliegue en el VPS.

### Sesiones opacas en lugar de JWT
Revocación inmediata (baja de usuario, robo de dispositivo), sin gestión de rotación de claves JWT. Coste: una lectura de BD por petición, trivial a esta escala (índice por `token_hash`).

### PostgreSQL para todo
Datos, colas (pg-boss), idempotencia, rate limit ligero y RLS. Menos piezas operativas.

### Drizzle + SQL explícito
Control sobre transacciones y consultas de estadísticas; migraciones en SQL revisables por agentes.

## Versiones

Usar las últimas versiones LTS/estables en el momento de crear cada repo y **fijarlas** (`.nvmrc`/`engines`, lockfile, imágenes Docker con tag explícito). Renovate propone actualizaciones.

Notas de la primera implementación: Node 22 LTS; pnpm 12 (`allowBuilds` en `pnpm-workspace.yaml`); **TypeScript 5.9** (typescript-eslint aún no soporta TS 7); **Zod 4** en `src/contract/` de API y app; Fastify 5, React 19, Vite 8, Tailwind 4, Vitest 5. Drizzle ORM no se ha incorporado aún: el API usa SQL explícito con `pg` y se decidirá al escribir las consultas de estadísticas.

## Convenciones de código

- TypeScript `strict`, sin `any` implícito; ESM.
- Funciones pequeñas, dominio puro separado de IO.
- Errores de dominio tipados; mapeo único a `problem+json`.
- Sin lógica de permisos en el cliente más allá de ocultar UI.
- Cada migración es SQL versionado, reversible cuando sea posible, y se prueba contra una BD real (Testcontainers; en local mientras no haya CI).
