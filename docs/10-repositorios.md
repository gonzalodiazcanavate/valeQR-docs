# 10 — Repositorios

## Estrategia

Varios repositorios pequeños (como propone la descripción), cada uno con su `AGENTS.md` y su `docs/index.md` (ver [plantillas](../templates/repo/)). El **repositorio de documentación** es la fuente de verdad de producto; cada repo de código documenta sus detalles técnicos en `docs/`.

Cuenta en GitHub: `gonzalodiazcanavate`. Todos los repos son **privados** y se acceden por SSH.

## Repositorios

| Repo | URL | Contenido | Tecnología |
|---|---|---|---|
| `valeQR-docs` | `git@github.com:gonzalodiazcanavate/valeQR-docs.git` | Esta documentación: producto, requisitos, arquitectura, plantillas de agentes/skills, marca, borradores legales | Markdown, Mermaid, SVG |
| `valeQR-contract` | `git@github.com:gonzalodiazcanavate/valeQR-contract.git` | Esquemas Zod, tipos, errores de dominio, constantes (roles, estados). Paquete `@autoqr/contract`, consumido por tag de git (ver nota) | TypeScript |
| `valeQR-api` | `git@github.com:gonzalodiazcanavate/valeQR-api.git` | Backend: API Fastify, worker pg-boss, migraciones, tests | Node.js, Fastify, Drizzle, PostgreSQL |
| `valeQR-app` | `git@github.com:gonzalodiazcanavate/valeQR-app.git` | Cliente único: SPA web + proyectos Capacitor Android/iOS | React, Vite, Tailwind, Capacitor |
| `valeQR-infra` | `git@github.com:gonzalodiazcanavate/valeQR-infra.git` | Docker Compose, Caddy, scripts de despliegue y backup, runbooks, monitorización | Docker, Bash, YAML, sops/age |

> Los nombres de repo conservan el prefijo `valeQR`; el producto se llama **AutoQR**.

> **Distribución del contrato**: `api` y `app` lo declaran como dependencia git fijada por tag (`git+ssh://git@github.com/gonzalodiazcanavate/valeQR-contract.git#vX.Y.Z`). `dist/` **va versionado** en el repo del contrato (pnpm no ejecuta scripts de build de dependencias git sin una lista de permitidos ligada al commit) y `zod` es *peerDependency* para compartir una sola copia. Evita operar un registro privado. La CI de `api` y `app` necesita la deploy key `CONTRACT_DEPLOY_KEY`. Si más adelante molesta, pasar a GitHub Packages (o a monorepo).

```mermaid
flowchart LR
    docs[valeQR-docs] -. contexto .-> api & app & infra & contracts
    contracts --> api
    contracts --> app
    api -- imagen Docker --> infra
    app -- build estático --> infra
```

> Alternativa considerada: monorepo (pnpm workspaces) con `api`, `app`, `contract`. Es más simple para cambios transversales (un único PR). **Decisión (responsable indiferente, criterio del agente)**: se mantiene multi-repo, ya creado, con el contrato por tag de git; **si la fricción de contratos resulta alta, migrar a monorepo es la primera optimización** (ver ADR-009).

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
compose/{prod,staging}/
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

- `‹ver›` es la versión en curso de la línea de releases (hoy `0.1.0`), común a los cinco repos; no sube por tarea.
- Con las comprobaciones en verde y el OK del responsable a la verificación manual, el **agente** fusiona la rama de tarea en `release` y en `snapshot` en local y hace `git push` ([procedimiento](../implementacion/README.md#21-merge-y-push-al-terminar-una-tarea-lo-hace-el-agente)). No toca `main`, no crea tags y nunca fuerza el push.
- Cada repo tiene `CHANGELOG.md` (Keep a Changelog); cada tarea añade su entrada en `[Unreleased]`.
- Commits convencionales (`feat:`, `fix:`, `docs:`, `refactor:`), versionado semántico por repo.
- `valeQR-contract` etiqueta versiones `vMAJOR.MINOR.PATCH` y los consumidores las fijan; cambios incompatibles requieren `MAJOR` y `API v2` o campo opcional.
- Entornos: PR y ramas de versión → CI; `v‹ver›/snapshot` → `staging` automático (cuando exista, T70); tag `vX.Y.Z` creado en `v‹ver›/release` → `prod` con aprobación manual.
- Apps móviles: versión de store independiente (`versionName`/`CFBundleShortVersionString`), con versión mínima soportada controlada desde `/v1/app-config`.

## Plantilla mínima de CI (por repo)

`lint` → `typecheck` → `test` (con PostgreSQL vía Testcontainers) → `build` → `audit` (deps + gitleaks + Trivy) → publicar imagen (API) / artefactos (app).
