# 19 — Estado de implementación

**Fase 2 en curso**: T56 hecha (2026-12-14): en `infra`, Compose pasa `QR_SIGNING_KEYS` y `MFA_ENCRYPTION_KEY` a `api` y `worker` y hay runbook de rotación de las claves de QR (`infra/docs/secrets.md`); las claves reales aún no existen (las genera el operador al desplegar). T55 hecha (2026-12-14): PDF imprimible del ticket en `api` (`GET /v1/orgs/{orgId}/tickets/{id}/pdf`, A4 o A6, titular u `org_admin`, con el QR estático); la descarga desde la web es T61. T54 hecha (2026-12-14): reversión de canjes por la plataforma en `api` (`POST /v1/platform/redemptions/{id}/reverse` con motivo y MFA reciente; el ticket vuelve a `active` o `expired` y el canje original no cambia; código `REDEMPTION_ALREADY_REVERTED`). Sin pantalla en `app` todavía. T53 hecha (2026-12-14): historial de canjes por rol en `api` (`GET /v1/orgs/{orgId}/redemptions` con filtros por empleado, cliente, sede y fechas, cursor y marca de reversión; `app` copiará `src/contract/` en T63). T52 hecha (2026-12-14): canje en `api` (`POST /v1/orgs/{orgId}/redemptions/preview` y `/redemptions`, QR dinámico o impreso, idempotente; migración `0013`: la sede solo es obligatoria con más de una activa; límite `REDEMPTION_RATE_LIMIT_MAX`). `app` copiará `src/contract/` en T62. T51 hecha (2026-12-14): QR estático y regeneración en `api` (`GET /v1/orgs/{orgId}/tickets/{id}/static-qr` y `POST …/static-qr/regenerate`, titular u `org_admin`); `allow_static_qr` ya se aplica y en `app` se actualizó su texto de ayuda (`app` copiará `src/contract/qr.ts` en T61). T50 hecha (2026-12-14): firma de QR y QR dinámico de 90 s en `api` (`POST /v1/orgs/{orgId}/tickets/{id}/qr`, `QR_SIGNING_KEYS`; `app` debe copiar `src/contract/qr.ts` en T61). T49 hecha (2026-12-14): caducidad automática de tickets en `api` (job `tickets.expire` cada 15 min en el worker, programado por pg-boss sin cron del host; migración `0012`). T48 hecha (2026-12-14): consulta y anulación de tickets en `api` (`GET /v1/orgs/{orgId}/tickets` y `…/{id}`, `POST …/{id}/void`; esquemas en `src/contract/tickets.ts`, que `app` debe copiar en T59/T60); `expired` se calcula al leer (el job que lo guarda es T49). T47 hecha (2026-12-14): emisión de tickets individual y en lote en `api` (`POST /v1/orgs/{orgId}/tickets` con `Idempotency-Key`; esquemas en `src/contract/tickets.ts`, que `app` debe copiar en T58); la caducidad por defecto ya se aplica. T46 hecha (2026-12-14): tipos de ticket en `api` (`GET`/`POST /v1/orgs/{orgId}/ticket-types`, `PATCH …/{id}`, migración `0011`, esquemas en `src/contract/ticket-types.ts`); la pantalla es T57 y `app` debe copiar los esquemas. T44 hecha (2026-12-14): en `app`, secciones «Usuarios» y «Auditoría» de plataforma (`/platform/users`, `/platform/audit`) y re-verificación de MFA sin cerrar sesión ante `AUTH_MFA_REQUIRED`. T43 hecha (2026-12-14): en `app`, «Invitar organización» y correo del primer administrador en el alta manual, con enlace copiable solo al crear, y lista de invitaciones de plataforma pendientes con revocación. T42 hecha (2026-12-14): pestaña «Invitaciones» en `/o/:orgId/members` de `app` para invitar (rol y caducidad), ver pendientes y caducadas, reenviar y revocar. T41 hecha (2026-12-14): pantalla `/o/:orgId/members` en `app` para listar (filtro por rol, búsqueda, paginación), dar de alta, cambiar rol, suspender, dar de baja y asignar sedes. T40 hecha (2026-12-14): pantalla `/o/:orgId/locations` en `app` para listar, crear, editar, desactivar y reactivar sedes. T39 hecha (2026-12-14): pantalla `/o/:orgId/settings` en `app` con los ajustes de la organización y el uso del plan. T38 hecha (2026-12-14): en `app`, rutas `/o/:orgId/...` con selector de organización y menú por rol; las secciones muestran «Próximamente». T37 hecha (2026-12-14): pantalla pública `/invitacion?token=` en `app` (miembro y alta de organización, cuenta nueva o existente) y `src/contract/` de `app` igualado al de `api`. T36 hecha (2026-12-14): tests de aislamiento y matriz de autorización automáticos en `api` (`test/isolation/`); una ruta sin declarar en la matriz rompe la suite; no destaparon bugs. T35 hecha (2026-12-14): auditoría global en `api` (`GET /v1/platform/audit` con filtros y cursor, migración `0010`; esquemas en `src/contract/platform-audit.ts`); pantalla en T44. T34 hecha (2026-12-14): usuarios de plataforma en `api` (`/v1/platform/users`: listado, detalle, bloquear, forzar cambio de contraseña y resetear MFA; esquemas en `src/contract/platform-users.ts`); pantalla en T44. T33 hecha (2026-12-14): invitaciones de organización en `api` (`/v1/orgs/{orgId}/invitations`); pantalla en T42. T32 hecha (2026-12-14): asignación de empleados a sedes en `api` (migración `0009`); las sedes van en `me/memberships`. T31 hecha (2026-12-14): cambio de rol, suspensión y baja de miembros con regla del último admin en `api`. T30 hecha (2026-12-14): listado y alta manual de miembros en `api` (`GET`/`POST /v1/orgs/{orgId}/members`, email `passwordSet`; esquemas en `src/contract/members.ts`); pantalla en T41. T29 hecha (2026-12-14): sedes en `api` (`GET`/`POST /v1/orgs/{orgId}/locations`, `PATCH …/{locationId}`, esquemas en `src/contract/locations.ts`); falta la pantalla (T40) y asignar empleados (T32). T28 hecha (2026-12-13): alta de organizaciones por invitación en `api` (`/v1/platform/org-invitations`, `admin_email` en `POST /v1/platform/orgs`, aceptación `org_onboarding`, migración `0008`); la pantalla es T37/T43 y `app` debe copiar los esquemas. T27 hecha (2026-12-13): aceptar invitaciones de miembro en `api` (`GET /v1/auth/invitations/{token}` y `POST .../accept`, servicio `createInvitation`, `pnpm dev:invite`); las de organización aún no se crean por HTTP (T33) y `app` debe copiar los esquemas cambiados (T37). T26 hecha (2026-12-13): ajustes de organización (`PATCH /v1/orgs/{orgId}`), plan con uso (`GET .../plan`) y migración `0007` en `api`; `require_mfa`, `allow_static_qr` y la caducidad por defecto se guardan pero aún no se aplican; `app` en T39. T25 hecha (2026-12-13): contexto de organización en `api` (guardia `orgContext`, `GET /v1/orgs/{orgId}`, `GET /v1/me/memberships`, esquemas en `src/contract/orgs.ts`, aún sin copiar a `app`: lo hace T38).

