# Guía de implementación paso a paso

Plan de ejecución de AutoQR en **tareas pequeñas**, cada una pensada para que la haga **un agente con contexto nuevo** en **un solo repositorio**, la pruebes en local y, con tu OK, **el propio agente la fusione en local** en `release` y `snapshot` y haga `git push`. Las fichas de cada tarea están en:

| Fase | Fichero | Tareas |
|---|---|---|
| 1 — Cierre de cimientos (flujo, worker, email, auth completa) — **✅ completa — 2026-12-12** | [fase-1-cimientos.md](fase-1-cimientos.md) | T00–T23 (incluye T17b) |
| 2 — Núcleo del producto (organizaciones, tickets, QR, canje, estadísticas, staging) | [fase-2-nucleo.md](fase-2-nucleo.md) | T24–T74 y T96–T122 |
| 3 — Comunicación y web móvil (notificaciones, SSE, Web Push, mensajería, perfil, PWA; sin app nativa, [ADR-018](../docs/16-decisiones-adr.md)) | [fase-3-movil-y-comunicacion.md](fase-3-movil-y-comunicacion.md) | T75–T95, T123, T124, T127, T128 |
| Web pública `valeqr.es` (sitio estático Astro, SEO; [ADR-019](../docs/16-decisiones-adr.md), [20](../docs/20-web-publica.md)) | [fase-web-publica.md](fase-web-publica.md) | T129–T137 |

