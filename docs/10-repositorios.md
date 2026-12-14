# 10 — Repositorios

## Estrategia

Varios repositorios pequeños (como propone la descripción), cada uno con su `AGENTS.md` y su `docs/index.md` (ver [plantillas](../templates/repo/)). El **repositorio de documentación** es la fuente de verdad de producto; cada repo de código documenta sus detalles técnicos en `docs/`.

Cuenta en GitHub: `gonzalodiazcanavate`. Todos los repos son **privados** y se acceden por SSH.

## Repositorios

| Repo | URL | Contenido | Tecnología |
|---|---|---|---|
| `valeQR-docs` | `git@github.com:gonzalodiazcanavate/valeQR-docs.git` | Esta documentación: producto, requisitos, arquitectura, plantillas de agentes/skills, marca, borradores legales | Markdown, Mermaid, SVG |
| `valeQR-api` | `git@github.com:gonzalodiazcanavate/valeQR-api.git` | Backend: API Fastify, worker pg-boss, migraciones, tests y esquemas Zod de la API (`src/contract/`) | Node.js, Fastify, Drizzle, PostgreSQL |
| `valeQR-app` | `git@github.com:gonzalodiazcanavate/valeQR-app.git` | Cliente único: SPA web + proyectos Capacitor Android/iOS; copia de los esquemas de la API (`src/contract/`) | React, Vite, Tailwind, Capacitor |
| `valeQR-infra` | `git@github.com:gonzalodiazcanavate/valeQR-infra.git` | Docker Compose, Caddy, scripts de despliegue y backup, runbooks, monitorización | Docker, Bash, YAML, sops/age |

> Los nombres de repo conservan el prefijo `valeQR`; el producto se llama **AutoQR**.

> **Esquemas de la API**: el repo `valeQR-contract` fue retirado ([ADR-017](16-decisiones-adr.md)). `api` y `app` llevan cada uno sus esquemas Zod en `src/contract/` (ficheros idénticos; el cambio se hace en `api` y se replica en `app`). No hay paquete, tags ni deploy key; la CI no necesita acceso a otro repo.

```mermaid
flowchart LR
    docs[valeQR-docs] -. contexto .-> api & app & infra
    api -- esquemas src/contract copiados --> app
    api -- imagen Docker --> infra
    app -- build estático --> infra
```

> Alternativa considerada: monorepo (pnpm workspaces) con `api` y `app`. Es más simple para cambios transversales (un único PR). **Decisión**: se mantiene multi-repo, ya creado, con los esquemas duplicados en `src/contract/` ([ADR-009](16-decisiones-adr.md), [ADR-017](16-decisiones-adr.md)); **si la deriva entre copias resulta costosa, migrar a monorepo es la primera optimización**.

## Estructura propuesta por repo

### `valeQR-api`
```
AGENTS.md
docs/
  index.md
  modules/            # un doc de contexto por funcionalidad/módulo
src/
  modules/<mod>/{routes,service,repository,policies}.ts
  db/{schema,migrations,rls}
  jobs/
  plugins/            # auth, csrf, rate-limit, request-context
  main.ts, worker.ts
test/{unit,integration,isolation,authz}
Dockerfile
```

### `valeQR-app`
```
AGENTS.md
docs/index.md, docs/features/
src/
  features/<feature>/{routes,components,api,hooks}
  platform/           # abstracción web/nativo: scanner, push, secure-storage
  ui/                 # componentes base (shadcn)
  i18n/
android/, ios/        # proyectos Capacitor
e2e/                  # Playwright
```

### `valeQR-infra`
```
AGENTS.md
docs/index.md, docs/runbooks/
compose/             # docker-compose.yml (prod), staging/, edge/ (Caddy), dev.yml
caddy/
scripts/{deploy,backup,restore-test}
secrets/              # cifrados con sops
```

## Flujo de ramas y versiones

Detalle operativo y ciclo por tarea en la [guía de implementación](../implementacion/README.md#2-ramas-y-versiones) (ADR-016).

| Rama | Uso |
|---|---|
| `v‹ver›/release` | Versión estable en curso; base de todas las ramas de tarea. Solo recibe merges de ramas de tarea |
| `v‹ver›/snapshot` | Integración y pruebas; desplegará a staging. Solo recibe merges de ramas de tarea |
| `v‹ver›/feat/‹titulo›` · `v‹ver›/fix/‹titulo›` · `v‹ver›/refactor/‹titulo›` | Una por tarea, creada desde `v‹ver›/release` por el agente |
| `main` | Histórico de versiones cerradas |

- `‹ver›` es la versión en curso de la línea de releases (hoy `0.1.0`), común a los cuatro repos; no sube por tarea.
- Con las comprobaciones en verde y el OK del responsable a la verificación manual, el **agente** fusiona la rama de tarea en `release` y en `snapshot` en local y hace `git push` ([procedimiento](../implementacion/README.md#21-merge-y-push-al-terminar-una-tarea-lo-hace-el-agente)). No toca `main`, no crea tags y nunca fuerza el push.
- Cada repo tiene `CHANGELOG.md` (Keep a Changelog); cada tarea añade su entrada en `[Unreleased]`.
- Commits convencionales (`feat:`, `fix:`, `docs:`, `refactor:`), versionado semántico por repo.
- Los esquemas de la API no se versionan aparte: los cambios incompatibles requieren campo opcional o `API v2`.
- Entornos: `v‹ver›/snapshot` → `staging` automático (cuando exista, T70); producción se despliega a mano desde el workflow `deploy.yml` de `valeQR-infra` con aprobación (imagen `sha-<commit>` o `vX.Y.Z` que decida el responsable al cerrar versión). La CI de validación de GitHub Actions está eliminada de los repos de código.
- Apps móviles: versión de store independiente (`versionName`/`CFBundleShortVersionString`), con versión mínima soportada controlada desde `/v1/app-config`.

## Plantilla mínima de CI (por repo; hoy sin CI activa)

La CI de GitHub Actions se eliminó de `api`, `app` e `infra` hasta que el proyecto esté más avanzado; estas comprobaciones se ejecutan en local (definición de hecho de la [guía](../implementacion/README.md#4-definición-de-hecho-todas-las-tareas)) y son la plantilla cuando se restablezca:

`lint` → `typecheck` → `test` (con PostgreSQL vía Testcontainers) → `build` → `audit` (deps + gitleaks + Trivy) → publicar imagen (API) / artefactos (app).
