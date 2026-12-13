# Fase 1 — Cierre de cimientos (T00–T23)

**✅ Fase completa — 2026-12-12** (T00–T23 fusionadas en `release` y `snapshot`).

Objetivo: dejar el flujo de ramas y changelog funcionando en los repos, tener worker y email, y completar la autenticación (RF-AUTH-02..06, 10; las invitaciones, RF-AUTH-01 y 08, pasaron a la fase 2: T27, T33). Proceso general en [README.md](README.md).

> **Nota sobre las fichas tras la implementación** (las fichas conservan el texto original; esto es lo que difiere de lo real):
> - Rutas reales de la web: `/recuperar-password`, `/restablecer-password?token=`, `/verificar-email?token=`, `/mfa/alta`, `/terminos` y `/account/sessions` (T20–T22 decían `/forgot-password`, `/reset-password`, `/verify-email`).
> - `auth_tokens.purpose` real: `password_reset`, `email_verification` (T16 decía `email_verify`), `password_set` (reservado) y `mfa_login`.
> - La guardia `requireTermsAccepted` (T19) solo se aplica hoy a `/v1/platform/*`; el contexto de organización (T25) debe llamarla.
> - La CI de GitHub Actions que crearon T01–T04 se eliminó después de los repos de código; la tarea de la guía no la menciona porque se retiró fuera de tarea.
> - Decisiones de implementación sin requisito explícito: ver [17](../docs/17-riesgos-y-preguntas-abiertas.md#decisiones-de-implementación-a-revisar-fases-1-y-2).

---

### T00 — Fusionar el trabajo existente en snapshot y release (manual)

- **Repo**: `valeQR-api`, `valeQR-app`, `valeQR-contract`, `valeQR-docs` · **Lo haces tú** (no es tarea de agente)

Las ramas `v0.1.0/release` y `v0.1.0/snapshot` se crearon desde `main`. El trabajo hecho hasta ahora está en ramas sin fusionar.

**Pasos**
1. En `valeQR-api`, `valeQR-app` y `valeQR-contract`: fusionar `v0.1.0/feat/implementation` en `v0.1.0/snapshot` y en `v0.1.0/release`.
2. En `valeQR-docs`: fusionar `v0.1.0/feat/guia-implementacion` (esta guía) en `v0.1.0/snapshot` y `v0.1.0/release`.
3. `valeQR-infra` no tiene trabajo pendiente: nada que fusionar.

**Problema conocido que arreglaron T01–T03** (histórico: el contrato se retiró después, ADR-017): `api` y `app` importan `PLANS`, `PLAN_IDS`… del contrato, pero fijan el tag `v0.1.2`, que no los incluye (están en el commit «Planes añadidos», con `package.json` en `0.2.0` y sin tag). El `node_modules` local funciona porque se parcheó a mano; una instalación limpia **no compila**.

---

### T01 — Contrato: CHANGELOG, CI por ramas de versión y publicar `v0.2.0`

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-contract` · **Rama**: `v‹ver›/refactor/changelog-y-ramas`
- **Depende de**: T00
- **Nota**: la ficha decía que `0.2.0` incluía los «esquemas de auth»; **no era cierto** (`0.2.0` solo añadió planes y el formato de QR). Los esquemas de auth llegaron con T14 (`0.4.0`) y hoy están en `src/contract/auth.ts` de `api` y `app`.
- **Leer**: `AGENTS.md`, `docs/contract.md` · `valeQR-docs/docs/10-repositorios.md` (flujo de ramas), [README §2 y §5](README.md)

**Alcance**
- Sí: crear `CHANGELOG.md` con `[Unreleased]` vacío y el historial reconstruido desde `git log` y tags (`0.1.0`, `0.1.1`, `0.1.2`, `0.2.0` = planes y esquemas de auth). Comprobar que `package.json` está en `0.2.0` y que `pnpm build` no cambia `dist/`. En `.github/workflows/*.yml`: ejecutar CI en `pull_request` y en `push` a `v*/snapshot`, `v*/release` y `main`. En `AGENTS.md`: sustituir «ramas cortas» por el flujo `v‹ver›/‹tipo›/‹titulo›` desde `v‹ver›/release` y añadir «toda tarea añade su entrada al CHANGELOG».
- No: cambios en esquemas.

**Criterios de aceptación**
- [ ] `CHANGELOG.md` con formato Keep a Changelog y sección `[0.2.0]`.
- [ ] CI con los nuevos disparadores; `dist/` coherente con `src/`.
- [ ] `AGENTS.md` describe ramas y changelog.

**Verificación manual**
1. `pnpm install && pnpm build && git status` → sin cambios en `dist/`.
2. Revisar el diff del workflow y del `AGENTS.md`.

**Changelog**: sección `[0.2.0]` completa (es la primera).
**Pasos manuales después**: ya hecho — tag `v0.2.0` creado el 2026-12-11 (y contrato fijado a `v0.2.0` en api y app).

---

### T02 — API: fijar contrato `v0.2.0`, CHANGELOG, CI y AGENTS

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/fix/contrato-v0-2-0`
- **Depende de**: T01 (tag `v0.2.0` publicado)
- **Leer**: `AGENTS.md`, `docs/dev-and-ci.md`

**Alcance**
- Sí: dependencia `@autoqr/contract` → `git+ssh://git@github.com/gonzalodiazcanavate/valeQR-contract.git#v0.2.0`; regenerar `pnpm-lock.yaml` con instalación limpia (`rm -rf node_modules && pnpm install`). Crear `CHANGELOG.md` con `[Unreleased]` que resuma el trabajo previo desde `git log` (sin sección `[0.1.0]`: se crea al cerrar la versión). Alinear `.env.example` con `valeQR-infra/compose/dev.yml` (contraseñas `dev-app`/`dev-owner`). CI (`.github/workflows/ci.yml`): `push` a `v*/snapshot`, `v*/release` y `main`; la publicación de imagen pasa de `main` a `v*/release` (tags `sha-<commit>`; quitar `latest`). `AGENTS.md`: flujo de ramas y changelog (igual que T01).
- No: código de la aplicación.

**Criterios de aceptación**
- [ ] Instalación limpia + lint, tipos, tests y build en verde.
- [ ] El lock resuelve el contrato al commit del tag `v0.2.0`.
- [ ] `docs/dev-and-ci.md` refleja los nuevos disparadores de CI y de imagen.

**Verificación manual**
1. `rm -rf node_modules && pnpm install && pnpm typecheck && pnpm test`.
2. `grep -A2 "@autoqr/contract" pnpm-lock.yaml` muestra `#v0.2.0`.

**Changelog**: `Corregido — Contrato fijado a v0.2.0 (T02).` · `Cambiado — CI por ramas de versión (T02).`

---

### T03 — App: fijar contrato `v0.2.0`, CHANGELOG, CI y AGENTS

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/fix/contrato-v0-2-0`
- **Depende de**: T01
- **Leer**: `AGENTS.md`, `docs/foundation.md`

**Alcance**
- Sí: lo mismo que T02 aplicado a la app. Unificar el especificador con la API (`git+ssh://…#v0.2.0`, hoy usa `github:`). Quitar `dist/` del repo si está versionado por error (comprobar `.gitignore`). CHANGELOG, CI y `AGENTS.md`.
- No: cambios de pantallas.

**Criterios de aceptación**
- [ ] Instalación limpia + lint, tipos, tests y build en verde.
- [ ] Especificador idéntico al de la API.

**Verificación manual**
1. `rm -rf node_modules && pnpm install && pnpm build`.
2. `pnpm dev` con la API arrancada: login y dashboard de plataforma siguen funcionando.

**Changelog**: `Corregido — Contrato fijado a v0.2.0 (T03).`

---

### T04 — Infra: CHANGELOG, CI por ramas de versión y AGENTS

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/refactor/changelog-y-ramas`
- **Depende de**: T00
- **Leer**: `AGENTS.md`, `docs/deploy.md` · `valeQR-docs/docs/11-despliegue-e-infraestructura.md`

**Alcance**
- Sí: `CHANGELOG.md` (solo `[Unreleased]`, con el trabajo previo resumido desde `git log`). Workflows de validación en `pull_request` y `push` a `v*/snapshot`, `v*/release`, `main`. `docs/deploy.md`: documentar que producción se despliega desde tags creados en `v‹ver›/release` y que `snapshot` desplegará a staging cuando exista (T70). `AGENTS.md`: flujo de ramas y changelog.
- No: crear staging ni tocar scripts de despliegue.

**Criterios de aceptación**
- [ ] Workflows válidos (revisión del YAML; `actionlint` si está disponible en contenedor).
- [ ] Documentación coherente con [docs/10](../docs/10-repositorios.md).

**Verificación manual**: revisar el diff de workflows y `docs/deploy.md`.

**Changelog**: `Cambiado — CI por ramas de versión (T04).`

---

### T05 — Docs: plantillas con el nuevo flujo

- **Repo**: `valeQR-docs` · **Rama**: `v‹ver›/refactor/plantillas-flujo-ramas`
- **Depende de**: T00
- **Leer**: `AGENTS.md`, `templates/`, [README §2 y §5](README.md)

**Alcance**
- Sí: `templates/repo/AGENTS.md` (ramas `v‹ver›/‹tipo›/‹titulo›`, CHANGELOG obligatorio), `templates/repo/pull_request_template.md` (casilla «CHANGELOG actualizado», campo «Tarea T‹NN›»), `templates/agents/*.agent.md` donde se mencione el flujo de ramas, nueva plantilla `templates/repo/CHANGELOG.md`. Skill `release` en `templates/skills/release/SKILL.md` (cerrar versión: merge a `main`, tags, mover `[Unreleased]`, crear ramas de la siguiente versión).
- No: copiar las plantillas a los repos de código (lo hicieron T01–T04 para lo esencial; la plantilla de PR se copiará cuando se toque cada repo).

**Criterios de aceptación**
- [ ] No queda ninguna mención a «trunk-based» ni a `feat/...` sin versión en `templates/`.
- [ ] Commit indica «propagar plantillas» (regla del `AGENTS.md` del repo).

**Verificación manual**: `grep -rn "trunk\|ramas cortas" templates/` no devuelve nada.

**Changelog**: `Cambiado — Plantillas con flujo de ramas por versión y changelog (T05).`

---

### T06 — API: CORS restringido

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/cors`
- **Depende de**: T02
- **Requisitos**: RNF-SEC-01 · **Leer**: `docs/foundation.md` · `valeQR-docs/docs/08-api.md` (Seguridad específica)

**Alcance**
- Sí: `@fastify/cors` (justificar en el PR) con orígenes de la variable `CORS_ORIGINS` (lista separada por comas; vacía = sin CORS). `credentials: true`, cabeceras permitidas `content-type`, `x-csrf-token`, `x-app-version`, `x-client`, `idempotency-key`, `authorization`. Añadir a `.env.example` y a los `*.env.example`.
- No: cambios en Caddy.

**Criterios de aceptación**
- [ ] Origen permitido → cabeceras CORS correctas en preflight y respuesta; no permitido → sin `access-control-allow-origin`.
- [ ] Tests unitarios de ambos casos.

**Verificación manual**
1. `CORS_ORIGINS=http://localhost:5173 pnpm dev`.
2. `curl -si -X OPTIONS localhost:3000/v1/auth/login -H 'Origin: http://localhost:5173' -H 'Access-Control-Request-Method: POST'` → 204 con `access-control-allow-origin`.
3. Lo mismo con `Origin: http://evil.test` → sin esa cabecera.

**Changelog**: `Añadido — CORS configurable con CORS_ORIGINS (T06).`

---

### T07 — App: TanStack Router con rutas protegidas

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/router`
- **Depende de**: T03
- **Requisitos**: RF-PLT-01 · **Leer**: `docs/foundation.md`, `docs/auth.md`, `docs/dashboard.md`, `docs/shell-and-platform.md` · `valeQR-docs/docs/06-arquitectura.md` (Cliente)

**Alcance**
- Sí: añadir `@tanstack/react-router` (rutas definidas en código, sin generador de ficheros salvo que se justifique). Rutas: `/login`, `/` (redirige según sesión y rol), `/platform/orgs`. Guardia: sin sesión → `/login?redirect=…`; no `platform_admin` en `/platform/*` → `/`. Migrar las pantallas existentes sin cambiar su aspecto. Ruta 404.
- No: pantallas nuevas.

**Criterios de aceptación**
- [ ] Recargar en `/platform/orgs` mantiene la pantalla si hay sesión.
- [ ] Tests de las guardias (sin sesión, rol insuficiente, redirect tras login).
- [ ] Nuevo documento de contexto `docs/routing.md` en el índice.

**Verificación manual**
1. Sin sesión, abrir `http://localhost:5173/platform/orgs` → login → vuelve a `/platform/orgs`.
2. Cerrar sesión → vuelve a `/login`. URL inexistente → 404.

**Changelog**: `Añadido — Router con rutas protegidas por sesión y rol (T07).`

---

### T08 — Contrato: esquemas de organización → `v0.3.0`

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-contract` · **Rama**: `v‹ver›/feat/esquemas-organizacion`
- **Depende de**: T01
- **Requisitos**: RF-PLAT-01, RF-PLAT-04, RF-PLAT-11 · **Leer**: `docs/contract.md` · `valeQR-app/src/features/organizations/api.ts` (esquema a mover), `valeQR-api/src/modules/platform/` · `valeQR-docs/docs/05-modelo-de-dominio.md`, `08-api.md`

**Alcance**
- Sí: `organizationSchema` (respuesta), `createOrganizationRequestSchema`, `updateOrganizationStatusRequestSchema`, genérico `paginated(itemSchema)` → `{ items, next_cursor }` y `cursorQuerySchema` (`limit` 1–100, `cursor`). Tests. Versión `0.3.0`, `dist/` regenerado, CHANGELOG `[0.3.0]`.
- No: tocar api ni app.

**Criterios de aceptación**
- [ ] Los esquemas cubren exactamente lo que hoy devuelve `GET /v1/platform/orgs` (comprobar con el código de la API).
- [ ] Cambios compatibles hacia atrás.

**Verificación manual**: `pnpm test` y revisar el diff de `dist/index.d.ts`.

**Changelog**: `[0.3.0] Añadido — Esquemas de organización y paginación (T08).`
**Pasos manuales después**: tras el merge del agente, **crear y subir el tag `v0.3.0`** sobre `v‹ver›/release`.

---

### T09 — App: usar los esquemas de organización del contrato

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/refactor/esquemas-org-contrato`
- **Depende de**: T07, T08
- **Leer**: `docs/dashboard.md`, `docs/api-client.md`

**Alcance**
- Sí: subir el contrato a `v0.3.0`; borrar los esquemas locales de `src/features/organizations/api.ts` e importar los del contrato. Quitar la nota de `docs/dashboard.md` sobre la migración pendiente.
- No: cambios visuales.

**Criterios de aceptación**
- [ ] No quedan esquemas de recursos de la API definidos en la app.
- [ ] Tests en verde sin cambios de comportamiento.

**Verificación manual**: crear, suspender y cambiar plan de una organización desde la web.

**Changelog**: `Cambiado — Esquemas de organización desde el contrato v0.3.0 (T09).`

---

### T10 — API: respuestas de plataforma con el contrato y paginación

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/paginacion-plataforma`
- **Depende de**: T08
- **Requisitos**: RF-PLAT-04 · **Leer**: `docs/platform-orgs.md` · `valeQR-docs/docs/08-api.md` (Convenciones)

**Alcance**
- Sí: contrato a `v0.3.0`; validar entradas de `/v1/platform/orgs` con los esquemas nuevos; paginación por cursor opaco (base64url de `created_at,id`) en `GET /v1/platform/orgs` con `limit` y búsqueda `q` (nombre o slug). Utilidad de cursor reutilizable en `src/lib/`.
- No: usuarios de plataforma (T34).

**Criterios de aceptación**
- [ ] Recorrer todas las páginas devuelve cada organización exactamente una vez (test con 25 orgs y `limit=10`).
- [ ] Cursor manipulado → `VALIDATION_ERROR`.

**Verificación manual**: `curl -s 'localhost:3000/v1/platform/orgs?limit=1' -H "Authorization: Bearer $TOKEN" | jq` y pedir la siguiente página con `next_cursor`.

**Changelog**: `Añadido — Paginación por cursor y búsqueda en organizaciones de plataforma (T10).`

---

### T11 — API: worker pg-boss

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/worker`
- **Depende de**: T02
- **Requisitos**: ADR-010 · **Leer**: `docs/foundation.md`, `docs/dev-and-ci.md` · `valeQR-docs/docs/06-arquitectura.md`, `16-decisiones-adr.md` (ADR-010)

**Alcance**
- Sí: dependencia `pg-boss`; `src/worker.ts` (arranque y apagado ordenado), `src/jobs/` con registro de jobs y un job `system.ping` de ejemplo; función `enqueue(name, data)` usable dentro de una transacción existente. Scripts `worker:dev` y `worker`. El esquema de pg-boss lo crea la migración/arranque con el rol propietario (documentar permisos para `autoqr_app`). Imagen Docker que pueda arrancar API o worker con el mismo build.
- No: email (T13), caducidad (T49).

**Criterios de aceptación**
- [ ] Test de integración: un job encolado en una transacción que hace `ROLLBACK` no se ejecuta; uno con `COMMIT` sí.
- [ ] Nuevo documento `docs/worker.md` en el índice.

**Verificación manual**
1. `pnpm worker:dev` en una terminal.
2. Encolar `system.ping` (script o endpoint solo en desarrollo, documentado) → el worker lo registra en el log.

**Changelog**: `Añadido — Worker con pg-boss (T11).`

---

### T12 — Infra: servicio worker y Mailpit

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/worker-y-mailpit`
- **Depende de**: T04, T11
- **Leer**: `docs/stack.md`, `docs/deploy.md`

**Alcance**
- Sí: servicio `worker` en `compose/docker-compose.yml` (misma imagen que la API, comando del worker, sin puertos, límites de memoria, mismas medidas de endurecimiento); `deploy.sh` reinicia también el worker. `compose/dev.yml`: Mailpit (`127.0.0.1:1025` SMTP, `127.0.0.1:8025` web). Variables SMTP en los `*.env.example`.
- No: proveedor de email real (pregunta N3).

**Criterios de aceptación**
- [ ] `docker compose config` válido en dev y prod; `shellcheck` en `deploy.sh`.
- [ ] `docs/stack.md` y `docs/deploy.md` actualizados.

**Verificación manual**: `docker compose -f compose/dev.yml up -d` y abrir `http://localhost:8025`.

**Changelog**: `Añadido — Servicio worker y Mailpit para desarrollo (T12).`

---

### T13 — API: módulo de email

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/email`
- **Depende de**: T11, T12
- **Requisitos**: RF-NTF-03 · **Leer**: `docs/worker.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, `12-diseno-y-marca.md`

**Alcance**
- Sí: `src/modules/email/` con interfaz `EmailSender`, implementación SMTP (`nodemailer`, justificar) configurada por `SMTP_URL`/`EMAIL_FROM`, y una en memoria para tests. Job `email.send` con reintentos. Plantillas en español (texto + HTML sencillo con la marca) como funciones tipadas: `passwordReset`, `emailVerification`, `invitation`. `APP_PUBLIC_URL` para construir enlaces. Los logs no incluyen el cuerpo ni tokens.
- No: los flujos que envían emails (T15, T16, T28, T33).

**Criterios de aceptación**
- [ ] Test: encolar `email.send` → el sender en memoria recibe asunto, destinatario y enlace.
- [ ] Nuevo documento `docs/email.md`.

**Verificación manual**: con Mailpit y el worker arrancados, enviar un email de prueba (script `pnpm email:test <dest>` solo para desarrollo) → aparece en `localhost:8025`.

**Changelog**: `Añadido — Envío de emails por cola con plantillas (T13).`

---

### T14 — Contrato: esquemas de auth II → `v0.4.0`

> Histórico: ✅ hecha antes de retirar `valeQR-contract` ([ADR-017](../docs/16-decisiones-adr.md)); el contrato se retiró después y sus esquemas viven ahora en `src/contract/` de api y app.

- **Repo**: `valeQR-contract` · **Rama**: `v‹ver›/feat/esquemas-auth`
- **Depende de**: T08
- **Requisitos**: RF-AUTH-01, 03..06, 08, 10 · **Leer**: `docs/contract.md` · `valeQR-docs/docs/08-api.md` (Auth), `03-requisitos-funcionales.md`

**Alcance**
- Sí: esquemas de petición y respuesta para `password/forgot`, `password/reset` (política de contraseña: mínimo 12, máximo 128), `email/verify`, `mfa/enroll` (`otpauth_url`, secreto), `mfa/confirm`, `mfa/verify` (código de 6 dígitos + `mfa_token`), respuesta de login con `mfa_required`, sesión (`id`, dispositivo, `created_at`, `last_used_at`, `current`), `legal/terms`, `terms-acceptances`, invitación pública (`GET`) y aceptación (`POST`, con o sin cuenta). Códigos de error nuevos si hacen falta (p. ej. `AUTH_TOKEN_INVALID`, `AUTH_MFA_INVALID`) documentados. Versión `0.4.0`.
- No: api/app.

**Criterios de aceptación**
- [ ] Todos los strings con longitud máxima; tests de casos límite.
- [ ] Ningún código de error existente cambia de significado.

**Verificación manual**: revisar `dist/index.d.ts` y la sección de errores de `docs/contract.md`.

**Changelog**: `[0.4.0] Añadido — Esquemas de recuperación, verificación, MFA, sesiones, términos e invitaciones (T14).`
**Pasos manuales después**: tras el merge del agente, **crear y subir el tag `v0.4.0`** sobre `v‹ver›/release`.

---

### T15 — API: recuperación de contraseña

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/recuperar-password`
- **Depende de**: T13, T14
- **Requisitos**: RF-AUTH-04, RF-AUD-01 · **Leer**: `docs/auth.md`, `docs/email.md`, `docs/data-and-tenancy.md`, skill `new-migration` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`

**Alcance**
- Sí: Migración `auth_tokens` (`user_id`, `purpose`, `token_hash`, `expires_at`, `used_at`; sin `organization_id`: tabla de plataforma, documentar el criterio de RLS). `POST /v1/auth/password/forgot` (siempre 204, no revela si el email existe; rate limit propio; encola email con enlace de 1 h). `POST /v1/auth/password/reset` (token de un solo uso; nueva contraseña con argon2id; revoca todas las sesiones; auditoría).
- No: verificación de email (T16), UI (T20).

**Criterios de aceptación**
- [ ] Tests: email inexistente → 204 sin email; token usado, caducado o falso → error; tras reset las sesiones antiguas no valen; el token solo se guarda como hash.

**Verificación manual**
1. `curl -X POST localhost:3000/v1/auth/password/forgot -H 'content-type: application/json' -d '{"email":"admin@example.test"}'`.
2. Abrir Mailpit, copiar el token del enlace y llamar a `/reset`. Login con la contraseña nueva funciona; con la vieja no.

**Changelog**: `Añadido — Recuperación de contraseña (T15, RF-AUTH-04).`

---

### T16 — API: verificación de email

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/verificacion-email`
- **Depende de**: T15
- **Requisitos**: RF-AUTH-03 · **Leer**: `docs/auth.md`, `docs/email.md`

**Alcance**
- Sí: reutilizar `auth_tokens` (`purpose = email_verification`, 48 h; la ficha decía `email_verify`). `POST /v1/auth/email/verify` (rellena la columna existente `users.email_verified_at`). `POST /v1/me/email/verification` para reenviar (rate limit). `GET /v1/me` expone `email_verified`. Función de servicio `sendVerification(userId)` que usarán las invitaciones.
- No: cambio de email (T82).

**Criterios de aceptación**
- [ ] Tests de token válido, repetido, caducado y de otro propósito.

**Verificación manual**: pedir reenvío con `$TOKEN`, abrir el enlace de Mailpit (token) y comprobar `email_verified: true` en `/v1/me`.

**Changelog**: `Añadido — Verificación de email (T16, RF-AUTH-03).`

---

### T17 — API: MFA TOTP (algoritmo, alta y confirmación)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/mfa-totp`
- **Depende de**: T14
- **Requisitos**: RF-AUTH-06, RF-AUD-01 · **Leer**: `docs/auth.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, `02-usuarios-y-roles.md`

**Alcance**
- Sí: TOTP RFC 6238 (SHA-1, 6 dígitos, 30 s, ventana ±1) implementado con `node:crypto` (o librería justificada), con los vectores de prueba del RFC. Secreto cifrado en `users.mfa_secret_enc` con AES-256-GCM y clave `MFA_ENCRYPTION_KEY`. `POST /v1/auth/mfa/enroll` (genera secreto pendiente y `otpauth_url`) y `/confirm` (lo activa tras validar un código). Auditoría de alta. `GET /v1/me` expone `mfa_enabled` y, para `platform_admin` sin MFA, `mfa_enrollment_required: true`.
- No: login en dos pasos (T17b), códigos de recuperación (registrar como pendiente), MFA reciente (T23).

**Criterios de aceptación**
- [ ] Vectores del RFC 6238 en test unitario; cifrado/descifrado con clave errónea falla.
- [ ] Confirmación con código incorrecto no activa MFA.

**Verificación manual**: dar de alta MFA con `$TOKEN`, convertir el `otpauth_url` en QR (`qrencode -t ansiutf8 "<url>"`), escanearlo con una app TOTP y confirmar con su código. En BD, `mfa_secret_enc` no es legible.

**Changelog**: `Añadido — Alta de MFA TOTP con secreto cifrado (T17, RF-AUTH-06).`

---

### T17b — API: MFA en el login (dos pasos)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/mfa-login`
- **Depende de**: T17
- **Requisitos**: RF-AUTH-06, RF-AUD-01 · **Leer**: `docs/auth.md`

**Alcance**
- Sí: si el usuario tiene MFA, `POST /v1/auth/login` responde `mfa_required` con `mfa_token` de corta vida (5 min, un solo uso, solo hash en BD) en lugar de sesión; `POST /v1/auth/mfa/verify` (`mfa_token` + código) crea la sesión y rellena `sessions.mfa_verified_at`. Anti-repetición del mismo código. Límite de intentos por `mfa_token`. Auditoría de fallo y éxito. Sustituye el comportamiento actual (`AUTH_MFA_REQUIRED` sin salida).
- No: MFA reciente en plataforma (T23).

**Criterios de aceptación**
- [ ] Integración: login pide MFA → código correcto crea sesión; incorrecto o reutilizado falla; `mfa_token` caducado o reutilizado falla.

**Verificación manual**: con la cuenta de T17, login con curl → `mfa_token`; `POST /v1/auth/mfa/verify` con el código de la app → token de sesión válido en `/v1/me`.

**Changelog**: `Añadido — Login en dos pasos con TOTP (T17b, RF-AUTH-06).`

---

### T18 — API: sesiones y bloqueo progresivo

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/sesiones`
- **Depende de**: T14
- **Requisitos**: RF-AUTH-05 · **Leer**: `docs/auth.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`

**Alcance**
- Sí: `GET /v1/me/sessions` (marca la actual; dispositivo a partir de `User-Agent`/`X-Client`), `DELETE /v1/me/sessions/{id}` (solo propias). Bloqueo progresivo por cuenta tras fallos consecutivos (p. ej. 5 → espera creciente), sin revelar si la cuenta existe; se reinicia con login correcto; auditoría.
- No: UI (T22).

**Criterios de aceptación**
- [ ] No se puede cerrar la sesión de otro usuario (404).
- [ ] Tests del bloqueo con reloj controlado.

**Verificación manual**: login dos veces (dos tokens), listar sesiones con uno, cerrar la otra y comprobar que la cerrada recibe 401.

**Changelog**: `Añadido — Gestión de sesiones y bloqueo progresivo (T18, RF-AUTH-05).`

---

### T19 — API: términos y privacidad

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/terminos`
- **Depende de**: T14
- **Requisitos**: RF-AUTH-10 · **Leer**: `docs/auth.md`, `docs/data-and-tenancy.md` · `valeQR-docs/legal/README.md`

**Alcance**
- Aviso: fusiona T22 justo después; hasta entonces la web no tiene pantalla para aceptar términos.
- Sí: `GET /v1/legal/terms` (versión vigente y URLs, desde configuración `TERMS_VERSION`, `TERMS_URL`, `PRIVACY_URL`). `POST /v1/me/terms-acceptances` (inserta en `terms_acceptances`). `GET /v1/me` expone `terms_accepted: boolean`. Guardia reutilizable `requireTermsAccepted` → `TERMS_NOT_ACCEPTED` (403), aplicada a plataforma (excepto `me`, `auth/*`, `legal/*`); **hecho solo en plataforma**: las rutas de organización la llamarán desde T25.
- No: textos legales.

**Criterios de aceptación**
- [ ] Al subir `TERMS_VERSION`, los usuarios vuelven a ver `terms_accepted: false`.
- [ ] Tests de la guardia.

**Verificación manual**: con `$TOKEN` de un usuario sin aceptación, `GET /v1/platform/orgs` → 403 `TERMS_NOT_ACCEPTED`; aceptar → 200.

**Changelog**: `Añadido — Aceptación obligatoria de términos (T19, RF-AUTH-10).`

---

### T20 — App: recuperación de contraseña y verificación de email

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/recuperar-password-ui`
- **Depende de**: T07, T15, T16
- **Requisitos**: RF-AUTH-03, RF-AUTH-04 · **Leer**: `docs/auth.md`, `docs/routing.md` · `valeQR-docs/docs/12-diseno-y-marca.md`

**Alcance**
- Sí: los esquemas de auth II ya están en `src/contract/` de la app (copiados de `api`). Enlace «¿Has olvidado tu contraseña?» en login; rutas públicas `/recuperar-password`, `/restablecer-password?token=`, `/verificar-email?token=` (rutas reales; la ficha decía `/forgot-password`, `/reset-password`, `/verify-email`). Aviso no bloqueante en el layout si `email_verified` es falso, con botón de reenviar. Estados de carga, error y éxito; textos en `i18n`.
- No: perfil.

**Criterios de aceptación**
- [ ] Tests de cada pantalla (éxito y token inválido).
- [ ] Mensaje de «revisa tu correo» idéntico exista o no el email.

**Verificación manual**: flujo completo desde la web con Mailpit (olvidé → email → nueva contraseña → login).

**Changelog**: `Añadido — Pantallas de recuperación de contraseña y verificación de email (T20).`

---

### T21 — App: MFA

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mfa-ui`
- **Depende de**: T07, T17b
- **Requisitos**: RF-AUTH-06 · **Leer**: `docs/auth.md`

**Alcance**
- Sí: segundo paso del login (campo de 6 dígitos, `autocomplete="one-time-code"`). Pantalla de alta TOTP en `/mfa/alta` (QR generado en cliente a partir de `otpauth_url` con librería pequeña justificada, secreto copiable, confirmación). Si `mfa_enrollment_required`, redirigir obligatoriamente a la pantalla de alta.
- No: desactivar MFA.

**Criterios de aceptación**
- [ ] Tests: login con MFA, código erróneo, alta forzada para `platform_admin`.

**Verificación manual**: alta de MFA desde la web con una app TOTP real; cerrar sesión y volver a entrar con código.

**Changelog**: `Añadido — MFA en login y alta TOTP (T21).`

---

### T22 — App: términos y sesiones

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/terminos-y-sesiones-ui`
- **Depende de**: T07, T18, T19
- **Requisitos**: RF-AUTH-05, RF-AUTH-10 · **Leer**: `docs/auth.md`, `docs/dashboard.md`

**Alcance**
- Sí: si `terms_accepted` es falso tras el login → pantalla bloqueante `/terminos` con enlaces a términos y privacidad y casilla obligatoria. Ruta `/account/sessions` (desde el menú de perfil): lista de dispositivos, la actual marcada, botón cerrar con confirmación. Manejo global de `TERMS_NOT_ACCEPTED` en el cliente de API.
- No: resto del perfil (T87).

**Criterios de aceptación**
- [ ] Tests de la pantalla de términos y del cierre de sesión remota.

**Verificación manual**: subir `TERMS_VERSION` en la API, recargar la web → aparece la pantalla; aceptar → dashboard. Cerrar una sesión de otro navegador.

**Changelog**: `Añadido — Aceptación de términos y gestión de sesiones (T22).`

---

### T23 — API: MFA reciente en rutas de plataforma

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/mfa-reciente-plataforma`
- **Depende de**: T17b, T21 (sin la UI de MFA el dashboard de plataforma quedaría inaccesible)
- **Requisitos**: RF-AUTH-06, R10 · **Leer**: `docs/auth.md`, `docs/platform-orgs.md` · `valeQR-docs/docs/08-api.md` (Plataforma)

**Alcance**
- Sí: guardia `requireRecentMfa(minutes)` (por defecto `PLATFORM_MFA_MAX_AGE_MIN=720`) en `/v1/platform/*` → `AUTH_MFA_REQUIRED` si no hay MFA o es antiguo. Endpoint para re-verificar con código sin cerrar sesión (actualiza `sessions.mfa_verified_at`, que rellena T17b). Actualizar `create-admin-cli` y documentación para el primer acceso (alta de MFA obligatoria antes de usar plataforma).
- No: UI de re-verificación (hecha en la API como `POST /v1/auth/mfa/reverify`; la UI queda en T44, que ya la incluye).

**Criterios de aceptación**
- [ ] Tests: admin sin MFA → 401 `AUTH_MFA_REQUIRED` en plataforma; con MFA reciente → 200; caducado → 401.

**Verificación manual**: con el admin y MFA activo, llamar a `/v1/platform/orgs` tras el login (200); poner `PLATFORM_MFA_MAX_AGE_MIN=0` y repetir (401).

**Changelog**: `Seguridad — Plataforma exige MFA reciente (T23).`