El roadmap de producto está en [docs/15-roadmap.md](../docs/15-roadmap.md) y el flujo de ramas en [docs/10-repositorios.md](../docs/10-repositorios.md#flujo-de-ramas-y-versiones).

---

## 1. Ciclo de una tarea

```mermaid
flowchart LR
    A[Elegir la siguiente tarea<br/>con dependencias hechas] --> B[Lanzar agente<br/>con el prompt de §3]
    B --> C[Agente: rama v‹ver›/‹tipo›/‹titulo›<br/>desde v‹ver›/release]
    C --> D[Implementa + tests + docs<br/>+ CHANGELOG]
    D --> E[Comprobaciones automáticas<br/>en verde]
    E --> F[Tú: verificación manual<br/>de la ficha]
    F -->|Falla| D
    F -->|OK| G[Agente: commit de la rama]
    G --> H[Agente: merge local en v‹ver›/release<br/>y v‹ver›/snapshot + git push §2.1]
    H --> J[Agente: marca ✅ en el tablero §7]
    J --> I[Tú: pasos manuales de la ficha<br/>p. ej. crear un secreto]
    I --> A
```

Reglas del ciclo:

1. **Una tarea = un repo = una rama = una sesión de agente.** Cuando acaba, se cierra la sesión; la siguiente tarea empieza con contexto limpio.
2. Cuando todo funciona (comprobaciones automáticas en verde **y** tu OK a la verificación manual), el agente fusiona la rama de la tarea en `release` y en `snapshot` **en local** y hace `git push` (§2.1). Nunca toca `main`, nunca crea tags y nunca hace push forzado.
3. Las tareas que tocan varios repos se encadenan: **api → app**. Los esquemas de la API (Zod) viven en `src/contract/` de `api` y de `app` (ver «Esquemas de la API» más abajo): un cambio de API se implementa en `api` y se replica en `app` dentro de la tarea de app que lo consume.
4. Si una tarea resulta más grande de lo previsto, el agente se detiene, propone cómo partirla y espera.
5. Si falta contexto o hay una decisión de producto, el agente la registra en [docs/17](../docs/17-riesgos-y-preguntas-abiertas.md) (en un PR de `valeQR-docs`) o pregunta; no inventa requisitos.

## 2. Ramas y versiones

| Rama | Para qué | Quién escribe |
|---|---|---|
| `v‹ver›/release` | Versión estable en curso. **Base de todas las ramas de tarea** | Solo merges: el agente al terminar la tarea (§2.1) |
| `v‹ver›/snapshot` | Integración / pruebas (futuro despliegue automático a staging) | Solo merges: el agente al terminar la tarea (§2.1) |
| `v‹ver›/feat/‹titulo›` | Funcionalidad nueva | Agente |
| `v‹ver›/fix/‹titulo›` | Corrección | Agente |
| `v‹ver›/refactor/‹titulo›` | Cambio sin funcionalidad nueva (también tareas de mantenimiento: changelog, dependencias, tests) | Agente |
| `main` | Histórico de versiones cerradas | Solo tú |

- `‹ver›` es la **versión en curso**: la de la rama `v*/release` más alta que exista (hoy `v1.1.1` en app y docs y `v0.1.0` en `valeQR-public`; `v0.1.0`, `v1.0.0` y `v1.0.1` quedaron cerradas y etiquetadas el 2026-12-19, `v1.0.2` y `v1.1.0` el 2026-12-21). Cada repo versiona por separado: solo tienen rama de la versión los que cambian en ella (`v1.1.0` solo tocó app y docs; api e infra siguen en `v1.0.2`/`v1.1.0/release`). No se sube por tarea.
- `‹titulo›` en kebab-case, en español, corto (`recuperar-password`, `sedes-ui`). La ficha propone uno.
- Para **cerrar una versión** (decisión tuya): fusionar `v‹ver›/release` en `main`, etiquetar `v‹ver›` en los repos de código, mover `[Unreleased]` del CHANGELOG a `[‹ver›]` y crear `v‹ver+1›/release` y `v‹ver+1›/snapshot` desde `main`.

### 2.1 Merge y push al terminar una tarea (lo hace el agente)

Solo con las comprobaciones automáticas en verde y tu OK a la verificación manual:

```bash
cd valeQR-‹repo›
RAMA=v‹ver›/‹tipo›/‹titulo›
git fetch origin
git checkout v‹ver›/release  && git pull --ff-only && git merge --no-ff "$RAMA" -m "Merge $RAMA (T‹NN›)"
git checkout v‹ver›/snapshot && git pull --ff-only && git merge --no-ff "$RAMA" -m "Merge $RAMA (T‹NN›)"
git checkout v‹ver›/release  # repetir las comprobaciones automáticas de §4 sobre el resultado
git push origin "$RAMA" v‹ver›/release v‹ver›/snapshot
```

- **Conflicto** en cualquiera de los dos merges → `git merge --abort`, no se sube nada y el agente te explica el conflicto y espera.
- Si las comprobaciones fallan en `release` tras el merge → no se hace push; se corrige en la rama de la tarea y se repite.
- **Push rechazado** (protección de rama, no fast-forward) → el agente para y te lo cuenta; nunca `--force`.
- La rama de la tarea se conserva (no se borra).
- Después, el agente marca la tarea como ✅ en el tablero §7 de `valeQR-docs` (commit directo en `v‹ver›/release` y `v‹ver›/snapshot` de docs, con push).
- Si tienes ramas protegidas en GitHub que exigen PR, permite el push a tu usuario o quita esa regla en `release`/`snapshot`; si no, el push fallará.

### Esquemas de la API (`src/contract/`)

El repo `valeQR-contract` está **retirado** ([ADR-017](../docs/16-decisiones-adr.md)). Los esquemas Zod de la API (copia del contrato 0.4.0 como punto de partida) viven en `src/contract/` de **`valeQR-api`** y de **`valeQR-app`**, sin dependencia de paquete, tags ni versión propia.

- Un cambio de API (esquema, código de error, enum) se implementa primero en `api` (`src/contract/`), con su test, y se **replica en `app`** copiando los mismos ficheros: en la propia tarea si toca ambos repos, o en la tarea de `app` que consume el cambio (la ficha lo indica: «esquemas copiados de `api`»).
- La tarea de `api` que necesita un esquema nuevo lo añade en `src/contract/` (las fichas dicen «Sí: esquemas X en `src/contract/`»). Nunca se define un esquema de la API fuera de `src/contract/`.
- Mitigación de deriva: ficheros idénticos en ambos repos y test de contrato en `api` (respuestas reales vs esquemas); ver [docs/08-api.md](../docs/08-api.md#esquemas-de-la-api).

## 3. Prompt para lanzar una tarea

Antes de cada sesión, pon la guía al día (el agente la lee del checkout local):

```bash
git -C valeQR-docs checkout v‹ver›/release && git -C valeQR-docs pull
```

Abre el agente **en la carpeta raíz `autoQR/`** (para que vea todos los repos) y pega, cambiando el ID:

```text
Implementa la tarea T07 de valeQR-docs/implementacion/ (búscala en el fichero de su fase).

Procedimiento obligatorio:
1. Lee valeQR-docs/implementacion/README.md (§2 ramas, §4 definición de hecho, §5 changelog) y la ficha de la tarea.
2. Comprueba que las tareas de las que depende están hechas (tablero §7 y que el código existe). Si no, detente y avísame.
3. En el repo de la tarea: git fetch, crea la rama indicada en la ficha desde origin/v‹ver›/release actualizada.
   Los esquemas de la API van en `src/contract/` (en `api`; en `app` se copian los de `api`). Nunca definas esquemas de la API fuera de esa carpeta.
4. Sigue el AGENTS.md del repo (protocolo de contexto: docs/index.md → documento de contexto) y lee los documentos que cita la ficha.
5. Implementa SOLO el alcance de la ficha. Si es más grande de lo previsto, para y propón cómo dividirla.
6. Ejecuta las comprobaciones automáticas y deja todo en verde.
7. Actualiza documento de contexto, docs/index.md y CHANGELOG.md ([Unreleased]).
8. Dime exactamente cómo hacer la verificación manual de la ficha y espera mi OK.
9. Con mi OK: commit (commits convencionales), merge local en v‹ver›/release y v‹ver›/snapshot y git push según §2.1 (si hay conflicto o el push se rechaza, para y avísame; nunca --force, nunca main, no crees tags).
10. Marca la tarea como ✅ en el tablero §7 de valeQR-docs (commit directo en release y snapshot de docs, con push).
11. Termina con: rama, commits de merge, resumen, entrada de changelog, pasos manuales que me tocan y documentos de valeQR-docs que convendría actualizar.
```

## 4. Definición de hecho (todas las tareas)

- [ ] Rama con el nombre correcto, creada desde `v‹ver›/release` actualizada.
- [ ] Solo el alcance de la ficha; sin refactors ajenos ni dependencias sin justificar.
- [ ] En `api`/`app`: los esquemas de la API están en `src/contract/` (en `app`, idénticos a los de `api`); ninguno se define fuera de esa carpeta.
- [ ] Comprobaciones automáticas en verde:

| Repo | Comandos |
|---|---|
| `valeQR-api` | `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm docs-check` (Docker en marcha) |
| `valeQR-app` | `pnpm lint && pnpm typecheck && pnpm test && pnpm build && pnpm docs-check` |
| `valeQR-infra` | `docker compose -f … config`, `caddy validate` y `shellcheck` sobre lo tocado; `node scripts/docs-check.mjs` |
| `valeQR-docs` | Enlaces relativos válidos; `index.md` al día |

- [ ] Tests nuevos para lo nuevo; los de aislamiento, autorización y canje no se debilitan.
- [ ] Documento de contexto e `docs/index.md` del repo actualizados (o creados desde `_template.md`).
- [ ] `CHANGELOG.md` con la entrada en `[Unreleased]`.
- [ ] Verificación manual de la ficha superada **por ti**.
- [ ] Rama fusionada en `v‹ver›/release` y `v‹ver›/snapshot` y subida (§2.1); tablero actualizado.
- [ ] Si cambia comportamiento de producto, API o modelo: aviso de qué documento de `valeQR-docs` actualizar (`08-api`, `05-modelo`, `19-estado`...).

## 5. Formato del CHANGELOG

Cada repo tiene `CHANGELOG.md` en la raíz con formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/). Las tareas solo escriben en `[Unreleased]`, en la subsección que corresponda (`Añadido`, `Cambiado`, `Corregido`, `Eliminado`, `Seguridad`), con una línea por cambio que termina con el ID de la tarea y los requisitos:

```markdown
# Changelog

Todos los cambios relevantes de este repositorio. Formato: Keep a Changelog; versionado semántico.

## [Unreleased]

### Añadido
- Recuperación de contraseña: `POST /v1/auth/password/forgot` y `/reset` con token de un solo uso (T15, RF-AUTH-04).

### Corregido
- `.env.example` con las contraseñas de `compose/dev.yml` (T02).

```

En `api`, `app`, `infra` y `docs` **no** existe todavía ninguna sección de versión: todo, incluido el trabajo previo, va en `[Unreleased]` hasta que cierres `0.1.0` (§2), y entonces se renombra a `## [0.1.0] - ‹fecha›`.

## 6. Verificación manual: recetas comunes

**Levantar el entorno local** (una terminal por proceso):

```bash
docker compose -f valeQR-infra/compose/dev.yml up -d          # PostgreSQL (+ Mailpit desde T12)
cd valeQR-api && cp -n .env.example .env && pnpm migrate:dev && pnpm dev   # API en :3000
cd valeQR-app && pnpm dev                                       # Web en :5173 (proxy /v1 → :3000)
cd valeQR-api && pnpm worker:dev                                 # Worker (desde T11)
```

En `valeQR-api/.env`, las contraseñas de `DATABASE_URL` y `MIGRATION_DATABASE_URL` deben coincidir con `compose/dev.yml` (`dev-app` y `dev-owner`; `.env.example` ya está alineado desde T02).

**Crear el administrador de plataforma**: rellenar `ADMIN_EMAIL`, `ADMIN_PASSWORD` y `ADMIN_NAME` en `.env` antes de `pnpm migrate:dev`, o bien `BOOTSTRAP_EMAIL=… BOOTSTRAP_NAME=… BOOTSTRAP_PASSWORD=… pnpm admin:create`.

**Llamar a la API sin CSRF** (modo móvil, token Bearer):

```bash
TOKEN=$(curl -s localhost:3000/v1/auth/login -H 'content-type: application/json' -H 'X-Client: mobile' \
  -d '{"email":"admin@example.test","password":"‹tu-password›"}' | jq -r .token)
curl -s localhost:3000/v1/me -H "Authorization: Bearer $TOKEN" | jq
```

**Ver la BD**: `docker compose -f valeQR-infra/compose/dev.yml exec postgres psql -U postgres -d autoqr`.

**Emails** (desde T12): bandeja de Mailpit en `http://localhost:8025`.

## 7. Tablero de estado

El agente marca la columna **Estado** al fusionar en `release` (⬜ pendiente · 🔄 en curso · ✅ hecha · ⏸️ aplazada). ⏸️ «solo web, ver ADR-018»: tarea de app nativa aplazada por la decisión de ser solo web ([ADR-018](../docs/16-decisiones-adr.md)); la ficha se conserva. Orden recomendado del móvil web: T95 → T123 → T124. Las dependencias señalan qué tareas deben estar fusionadas antes. ⏸️ «absorbida en Txx»: tarea del antiguo repo `valeQR-contract` (retirado, ADR-017) cuyo alcance se movió a esa tarea de api.

**Excepción al flujo**: actualizar este tablero (solo la columna Estado) se hace con un commit directo en `valeQR-docs` sobre `v‹ver›/release` y `v‹ver›/snapshot`; no necesita rama de tarea.

### Fase 1 — Cierre de cimientos (✅ completa — 2026-12-12)

| ID | Repo | Tarea | Depende de | Estado |
|---|---|---|---|---|
| T00 | todos (manual) | Fusionar `v0.1.0/feat/implementation` en snapshot y release | — | ✅ |
| T01 | contract | CHANGELOG, flujo de ramas en CI y AGENTS, publicar `v0.2.0` | T00 | ✅ (histórico; contrato retirado después) |
| T02 | api | Fijar contrato `v0.2.0`, CHANGELOG, CI y AGENTS | T01 | ✅ (histórico; contrato retirado después) |
| T03 | app | Fijar contrato `v0.2.0`, CHANGELOG, CI y AGENTS | T01 | ✅ (histórico; contrato retirado después) |
| T04 | infra | CHANGELOG, CI por ramas de versión, AGENTS | T00 | ✅ |
| T05 | docs | Plantillas (`AGENTS.md`, PR) con el nuevo flujo | T00 | ✅ |
| T06 | api | CORS restringido por configuración | T02 | ✅ |
| T07 | app | TanStack Router con rutas protegidas | T03 | ✅ |
| T08 | contract | Esquemas de organización (recurso, listados) → `v0.3.0` | T01 | ✅ (histórico; contrato retirado después) |
| T09 | app | Usar los esquemas de organización del contrato | T07, T08 | ✅ (histórico; contrato retirado después) |
| T10 | api | Respuestas de plataforma validadas con el contrato + paginación por cursor | T08 | ✅ (histórico; contrato retirado después) |
| T11 | api | Worker pg-boss (proceso, cola, job de ejemplo) | T02 | ✅ |
| T12 | infra | Servicio worker en Compose y Mailpit en dev | T04, T11 | ✅ |
| T13 | api | Módulo de email (SMTP, plantillas, job `email.send`) | T11, T12 | ✅ |
| T14 | contract | Esquemas de auth II (recuperación, verificación, MFA, sesiones, términos, invitación) → `v0.4.0` | T08 | ✅ (histórico; ya copiados a `src/contract/` de api y app) |
| T15 | api | Recuperación de contraseña | T13, T14 | ✅ |
| T16 | api | Verificación de email | T15 | ✅ |
| T17 | api | MFA TOTP: algoritmo, cifrado del secreto, alta y confirmación | T14 | ✅ |
| T17b | api | MFA: login en dos pasos | T17 | ✅ |
| T18 | api | Sesiones (listar, cerrar remota) y bloqueo progresivo | T14 | ✅ |
| T19 | api | Términos y privacidad: versión vigente, aceptación, guardia | T14 | ✅ |
| T20 | app | Pantallas de recuperación de contraseña y verificación de email | T07, T15, T16 | ✅ |
| T21 | app | MFA: segundo paso del login y alta TOTP | T07, T17b | ✅ |
| T22 | app | Aceptación de términos y gestión de sesiones | T07, T18, T19 | ✅ |
| T23 | api | MFA reciente obligatorio en rutas de plataforma | T17b, T21 | ✅ |

### Fase 2 — Núcleo del producto

| ID | Repo | Tarea | Depende de | Estado |
|---|---|---|---|---|
| T24 | contract | Esquemas de miembros, sedes, invitaciones y ajustes | T14 | ⏸️ absorbida en T25 |
| T25 | api | Contexto de organización (membership, rol, org suspendida) + `GET /orgs/{orgId}` | T14 | ✅ |
| T26 | api | Ajustes de organización y plan con uso | T25 | ✅ |
| T27 | api | Aceptar invitación de miembro (cuenta nueva o existente) | T25 | ✅ |
| T28 | api | Alta de organización por invitación desde plataforma (primer `org_admin`) | T13, T27 | ✅ |
| T29 | api | Sedes | T25 | ✅ |
| T30 | api | Miembros: listado y alta manual | T25, T15 | ✅ |
| T31 | api | Miembros: cambio de rol y baja (último admin) | T30 | ✅ |
| T32 | api | Asignación de empleados a sedes | T29, T30 | ✅ |
| T33 | api | Invitaciones de organización (crear, reenviar, revocar) | T13, T27 | ✅ |
| T34 | api | Plataforma: usuarios (listar, bloquear, forzar cambio, reset MFA) | T17b, T25 | ✅ |
| T35 | api | Plataforma: auditoría global con filtros | T25 | ✅ |
| T36 | api | Tests de aislamiento y matriz de autorización automáticos | T31, T33 | ✅ |
| T37 | app | Pantalla pública de aceptar invitación | T09, T27 | ✅ |
| T38 | app | Selector de organización y layout por rol | T09, T25 | ✅ |
| T39 | app | Ajustes de organización y plan | T38, T26 | ✅ |
| T40 | app | Sedes | T38, T29 | ✅ |
| T41 | app | Miembros (listado, alta, rol, baja, sedes) | T38, T31, T32 | ✅ |
| T42 | app | Invitaciones de organización | T41, T33 | ✅ |
| T43 | app | Plataforma: invitar organización | T28 | ✅ |
| T44 | app | Plataforma: usuarios y auditoría | T34, T35 | ✅ |
| T45 | contract | Esquemas de tickets, tipos, QR y canje (respuestas) | T24 | ⏸️ absorbida en T46 |
| T46 | api | Tipos de ticket | T25 | ✅ |
| T47 | api | Emisión de tickets (individual y lote, idempotente) | T46 | ✅ |
| T48 | api | Consulta y anulación de tickets | T47 | ✅ |
| T49 | api | Job de caducidad de tickets | T11, T47 | ✅ |
| T50 | api | Firma de QR y QR dinámico (90 s) | T48 | ✅ |
| T51 | api | QR estático y regeneración | T50 | ✅ |
| T52 | api | Endpoints de canje: preview y confirmar | T51 | ✅ |
| T53 | api | Listado de canjes por rol | T52 | ✅ |
| T54 | api | Reversión de canje (plataforma) | T52, T23 | ✅ |
| T55 | api | PDF imprimible del ticket | T51 | ✅ |
| T56 | infra | Claves de firma de QR: secreto y runbook de rotación | T50 | ✅ |
| T57 | app | Tipos de ticket | T38, T46 | ✅ |
| T58 | app | Emisión de tickets | T57, T47 | ✅ |
| T59 | app | Tickets de la organización (listado, anulación) | T58, T48 | ✅ |
| T60 | app | Cliente: mis tickets | T38, T48 | ✅ |
| T61 | app | Cliente: QR dinámico, QR estático, PDF | T60, T51, T55 | ✅ |
| T62 | app | Empleado: escáner web, preview y confirmación | T38, T52 | ✅ |
| T63 | app | Historial de canjes | T62, T53 | ✅ |
| T64 | contract | Esquemas de estadísticas | T45 | ⏸️ absorbida en T65 |
| T65 | api | Estadísticas de cliente y empleado | T53 | ✅ |
| T66 | api | Estadísticas de organización: resumen temporal y filtros | T65 | ✅ |
| T67 | api | Estadísticas de organización: clientes y empleados | T65 | ✅ |
| T68 | app | Estadísticas de cliente y empleado | T65 | ✅ |
| T69 | app | Estadísticas de organización | T66, T67 | ✅ |
| T70 | infra | Entorno staging (`snapshot` → staging) | T12 | 🔄 |
| T71 | infra | Despliegue automático de la web | T70 | 🔄 |
| T72 | app | E2E con Playwright (base + flujo de canje) | T62 | ✅ |
| T73 | infra | WAL continuo con pgBackRest (RPO ≤ 15 min) | T70 | ✅ |
| T74 | infra | Monitorización (Uptime Kuma) y Sentry | T70 | 🔄 |
| T96 | app | PDF y QR impreso de tickets de clientes (`org_admin`) | T59, T61 | ✅ |
| T97 | api | Plataforma: reinvitar al primer `org_admin` | T28 | ✅ |
| T98 | app | Plataforma: reinvitar al administrador | T97, T43 | ✅ |
| T99 | app | Plataforma: buscar y paginar organizaciones | T43 | ✅ |
| T100 | api | Plataforma: localizar canjes | T54, T35 | ✅ |
| T101 | app | Plataforma: pantalla de reversión de canjes | T100, T44 | ✅ |
| T102 | api | Límite de canje por usuario | T52 | ✅ |
| T103 | api | Alta de cuentas existentes: membership directa con aviso (D115) | T30, T33 | ✅ |
| T104 | app | Alta de miembros con aviso a la cuenta existente (D115) | T103, T41, T42 | ✅ |
| T105 | api | Sede por defecto al crear organización (D116) | T28, T29, T46 | ✅ |
| T106 | api | Recomendar MFA al personal (`mfa_recommended`, D117) | T17b, T26 | ✅ |
| T107 | app | Aviso descartable de MFA recomendada | T106, T21, T39 | ✅ |
| T108 | app | Páginas de términos y privacidad | T22 | ✅ (borradores marcados; falta el texto final, paso manual N1, D126) |
| T109 | infra | Variables de la API que faltan en Compose | T19, T56 | ✅ |
| T110 | api | MFA: códigos de recuperación y desactivación | T17b | ✅ |
| T111 | app | MFA: recuperación y desactivación | T110, T21 | ✅ |
| T112 | api | Purga por retención de datos | T49 | ✅ |
| T113 | api | Baja de organización: exportación y purga | T26, T35 | ✅ |
| T114 | api | Logo de organización | T26, T55 | ✅ |
| T115 | app | Logo de organización | T114, T39 | ✅ |
| T116 | api | Exportar estadísticas a CSV (S) | T66, T67 | ✅ |
| T117 | app | Exportar estadísticas a CSV (S) | T116, T69 | ✅ |
| T118 | api | Sentry en api y worker | T11 | ✅ |
| T119 | app + infra | Sentry en la web (+ CSP del edge: `SENTRY_CONNECT_SRC`, rama `v0.1.0/feat/csp-sentry-web` en infra) | T07, T118 | ✅ |
| T120 | api | CI: comprobaciones y publicación de la imagen | — | ⬜ |
| T121 | app | CI de la web y disparo del despliegue | T70 | ⬜ |
| T122 | manual | Verificación en navegadores móviles reales (Chrome/Android, Safari/iOS, PWA) | T61, T62, T70 | 🔄 |
| T125 | api | Purga de cuentas (usuarios y empleados) inactivas 5 años: `users.last_seen_at` + job; ver D119 | T112, T113 | ✅ |
| T126 | app | Pantalla de plataforma para exportar y ver el estado de baja de una organización (descarga del ZIP de T113) | T113, T44 | ✅ |

### Fase 3 — Comunicación y web móvil (solo web: T88–T94 aplazadas por el [ADR-018](../docs/16-decisiones-adr.md))

| ID | Repo | Tarea | Depende de | Estado |
|---|---|---|---|---|
| T75 | contract | Esquemas de notificaciones, mensajería y perfil | T64 | ⏸️ absorbida en T76 |
| T76 | api | Notificaciones in-app (tabla, listado, marcar leída) | T52 | ✅ |
| T77 | api | SSE `/v1/events` y evento de canje | T76 | ✅ |
| T78 | api | Emails transaccionales de tickets (recibidos, por caducar) | T13, T76 | ✅ |
| T79 | api | Web Push (VAPID): dispositivos push y job de envío | T76 | ✅ base hecha; proveedor FCM sustituido por T123 |
| T80 | api | Mensajería: conversaciones | T25 | ✅ |
| T81 | api | Mensajería: mensajes, respuestas y anti-spam | T80 | ✅ |
| T82 | api | Perfil: edición, cambio de email y contraseña | T16, T76 | ✅ |
| T83 | api | Borrado de cuenta (anonimización) | T82 | ✅ |
| T84 | app | Centro de notificaciones y SSE | T38, T77 | ✅ |
| T85 | app | Mensajería: cliente | T38, T81 | ✅ |
| T86 | app | Mensajería: organización | T85 | ✅ |
| T87 | app | Perfil y borrado de cuenta | T82, T83 | ✅ |
| T88 | app | Capacitor: proyectos Android e iOS | T07 | ⏸️ solo web, ver ADR-018 |
| T89 | app | Almacenamiento seguro del token y modo Bearer en móvil | T88 | ⏸️ solo web, ver ADR-018 |
| T90 | app | Escáner QR nativo | T88, T62 | ⏸️ solo web, ver ADR-018 |
| T91 | app | Forzar actualización (426) | T88 | ⏸️ solo web, ver ADR-018 |
| T92 | infra | Ficheros de app links / universal links en Caddy | T70 | ⏸️ solo web, ver ADR-018 |
| T93 | app | Deep links de invitación | T37, T88, T92 | ⏸️ solo web, ver ADR-018 |
| T94 | app | Registro de push nativo | T79, T89 | ⏸️ solo web, ver ADR-018 (sustituida por T124) |
| T95 | app | PWA prioritaria (instalable, manifest, service worker solo de caché estática y push) | T07 | ✅ |
| T123 | api | Web Push (VAPID) en lugar de FCM (y variables VAPID en infra) | T79 | ✅ |
| T124 | app | Suscripción Web Push desde la PWA | T123, T95 | ✅ |
| T127 | app | Instalación guiada de la PWA (marca valeQR, aviso «Instalar», página pública `/instalar` con QR) | T95 | ✅ |
| T128 | app | Instalar la app más visible (tarjetas en acceso e inicio, botón de cabecera, menú, barra de marca, diálogo de iOS, descarte 3 días) | T127 | ✅ |

La **Fase 4** (endurecimiento y piloto: revisión de seguridad, carga con k6, accesibilidad, legal; sin tiendas, [ADR-018](../docs/16-decisiones-adr.md)) y la **Fase 5** (backlog) se detallarán en tareas cuando termine la Fase 3, con el mismo formato.

### Web pública — `valeQR-public` (T129–T137; [fase-web-publica](fase-web-publica.md))

| ID | Repo | Tarea | Depende de | Estado |
|---|---|---|---|---|
| T129 | public | Base del sitio: Tailwind, layout, SEO base y documentación del repo | — | ⬜ |
| T130 | public | Inicio | T129 | ⬜ |
| T131 | public | Páginas de contenido (autoescuelas, funcionalidades, cómo funciona, seguridad, planes, FAQ, contacto) | T130 | ⬜ |
| T132 | public | Capturas del producto e imagen social | T131 | ⬜ |
| T133 | public | Páginas legales (borrador, `noindex`) desde `legal/` | T129 | ⬜ |
| T134 | public | SEO técnico: datos estructurados, sitemap y auditoría de metadatos | T131, T132, T133 | ⬜ |
| T135 | infra | Servir `valeqr.es` desde Caddy y script de despliegue | T129 | ⬜ |
| T136 | public | Verificación: Lighthouse, accesibilidad, CSP y móvil | T134, T135 | ⬜ |
| T137 | manual | Lanzamiento: datos legales, buzón, precios, DNS, despliegue y Search Console | T133, T135, T136, N1, N8, N10 | ⬜ |

## 8. Formato de una ficha

Para añadir tareas nuevas, copia este bloque en el fichero de su fase y añade su fila al tablero:

```markdown
### T‹NN› — ‹Título›

- **Repo**: `valeQR-‹repo›` · **Rama**: `v‹ver›/‹feat|fix|refactor›/‹titulo›`
- **Depende de**: T‹..›
- **Requisitos**: RF-… · **Leer**: ‹docs del repo› · ‹docs de valeQR-docs›

**Alcance**
- Sí: …
- No: … (queda para T‹..›)

**Criterios de aceptación**
- [ ] …

**Verificación manual**
1. …

**Changelog**: `Añadido — …`
**Pasos manuales después**: ‹ninguno o los que te toquen› (el merge lo hace el agente, §2.1).
```
