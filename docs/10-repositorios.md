# 10 — Repositorios

## Estrategia

Varios repositorios pequeños (como propone la descripción), cada uno con su `AGENTS.md` y su `docs/index.md` (ver [plantillas](../templates/repo/)). El **repositorio de documentación** es la fuente de verdad de producto; cada repo de código documenta sus detalles técnicos en `docs/`.

Cuenta en GitHub: `gonzalodiazcanavate`. Todos los repos son **privados** y se acceden por SSH.

## Repositorios

| Repo | URL | Contenido | Tecnología |
|---|---|---|---|
| `valeQR-docs` | `git@github.com:gonzalodiazcanavate/valeQR-docs.git` | Esta documentación: producto, requisitos, arquitectura, plantillas de agentes/skills, marca, borradores legales | Markdown, Mermaid, SVG |
| `valeQR-api` | `git@github.com:gonzalodiazcanavate/valeQR-api.git` | Backend: API Fastify, worker pg-boss, migraciones, tests y esquemas Zod de la API (`src/contract/`) | Node.js, Fastify, Drizzle, PostgreSQL |
| `valeQR-app` | `git@github.com:gonzalodiazcanavate/valeQR-app.git` | Cliente único: SPA web (PWA, también en el móvil); copia de los esquemas de la API (`src/contract/`) | React, Vite, Tailwind |
| `valeQR-public` | `git@github.com:gonzalodiazcanavate/valeQR-public.git` | Web pública estática de `valeqr.es`: presentación del producto y SEO ([20](20-web-publica.md), [ADR-019](16-decisiones-adr.md)) | Astro 7, Tailwind CSS 4 |
| `valeQR-infra` | `git@github.com:gonzalodiazcanavate/valeQR-infra.git` | Docker Compose, Caddy, scripts de despliegue y backup, runbooks, monitorización | Docker, Bash, YAML, sops/age |

> Los nombres de repo conservan el prefijo `valeQR`; el producto se llama **valeQR** (antes «AutoQR»).

> **Esquemas de la API**: el repo `valeQR-contract` fue retirado ([ADR-017](16-decisiones-adr.md)). `api` y `app` llevan cada uno sus esquemas Zod en `src/contract/` (ficheros idénticos; el cambio se hace en `api` y se replica en `app`). No hay paquete, tags ni deploy key; la CI no necesita acceso a otro repo.

```mermaid
flowchart LR
    docs[valeQR-docs] -. contexto .-> api & app & infra
    api -- esquemas src/contract copiados --> app
    api -- imagen Docker --> infra
    app -- build estático --> infra
    public[valeQR-public] -- build estático --> infra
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
  platform/           # APIs del navegador: scanner, push, files
  ui/                 # componentes base (shadcn)
  i18n/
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

### `valeQR-public`
```
AGENTS.md
docs/index.md       # contexto: seo, contenido, despliegue
src/
  layouts/Base.astro
  components/       # Seo, Header, Footer, JsonLd, Faq, PlanTable, Shot
  pages/            # una por URL (ver docs/20-web-publica.md)
  content/          # textos largos y legales en Markdown
  data/             # site.ts (constantes), plans.ts, faq.ts
  styles/global.css # tokens de marca (@theme)
public/             # favicon, robots.txt, fuentes
scripts/check-dist.mjs
```
Versiona por separado desde `v0.1.0` (ramas `v0.1.0/release` y `snapshot` creadas desde `main`). Se despliega solo desde tag.

## Flujo de ramas y versiones

**Cada repositorio tiene su propio versionado. No existe una versión común del producto.** La API puede avanzar sin que el frontend se actualice, y al revés: ramas `v‹ver›/*`, tags y `CHANGELOG.md` son de cada repo, solo se crean donde hay cambios y los números no se alinean. La versión en curso de un repo es la de su `origin/v*/release` más alta; no se apunta a mano en los docs (se queda vieja) ni se deduce de otro repo. Los cambios que cruzan repos mantienen la compatibilidad (API primero y compatible hacia atrás), no el número.

Detalle operativo y ciclo por tarea en la [guía de implementación](../implementacion/README.md#2-ramas-y-versiones) (ADR-016).

| Rama | Uso |
|---|---|
| `v‹ver›/release` | Versión estable en curso; base de todas las ramas de tarea. Solo recibe merges de ramas de tarea |
| `v‹ver›/snapshot` | Integración y pruebas; desplegará a staging. Solo recibe merges de ramas de tarea |
| `v‹ver›/feat/‹titulo›` · `v‹ver›/fix/‹titulo›` · `v‹ver›/refactor/‹titulo›` | Una por tarea, creada desde `v‹ver›/release` por el agente |
| `main` | Histórico de versiones cerradas |

- `‹ver›` es la versión en curso de la línea de releases (cada repo versiona por separado y solo crea rama de versión si cambia en ella; `valeQR-public` empieza en `0.1.0`); no sube por tarea.
- Con las comprobaciones en verde y el OK del responsable a la verificación manual, el **agente** fusiona la rama de tarea en `release` y en `snapshot` en local y hace `git push` ([procedimiento](../implementacion/README.md#21-merge-y-push-al-terminar-una-tarea-lo-hace-el-agente)). No toca `main`, no crea tags y nunca fuerza el push.
- Cada repo tiene `CHANGELOG.md` (Keep a Changelog); cada tarea añade su entrada en `[Unreleased]`.
- Commits convencionales (`feat:`, `fix:`, `docs:`, `refactor:`), versionado semántico por repo.
- Los esquemas de la API no se versionan aparte: los cambios incompatibles requieren campo opcional o `API v2`.
- Entornos: `v‹ver›/snapshot` → `staging` automático (cuando exista, T70); producción se despliega a mano desde el workflow `deploy.yml` de `valeQR-infra` con aprobación (imagen `sha-<commit>` o `vX.Y.Z` que decida el responsable al cerrar versión). La CI de validación de GitHub Actions está eliminada de los repos de código.
- Apps móviles: versión de store independiente (`versionName`/`CFBundleShortVersionString`), con versión mínima soportada controlada desde `/v1/app-config`.

## Plantilla mínima de CI (por repo; hoy sin CI activa)

La CI de GitHub Actions se eliminó de `api`, `app` e `infra` hasta que el proyecto esté más avanzado; estas comprobaciones se ejecutan en local (definición de hecho de la [guía](../implementacion/README.md#4-definición-de-hecho-todas-las-tareas)) y son la plantilla cuando se restablezca:

`lint` → `typecheck` → `test` (con PostgreSQL vía Testcontainers) → `build` → `audit` (deps + gitleaks + Trivy) → publicar imagen (API) / artefactos (app).