Foto del avance al **cierre de la Fase 1** ([roadmap](15-roadmap.md)): tareas T00–T23 de la [guía](../implementacion/README.md#7-tablero-de-estado) fusionadas, 2026-12-12. Actualizar al fusionar cambios relevantes en cualquier repo.

## Repositorios

| Repo | Estado | Qué hay | Verificado |
|---|---|---|---|
| `valeQR-docs` | Fase 1 completa | Documentación al día con la fase 1, legal (borradores), plantillas, marca, guía de implementación | Enlaces relativos |
| `valeQR-contract` | **Retirado** ([ADR-017](16-decisiones-adr.md)) | Sus esquemas viven en `src/contract/` de `api` y `app` | — |
| `valeQR-api` | Fase 1 completa; fase 2 iniciada (T25: contexto de organización; T26: ajustes y plan; T27: aceptar invitaciones; T28: alta de organizaciones por invitación; T29: sedes; T30–T32: miembros; T33: invitaciones de organización; T34–T35: usuarios y auditoría de plataforma; T46: tipos de ticket; T47: emisión de tickets; T48: consulta y anulación de tickets; T50: firma de QR y QR dinámico; T51: QR estático y regeneración; T52: canje; T53: historial de canjes; T54: reversión de canjes) | Fastify con problem+json, helmet, CORS (`CORS_ORIGINS`), rate limit, versión mínima de app, health; migraciones `0001`–`0013` (RLS forzada, libro append-only, planes, `auth_tokens`, MFA, bloqueo); `withTenant`; canje atómico e idempotente (previsualización y confirmación); worker pg-boss y email por cola; aceptación de invitaciones de miembro; auth: login con sesiones opacas y MFA en dos pasos, recuperación de contraseña, verificación de email, sesiones remotas, bloqueo progresivo, términos y privacidad; plataforma (organizaciones, usuarios y auditoría, paginados por cursor; plan) con MFA reciente; Dockerfile | Tests con PostgreSQL 17 real (Testcontainers): aislamiento RLS, append-only, canje concurrente, auth, MFA, sesiones, términos, cola y email |
| `valeQR-app` | Fase 1 completa; fase 2 iniciada (T37: aceptar invitación; T38: selector de organización y navegación por rol; T39: ajustes y plan; T40: sedes; T41: miembros; T42: invitaciones; T43: invitar organizaciones) | Vite + React 19 + Tailwind 4, marca, cliente de API, TanStack Router con guardias, login con MFA, recuperación y verificación de email, alta TOTP (`/mfa/alta`), términos (`/terminos`), sesiones (`/account/sessions`), aceptación de invitaciones (`/invitacion`, miembro y alta de organización), ajustes de organización y uso del plan (`/o/:orgId/settings`), sedes (`/o/:orgId/locations`), miembros e invitaciones (`/o/:orgId/members`), dashboard de plataforma (organizaciones e invitaciones de plataforma) | Tests de rutas, auth, MFA, términos y sesiones, dashboard; lint, tipos, build |
| `valeQR-infra` | Base + worker | Compose dev (PostgreSQL + Mailpit) y prod (`postgres`, `migrate`, `api`, `worker`, `caddy`), roles de BD, Caddy, `deploy.sh` (migrar antes del worker), rollback, web atómica, backup cifrado (age) y prueba de restauración, `deploy.yml`, runbooks | Compose y Caddy validados, shellcheck, roles de BD y restauración probados en local. **Nada ejecutado en un VPS** |

## Requisitos cubiertos

| Requisito | Qué queda cubierto |
|---|---|
| RF-TKT-10 (T55) | PDF imprimible del ticket en API (A4 o A6) con organización, tipo, titular, caducidad, QR estático y código corto. Falta la pantalla (T61) |
| RF-PLAT-06 (T54) | Reversión de canjes por la plataforma en API, con motivo, MFA reciente, evento y auditoría. Sin pantalla (no tiene tarea) |
| RF-RDM-05, RF-STAT-01, RF-STAT-02 (parcial, T53) | Historial de canjes por rol en API, con filtros, paginación y reversiones. Faltan la pantalla (T63) y las estadísticas y series temporales (T65) |
| RF-RDM-02..05, 09..11 (T52) | Previsualización y canje en API: atómico, idempotente, sin auto-canje, con rechazos por `code`, QR dinámico o impreso y sede según RF-RDM-11. Faltan el escáner (RF-RDM-01, T62), la notificación (RF-RDM-06, T76/T77) y el código manual (RF-RDM-07) |
| RF-TKT-11, RF-TKT-12 (T51) | QR estático firmado y regenerable en API, con el ajuste `allow_static_qr`. Falta la pantalla (T61) |
| RF-TKT-06 (T50) | QR dinámico firmado de 90 s para el titular en API, con claves rotables. Falta la pantalla (T61) |
| RF-TKT-02, RF-TKT-13 (T49) | Caducidad automática: los tickets activos vencidos pasan a `expired` cada 15 min, con evento en el libro. Sin aviso al cliente todavía (T78) |
| RF-TKT-02, RF-TKT-04, RF-TKT-05 (T48) | Estados del ticket (con `expired` calculado al leer), anulación con motivo por el `org_admin` y consulta por rol en API. Faltan las pantallas (T59, T60); la caducidad automática es T49 |
| RF-TKT-01, RF-TKT-03, RF-TKT-08, RF-TKT-13 (T47) | Emisión de tickets individual y en lote en API, idempotente, con nota interna y caducidad (fecha → tipo → organización). Falta la pantalla (T58) |
| RF-AUTH-01 (parcial, T27, T30, T33, T37) | Alta solo con invitación de un solo uso: crear (API), aceptar (API y pantalla `/invitacion`) y alta manual (API). Alta manual también desde la web (T41) e invitación de miembros (T42) y de organizaciones (T43) |
| RF-AUTH-08 (T27, T37) | Aceptar una invitación con una cuenta existente (API y pantalla) |
| RF-PLAT-01, RF-PLAT-02 (T28, T43) | Alta manual con invitación del primer `org_admin` y alta por invitación, con listado y revocación (API y dashboard de plataforma) |
| RF-AUTH-02 | Login por email y contraseña (sesión por cookie con CSRF o Bearer móvil) |
| RF-AUTH-03 | Verificación de email (API y pantalla `/verificar-email`) |
| RF-AUTH-04 | Recuperación de contraseña (API y pantallas `/recuperar-password`, `/restablecer-password`) |
| RF-AUTH-05 | Sesiones: listar y cerrar remotamente (`/account/sessions`) y bloqueo progresivo |
| RF-AUTH-06 | MFA TOTP: alta, login en dos pasos, MFA reciente en plataforma. **Sin** códigos de recuperación ni desactivación |
| RF-AUTH-10 | Versión vigente de términos y privacidad, aceptación y guardia `requireTermsAccepted` |
| RF-NTF-03 (base) | Email transaccional por cola con plantillas; sin proveedor definitivo (N3) |
| RF-PLAT-11, RF-AUD-01 | Planes por organización y auditoría de las acciones de auth y plataforma (base) |
| RF-PLT-01 (parcial, T07, T38) | Router con rutas protegidas por sesión y rol; selector de organización y menú por rol en `/o/:orgId`. Falta el contenido de las secciones, notificaciones y estadísticas |
| RF-ORG-06 (parcial, T26, T39) | Ajustes en API y pantalla `/o/:orgId/settings`: nombre, zona horaria, caducidad por defecto, MFA obligatorio y QR estático (la caducidad se aplica desde T47 y el QR estático desde T51; MFA se guarda, aún no se exige). Falta el logo |
| RF-ORG-11 (T26, T39) | Consulta de plan, límites y uso (API y pantalla de ajustes). Los límites se aplican a sedes (T29), miembros (T30, T31) e invitaciones (T27, T33) |
| RF-ORG-01 (T30, T41) | Alta manual y listado de miembros en API y en `/o/:orgId/members`, con enlace para fijar la contraseña |
| RF-ORG-03, RF-ORG-04 (T31, T41) | Cambio de rol, suspensión y baja lógica en API y web, sin dejar la organización sin admin |
| RF-ORG-10 (T32, T41) | Asignación de empleados y administradores a sedes en API y web |
| RF-ORG-02, RF-ORG-07 (T33, T42) | Invitaciones de organización en API y web (invitar, reenviar, revocar, pendientes) |
| RF-PLAT-04 (usuarios, T34), RF-PLAT-05 | Listar, buscar y ver usuarios; bloquear, forzar cambio de contraseña y resetear MFA (API y pantalla, T44) |
| RF-PLAT-07 (T35) | Consulta de la auditoría global con filtros por organización, actor, acción y fechas (API y pantalla, T44) |
| RF-ORG-09 (T29, T40) | Sedes en API y pantalla `/o/:orgId/locations`: listar, crear, editar, desactivar y reactivar, con límite de plan y sin poder desactivar la última activa (las organizaciones nacen sin sede, D22) |
| RNF-SEC-02 (T25, T36) | Aislamiento por organización en las peticiones: contexto de organización y RLS; matriz de autorización y tests de aislamiento sobre todas las rutas registradas |
| RF-PLAT-03 (parcial, T25) | Una organización suspendida o cerrada deja de ser accesible para sus miembros. Falta exportación y purga |
| RF-TKT-07 (T46) | Tipos de ticket en API: nombre, descripción, utilidad, metadatos clave/valor, caducidad por defecto y activación. Falta la pantalla (T57) |

No cubiertos aún: RF-AUTH-07 (passkeys, fase S) y RF-AUTH-09 (borrado de cuenta, T83).

## Ramas (2026-12-12)

- `v0.1.0/release` y `v0.1.0/snapshot` de `api`, `app`, `infra` y `docs` contienen todas las ramas de tarea de T00–T23 (se conservan en el remoto). No hay tags ni cambios en `main`: cerrar la versión `0.1.0` (fusionar en `main`, etiquetar y renombrar `[Unreleased]`) sigue siendo decisión del responsable.
- *Histórico*: `api` y `app` fijaban un tag de contrato desfasado (T01–T03); resuelto de raíz al retirar el contrato (esquemas en `src/contract/` de cada repo).
- La CI de GitHub Actions se eliminó de `api`, `app` e `infra`; las comprobaciones se ejecutan en local. Solo queda `deploy.yml` en `infra`.

## Pendiente por área (siguiente trabajo: fase 2)

El trabajo pendiente está desglosado en tareas en la [guía de implementación](../implementacion/README.md#7-tablero-de-estado).

| Área | Pendiente |
|---|---|
| API | reinvitar al primer admin (D20), exigir `require_mfa` (D13), estadísticas, mensajería, notificaciones + SSE, UUID v7; auth: códigos de recuperación y desactivación de MFA, desbloqueo manual |
| App | Contenido de las pantallas por rol (T57–T63, T68, T69), escáner nativo (Capacitor), push, deep links, PWA, i18n completa, Playwright; auth en móvil (Bearer) |
| Infra | Staging (T70), WAL continuo (pgBackRest), monitorización, despliegue automático de la web; reintroducir CI |
| Legal | Completar marcadores `[TITULAR]`, `[NIF]`... y revisión por asesor |

## Pasos manuales para el responsable (una sola vez)

1. ~~Deploy key de lectura del contrato~~: **ya no hace falta** (ADR-017). Si se creó, borrar el secreto `CONTRACT_DEPLOY_KEY` en `valeQR-api` y `valeQR-app` y la deploy key en `valeQR-contract`.
2. En `valeQR-api`: cuando se reintroduzca la CI, permitir que Actions publique paquetes en GHCR (hoy no hay CI; las imágenes `sha-<commit>` hay que construirlas y subirlas a mano).
3. En `valeQR-infra`: crear el *environment* `production` con reviewers obligatorios y los secretos `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`.
4. Activar protección de rama `main` (PR obligatorio) en los repos de código; permitir el push directo a `release`/`snapshot` (la guía §2.1 lo requiere).
5. Decidir proveedor de VPS/email/almacenamiento y registrar `autoqr.com` (preguntas N2 y N3 de [17](17-riesgos-y-preguntas-abiertas.md)).
6. Completar los datos del titular en [legal/](../legal/) (N1).
7. Generar el par de claves age de backups y guardar la privada fuera del VPS.

## Hallazgos de la implementación (ya reflejados en los documentos)

- `FORCE ROW LEVEL SECURITY` impide que el propietario haga `pg_dump`: las copias se hacen como superusuario del contenedor ([backups](../../valeQR-infra/docs/backups.md)).
- El contrato como dependencia git (tags, `dist/` versionado, deploy key) resultó una fricción y se retiró: esquemas en `src/contract/` de `api` y `app` ([ADR-017](16-decisiones-adr.md), [10](10-repositorios.md)).
- `typescript-eslint` aún no soporta TypeScript 7: se fija TypeScript 5.9 en los repos ([07](07-stack-tecnologico.md)).
- El RPO de 15 min **no se cumple todavía**: solo hay copia lógica diaria (RPO ≤ 24 h) hasta añadir pgBackRest.
- **Por corregir en los repos de código** (esta revisión solo toca `valeQR-docs`): `valeQR-api/docs/dev-and-ci.md` y `valeQR-infra/docs/{deploy,stack}.md` aún describen la CI eliminada (`ci.yml`), y `valeQR-infra/docs/stack.md` dice que el CORS está «pendiente de implementar» (ya existe, `CORS_ORIGINS`).
