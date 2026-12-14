# Fase 2 — Núcleo del producto (T24–T74)

Objetivo: organizaciones, miembros y sedes; tickets, QR y canje; estadísticas; staging. Salida: criterios 1–5 del [BRD](../docs/01-brd.md) en staging. Proceso general en [README.md](README.md).

Todas las tareas de API de esta fase cumplen siempre:
- Rutas `/v1/orgs/{orgId}/...` pasan por el contexto de organización de T25 y por `withTenant`.
- Cada endpoint nuevo tiene tests de **rol** (matriz de [02](../docs/02-usuarios-y-roles.md)) y de **aislamiento** (org A no ve ni toca org B).
- Acciones sensibles → `audit_log`. Límites de plan → `PLAN_LIMIT_REACHED`.
- Skill `new-endpoint` (y `new-migration` si hay cambios de BD).

Todas las tareas de app cumplen siempre: estados de carga, vacío, error y sin conexión; textos en `i18n`; accesibilidad AA; elementos táctiles ≥ 44 px; tests de la pantalla.

---

## Organizaciones, miembros y sedes

### T24 — Contrato: esquemas de miembros, sedes, invitaciones y ajustes (⏸️ absorbida en T25)

> **Tarea retirada**: `valeQR-contract` ya no existe ([ADR-017](../docs/16-decisiones-adr.md)). No hay repo, rama, versión ni tag. Su alcance (los esquemas) se reparte entre las tareas de `api` T25–T35, cada una con «Sí: esquemas X en `src/contract/`»; las tareas de `app` que los consumen copian esos ficheros a su `src/contract/`.

- **Depende de**: T14

---

### T25 — API: contexto de organización y `GET /orgs/{orgId}`

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/contexto-organizacion`
- **Depende de**: T14
- **Requisitos**: RNF-SEC-02, RF-PLAT-03 · **Leer**: `docs/data-and-tenancy.md`, `docs/auth.md` · `valeQR-docs/docs/02-usuarios-y-roles.md`, `06-arquitectura.md` (multi-tenancy)

**Alcance**
- Sí: esquemas de la organización vista por miembro y de membership en `src/contract/`; Plugin/guardia `orgContext(minRole)`: valida `orgId`, membership activa del usuario, rol mínimo (`client < employee < org_admin`), organización `suspended` → `ORG_SUSPENDED` (403), `closed` → 404; expone `request.org` y ejecuta el handler con `withTenant({ orgId, userId })`. **Debe llamar a la guardia `requireTermsAccepted` (T19)** tras validar la sesión y antes del handler: hoy solo la usa `/v1/platform/*`, así que sin esto las rutas de organización no exigirían aceptar los términos. `GET /v1/orgs/{orgId}` (cualquier miembro). `GET /v1/me/memberships`.
- No: ajustes (T26).

**Criterios de aceptación**
- [ ] Tests: no miembro → 404 (no filtra existencia), miembro `removed`/`suspended` → 404/403, org suspendida → `ORG_SUSPENDED`, cada rol accede según mínimo.
- [ ] Nuevo `docs/org-context.md` en el índice.

**Verificación manual**: crear una org y un `org_admin` en BD (o con T28 si ya existe), login y `GET /v1/orgs/<id>`; con otro usuario → 404.

**Changelog**: `Añadido — Contexto de organización por petición y GET /v1/orgs/{orgId} (T25).`

---

### T26 — API: ajustes de organización y plan con uso

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/ajustes-organizacion`
- **Depende de**: T25
- **Requisitos**: RF-ORG-06, RF-ORG-11 · **Leer**: `docs/org-context.md`, `docs/plans.md`

**Alcance**
- Sí: esquemas de ajustes (`PATCH`: nombre, zona horaria, `require_mfa`, `allow_static_qr`, caducidad por defecto) y de plan con uso (`limits`, `usage`) en `src/contract/`; `PATCH /v1/orgs/{orgId}` (`org_admin`; campos en `organizations` y `settings`), `GET /v1/orgs/{orgId}/plan` (plan, límites y uso actual de sedes, empleados y clientes). Auditoría `organization.settings_changed`.
- No: logo (subida de ficheros, aplazado).

**Criterios de aceptación**
- [ ] Zona horaria validada (IANA). Empleado o cliente → `FORBIDDEN_ROLE`.

**Verificación manual**: `PATCH` con `{"timezone":"Atlantic/Canary"}` y comprobar `GET`; `GET /plan` con números coherentes con la BD.
**Changelog**: `Añadido — Ajustes de organización y consulta de plan y uso (T26).`

---

### T27 — API: aceptar invitación de miembro

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/aceptar-invitacion`
- **Depende de**: T25
- **Requisitos**: RF-AUTH-01, RF-AUTH-08, RF-AUD-01 · **Leer**: `docs/auth.md`, `docs/plans.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, ADR-013

**Alcance**
- Sí: esquemas de aceptación de invitación en `src/contract/`; servicio `createInvitation(...)` (token aleatorio, solo hash en BD) usado por T28 y T33. `GET /v1/auth/invitations/{token}` (organización, rol, email enmascarado; rate limit). `POST /v1/auth/invitations/{token}/accept`: sin sesión → crea usuario (nombre, contraseña, aceptación de términos) y membership; con sesión del mismo email → añade membership. Solo invitaciones `kind = member`; las `org_onboarding` responden `INVITATION_INVALID` hasta T28. Comprueba límite del plan. Un solo uso, caducada o revocada → `INVITATION_INVALID` (410). Email del usuario queda verificado al aceptar.
- No: crear invitaciones por HTTP (T28, T33).

**Criterios de aceptación**
- [ ] Tests: nueva cuenta, cuenta existente, email distinto al de la sesión, reutilizada, caducada, revocada, límite de plan, concurrencia (dos aceptaciones simultáneas → una).

**Verificación manual**: generar una invitación con un script de desarrollo documentado (`pnpm dev:invite <orgId> <email> <rol>`), `GET` y `POST accept` con curl, y login con la cuenta creada.
**Changelog**: `Añadido — Aceptación de invitaciones (T27, RF-AUTH-01, RF-AUTH-08).`

> **Hecha** (2026-12-13). Para T28: reutilizar `createInvitation` y resolver antes D16 de [17](../docs/17-riesgos-y-preguntas-abiertas.md). Para T37: copiar `src/contract/auth.ts` y `schemas.ts` de `api` (`email_masked`, sin `account_exists`, `accept_privacy_version`); la pantalla ofrece «ya tengo cuenta» (login y aceptar) y «crear cuenta» (ver D17 y D18).

---

### T28 — API: invitación de organización desde plataforma

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/invitacion-plataforma`
- **Depende de**: T13, T27
- **Requisitos**: RF-PLAT-01, RF-PLAT-02 · **Leer**: `docs/platform-orgs.md`, `docs/email.md`

**Alcance**
- Sí: esquemas de invitación de plataforma (`org_onboarding`) en `src/contract/`; dos caminos, ambos documentados en `docs/platform-orgs.md`:
  1. **Por invitación (RF-PLAT-02)**: migración que añade `invitations.payload jsonb` (plan asignado y nombre sugerido). `POST /v1/platform/org-invitations` (email del futuro admin, `plan`, nombre sugerido opcional) → invitación `org_onboarding` + email. Al aceptarla, **el invitado completa los datos de la organización** (nombre, slug, razón social, NIF) junto con su cuenta; en una transacción se crean la organización con el plan del `payload` y su membership `org_admin`. Amplía el `accept` de T27 para este `kind`.
  2. **Alta manual (RF-PLAT-01)**: `POST /v1/platform/orgs` acepta `admin_email` opcional y crea, además de la org, una invitación `member` con rol `org_admin` (encaja en el `CHECK` existente).
  - `GET /v1/platform/org-invitations` (pendientes, con revocación). Las respuestas incluyen el enlace para compartirlo a mano (R9).
- No: UI (T43).

**Criterios de aceptación**
- [ ] Tests del flujo completo hasta que el nuevo admin hace `GET /v1/orgs/{orgId}`.

**Verificación manual**: crear invitación con curl, abrir el email en Mailpit, aceptar con curl y entrar con el nuevo admin.
**Changelog**: `Añadido — Alta de organizaciones por invitación (T28, RF-PLAT-01, RF-PLAT-02).`

> **Hecha** (2026-12-13). El enlace solo se devuelve al crear la invitación, no en el listado (D19). Para T33: no devolver el enlace (D16, pendiente de confirmación) y filtrar las de `payload.source = platform` según se decida. Para T37: copiar `src/contract/` de `api` (incluido `invitations.ts`); la pantalla debe tratar `kind: org_onboarding` pidiendo `organization` (nombre, slug, razón social, NIF) y los emails enlazan a `/invitacion?token=` (D1), no a `/invite/:token`. Para T43: mostrar el enlace al crear (D19).

---

### T29 — API: sedes

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/sedes`
- **Depende de**: T25
- **Requisitos**: RF-ORG-09, RF-ORG-11 · **Leer**: `docs/org-context.md`, `docs/plans.md`

**Alcance**
- Sí: esquemas de sede en `src/contract/`; `GET /v1/orgs/{orgId}/locations` (cualquier miembro, solo activas salvo `org_admin` con `?include_inactive=true`), `POST` y `PATCH /{id}` (`org_admin`; nombre, dirección, `active`). Límite de plan en alta y reactivación.
- No: asignación (T32).

**Criterios de aceptación**
- [ ] No se puede desactivar la última sede activa (error de validación documentado).

**Verificación manual**: crear sedes hasta el límite del plan `basic` (1) y comprobar `PLAN_LIMIT_REACHED`.
**Changelog**: `Añadido — Gestión de sedes (T29, RF-ORG-09).`

---

### T30 — API: miembros (listado y alta manual)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/miembros-alta`
- **Depende de**: T25, T15
- **Requisitos**: RF-ORG-01, RF-ORG-11 · **Leer**: `docs/org-context.md`, `docs/plans.md` · `valeQR-docs/docs/02-usuarios-y-roles.md` (Q13: qué ve un empleado)

**Alcance**
- Sí: esquemas de miembro (usuario + rol + estado + sedes) y de alta manual en `src/contract/`; `GET /v1/orgs/{orgId}/members?role=&q=&cursor=` (`org_admin` todos; `employee` solo `role=client` con nombre, email y teléfono). `POST /members` (`org_admin`): email existente → añade membership; nuevo → crea usuario sin contraseña y le envía un enlace para fijarla (token de `auth_tokens` con `purpose = password_set`, 7 días, reutilizando el flujo de T15; si `purpose` tiene un `CHECK`, ampliarlo con una migración nueva). Límite de plan.
- No: cambio de rol ni baja (T31).

**Criterios de aceptación**
- [ ] Empleado no ve empleados ni admins; cliente → `FORBIDDEN_ROLE`.
- [ ] Búsqueda por nombre o email, paginada.

**Verificación manual**: alta de un cliente y un empleado con curl; listar como empleado → solo clientes.
**Changelog**: `Añadido — Listado y alta manual de miembros (T30, RF-ORG-01).`

---

### T31 — API: miembros (cambio de rol y baja)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/miembros-rol-baja`
- **Depende de**: T30
- **Requisitos**: RF-ORG-03, RF-ORG-04 · **Leer**: `docs/members.md` (creado en T30)

**Alcance**
- Sí: esquemas de cambio de rol/estado en `src/contract/`; `PATCH /members/{userId}` (rol, estado `active`/`suspended`) y `DELETE /members/{userId}` (baja lógica: `removed`, `removed_at`; revoca acceso a la org). Regla del último admin → `LAST_ADMIN` (409) con bloqueo para evitar carreras. Límites de plan al cambiar de rol (p. ej. cliente → empleado). Auditoría.
- No: borrar usuarios.

**Criterios de aceptación**
- [ ] Test concurrente: dos admins se degradan a la vez → al menos uno queda.
- [ ] Un miembro dado de baja no accede (`404` en la org).

**Verificación manual**: intentar degradar al único admin → 409; cambiar un cliente a empleado y comprobar `GET /v1/me/memberships` de ese usuario.
**Changelog**: `Añadido — Cambio de rol y baja de miembros con regla del último admin (T31).`

---

### T32 — API: asignación de empleados a sedes

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/miembros-sedes`
- **Depende de**: T29, T30
- **Requisitos**: RF-ORG-10, RF-RDM-11 · **Leer**: `docs/members.md`, `docs/redemptions.md`

**Alcance**
- Sí: esquemas de asignación de sedes en `src/contract/`; `PUT /members/{userId}/locations` (`org_admin`; lista completa de sedes activas; solo para `employee` u `org_admin`). Las sedes asignadas aparecen en el miembro y en `GET /v1/me/memberships`.
- No: lógica de canje.

**Criterios de aceptación**
- [ ] Sede de otra organización → error; asignar a un cliente → error.

**Verificación manual**: asignar dos sedes a un empleado y comprobarlo en su `/v1/me/memberships`.
**Changelog**: `Añadido — Asignación de empleados a sedes (T32, RF-ORG-10).`

---

### T33 — API: invitaciones de organización

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/invitaciones-organizacion`
- **Depende de**: T13, T27
- **Requisitos**: RF-ORG-02, RF-ORG-07 · **Leer**: `docs/auth.md`, `docs/email.md`, `docs/members.md`

**Alcance**
- Sí: esquemas de invitación (crear, listar, respuesta) en `src/contract/`; `GET/POST /v1/orgs/{orgId}/invitations` (rol, email, caducidad configurable 1–30 días), `DELETE /{id}` (revocar), `POST /{id}/resend` (nuevo token, invalida el anterior, rate limit). Email por cola. Comprueba límite de plan contando invitaciones pendientes como plazas reservadas (documentar decisión).
- No: UI (T42).

**Criterios de aceptación**
- [ ] Revocada o reenviada → el token anterior da `INVITATION_INVALID`.

**Verificación manual**: invitar un empleado, reenviar, comprobar en Mailpit que el primer enlace ya no vale y el segundo sí.
**Changelog**: `Añadido — Invitaciones de organización (T33, RF-ORG-02, RF-ORG-07).`

---

### T34 — API: usuarios de plataforma

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/plataforma-usuarios`
- **Depende de**: T17b, T25
- **Requisitos**: RF-PLAT-04, RF-PLAT-05 · **Leer**: `docs/platform-orgs.md`, `docs/auth.md`

**Alcance**
- Sí: esquemas de usuario de plataforma y su `PATCH` en `src/contract/`; `GET /v1/platform/users?q=&cursor=` y `GET /{id}` (con memberships), `PATCH /{id}`: bloquear/desbloquear (revoca sesiones), forzar cambio de contraseña (envía enlace de recuperación), resetear MFA. Auditoría de cada acción.
- No: suplantación (fase 5).

**Criterios de aceptación**
- [ ] Usuario bloqueado no puede usar sesiones existentes.

**Verificación manual**: bloquear un usuario con curl y comprobar que su token da 401.
**Changelog**: `Añadido — Gestión de usuarios de plataforma (T34, RF-PLAT-04, RF-PLAT-05).`

---

### T35 — API: auditoría de plataforma

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/plataforma-auditoria`
- **Depende de**: T25
- **Requisitos**: RF-PLAT-07 · **Leer**: `docs/data-and-tenancy.md`, `docs/platform-orgs.md`

**Alcance**
- Sí: esquemas de entrada de auditoría y filtros en `src/contract/`; `GET /v1/platform/audit?org_id=&actor_id=&action=&from=&to=&cursor=`. Sin datos sensibles en la respuesta (revisar qué guarda `audit_log.metadata`).
- No: auditoría por organización (RF-AUD-02, fase S).

**Criterios de aceptación**
- [ ] Filtros combinables y paginación estable.

**Verificación manual**: filtrar por `action=auth.login_failed` tras provocar un fallo de login.
**Changelog**: `Añadido — Consulta de auditoría global (T35, RF-PLAT-07).`

---

### T36 — API: tests automáticos de aislamiento y autorización

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/refactor/tests-aislamiento-autorizacion`
- **Depende de**: T31, T33
- **Requisitos**: RNF-SEC-02, R2 · **Leer**: `docs/data-and-tenancy.md`, `docs/org-context.md` · `valeQR-docs/docs/14-testing-y-calidad.md` (Pruebas críticas)

**Alcance**
- Sí: semilla determinista (2 organizaciones, todos los roles, un usuario multi-org, miembro `removed`, org suspendida). Test que recorre **todas las rutas registradas** con `{orgId}` y comprueba que un usuario de la org A no lee ni escribe en la B. Matriz rol × endpoint declarativa (tabla en el test) para las rutas existentes. Un test falla si se registra una ruta con `{orgId}` que no está en la matriz.
- No: cambiar código de producción salvo bugs que aparezcan (cada bug, su línea en el changelog `Corregido`).

**Criterios de aceptación**
- [ ] Añadir una ruta nueva sin declararla en la matriz rompe el test.

**Verificación manual**: `pnpm test test/isolation` y revisar la matriz.
**Changelog**: `Añadido — Tests automáticos de aislamiento y matriz de autorización (T36).`

---

### T37 — App: aceptar invitación

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/aceptar-invitacion-ui`
- **Depende de**: T09, T27
- **Requisitos**: RF-AUTH-01, RF-AUTH-08, RF-AUTH-10 · **Leer**: `docs/auth.md`, `docs/routing.md`

**Alcance**
- Sí: esquemas copiados de `valeQR-api/src/contract/` a `src/contract/` (ficheros idénticos). Ruta pública `/invite/:token`: muestra organización y rol; si no hay sesión, formulario (nombre, contraseña, términos) o «ya tengo cuenta» (login y vuelta); si hay sesión con otro email, aviso. Errores `INVITATION_INVALID` claros.
- No: deep links móviles (T93).

**Verificación manual**: con una invitación generada (T27/T33), abrir el enlace de Mailpit en el navegador y completar el alta.
**Changelog**: `Añadido — Pantalla de aceptación de invitación (T37).`

> **Hecha** (2026-12-14). La ruta es `/invitacion?token=` (la que enlazan los emails, D1), **no** `/invite/:token`. `src/contract/` de `app` copiado entero de `api`. Para T42/T43: las pantallas de aceptación ya existen; `slugify` está en `src/lib/slug.ts`.

---

### T38 — App: selector de organización y layout por rol

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/selector-organizacion`
- **Depende de**: T09, T25
- **Requisitos**: RF-PLT-01 · **Leer**: `docs/dashboard.md`, `docs/shell-and-platform.md`, `docs/routing.md` · `valeQR-docs/docs/12-diseno-y-marca.md`

**Alcance**
- Sí: rutas `/o/:orgId/...`; selector de organización en el header (con rol en cada una) a partir de `/v1/me/memberships`; recordar la última; sin memberships → pantalla vacía explicativa. Navegación por rol en `nav.ts` (cliente: Mis tickets; empleado: + Escanear, Canjes; admin: + Miembros, Sedes, Tickets, Estadísticas, Ajustes) con pantallas «próximamente». `platform_admin` mantiene su dashboard.
- No: contenido de las secciones.

**Verificación manual**: un usuario con dos memberships cambia de organización y ve un menú distinto por rol.
**Changelog**: `Añadido — Selector de organización y navegación por rol (T38).`

---

### T39 — App: ajustes de organización y plan

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/ajustes-organizacion-ui`
- **Depende de**: T38, T26
- **Requisitos**: RF-ORG-06, RF-ORG-11 · **Leer**: `docs/dashboard.md`

**Alcance**
- Sí: `/o/:orgId/settings` (formulario de ajustes) y tarjeta de plan con barras de uso (sedes, empleados, clientes). Los valores actuales vienen en `settings` de `GET /v1/orgs/{orgId}`; copiar de `api` `orgs.ts` y `plans.ts`.
**Verificación manual**: cambiar la zona horaria y ver el uso del plan.
**Changelog**: `Añadido — Ajustes de organización y uso del plan (T39).`

---

### T40 — App: sedes

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/sedes-ui`
- **Depende de**: T38, T29
- **Requisitos**: RF-ORG-09

**Alcance**
- Sí: `/o/:orgId/locations`: lista, crear, editar, desactivar/reactivar con confirmación; `PLAN_LIMIT_REACHED` explicado.
**Verificación manual**: crear y desactivar sedes desde la web.
**Changelog**: `Añadido — Gestión de sedes (T40).`

---

### T41 — App: miembros

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/miembros-ui`
- **Depende de**: T38, T31, T32
- **Requisitos**: RF-ORG-01, 03, 04, 10

**Alcance**
- Sí: `/o/:orgId/members`: tabla con filtros por rol y búsqueda, paginación; alta manual; detalle con cambio de rol, suspender, baja (confirmación) y sedes asignadas (empleados). Mensajes para `LAST_ADMIN` y `PLAN_LIMIT_REACHED`.
- No: invitaciones (T42).
**Verificación manual**: alta de un cliente, pasarlo a empleado, asignarle sede y darlo de baja.
**Changelog**: `Añadido — Gestión de miembros (T41).`

---

### T42 — App: invitaciones de organización

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/invitaciones-ui`
- **Depende de**: T41, T33
- **Requisitos**: RF-ORG-02, RF-ORG-07

**Alcance**
- Sí: pestaña «Invitaciones» en miembros: invitar (email, rol, caducidad), lista de pendientes, reenviar, revocar, copiar enlace.
**Verificación manual**: invitar un empleado, aceptar en otra ventana privada (T37) y verlo en la lista de miembros.
**Changelog**: `Añadido — Invitaciones desde la web (T42).`

> **Hecha** (2026-12-14). **Sin «copiar enlace»**: la API no devuelve el enlace (D24). Las caducadas también se listan y se pueden reenviar; reenviar fija la caducidad en 7 días (D35).

---

### T43 — App: plataforma — invitar organización

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/plataforma-invitar-org-ui`
- **Depende de**: T28 (y T09)
- **Requisitos**: RF-PLAT-01, RF-PLAT-02 · **Leer**: `docs/dashboard.md`

**Alcance**
- Sí: en Organizaciones, «Invitar organización» (email del admin + datos) y campo opcional de email del primer admin al crear manualmente; lista de invitaciones de plataforma con enlace copiable.
**Verificación manual**: invitar una autoescuela y completar el alta con el enlace.
**Changelog**: `Añadido — Invitación de organizaciones desde el dashboard de plataforma (T43).`

> **Hecha** (2026-12-14). La lista de pendientes **no** lleva enlace copiable (D19: la API solo lo devuelve al crear); se copia al crear la invitación o el alta manual con `admin_email`, y en la lista solo se revoca. Para T44: `PlatformDashboard` tiene `active="organizations"` fijo; habrá que derivarlo de la ruta al añadir secciones.

---

### T44 — App: plataforma — usuarios y auditoría

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/plataforma-usuarios-ui`
- **Depende de**: T34, T35
- **Requisitos**: RF-PLAT-04, 05, 07

**Alcance**
- Sí: secciones «Usuarios» (búsqueda, detalle con memberships, bloquear, forzar cambio, reset MFA) y «Auditoría» (filtros, tabla paginada). Manejo de `AUTH_MFA_REQUIRED` por MFA no reciente: **incluye la UI de re-verificación MFA** (pedir un código TOTP y llamar a `POST /v1/auth/mfa/reverify`, que la API ya ofrece desde T23, sin cerrar la sesión); hasta entonces la web lleva a iniciar sesión de nuevo.
**Verificación manual**: bloquear y desbloquear un usuario; filtrar la auditoría por esa acción.
**Changelog**: `Añadido — Usuarios y auditoría en el dashboard de plataforma (T44).`

> **Hecha** (2026-12-14). La re-verificación es global: el cliente de API de `app` (`setMfaHandler`) pide el código y repite la petición en cualquier ruta `/v1/platform/*`; las pantallas de plataforma nuevas no tienen que hacer nada (salvo `retry: false` en sus consultas). Las acciones de auditoría nuevas se añaden a las sugerencias de `AuditScreen.tsx`.

---

## Tickets, QR y canje

### T45 — Contrato: esquemas de tickets, tipos, QR y canje (⏸️ absorbida en T46)

> **Tarea retirada**: `valeQR-contract` ya no existe ([ADR-017](../docs/16-decisiones-adr.md)). No hay repo, rama, versión ni tag. Su alcance (los esquemas) se reparte entre las tareas de `api` T46–T54, cada una con «Sí: esquemas X en `src/contract/`»; las tareas de `app` que los consumen copian esos ficheros a su `src/contract/`.

- **Depende de**: T24

---

### T46 — API: tipos de ticket

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/tipos-ticket`
- **Depende de**: T25
- **Requisitos**: RF-TKT-07, RF-TKT-13 · **Leer**: `docs/org-context.md`, `docs/data-and-tenancy.md`

**Alcance**
- Sí: esquemas de tipo de ticket (respuesta, alta, edición, `metadata` clave/valor con límites) en `src/contract/`; `GET /ticket-types` (cualquier miembro), `POST` y `PATCH /{id}` (`org_admin`; nombre, descripción, utilidad, metadatos, caducidad por defecto en días opcional, `active`).
- No: emisión.
**Verificación manual**: crear «Clase práctica» con metadato `duracion=45min` y listarlo como cliente.
**Changelog**: `Añadido — Tipos de ticket (T46, RF-TKT-07).`

---

### T47 — API: emisión de tickets

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/emision-tickets`
- **Depende de**: T46
- **Requisitos**: RF-TKT-01, 03, 08, 13, RF-AUD-01 · **Leer**: `docs/redemptions.md` (patrón de idempotencia), `docs/data-and-tenancy.md` · `valeQR-docs/docs/08-api.md` (Idempotencia)

**Alcance**
- Sí: esquemas de ticket (respuesta para titular y para admin), emisión y respuesta de lote en `src/contract/`; `POST /tickets` (`org_admin`; `client_ids[]` ≤ 100, `ticket_type_id`, `quantity` ≤ 100 por cliente, `expires_at?` o caducidad por defecto del tipo, `note`; resolver antes la precedencia con `default_expiry_days` de la organización, [D15](../docs/17-riesgos-y-preguntas-abiertas.md)) con `Idempotency-Key` obligatoria (tabla `idempotency_keys`). Todo en una transacción: `tickets`, `ticket_events` (`granted`), auditoría. Solo a miembros con rol `client` activos.
- No: notificación al cliente (T78).

**Criterios de aceptación**
- [ ] Reintento con la misma clave → misma respuesta, sin duplicados (también concurrente).
- [ ] Cliente de otra org o dado de baja → error y nada creado.
**Verificación manual**: emitir 5 tickets a 2 clientes con curl, repetir con la misma `Idempotency-Key` y comprobar en BD que hay 10.
**Changelog**: `Añadido — Emisión de tickets individual y en lote, idempotente (T47, RF-TKT-01).`

> **Hecha** (2026-12-14). Contrato en `src/contract/tickets.ts` (`issueTicketsRequestSchema` salió de `schemas.ts`), ver `api/docs/tickets.md`. Para T48: `ticketSchema` (titular, sin `note`) y `adminTicketSchema` ya están definidos; el estado `expired` hay que calcularlo al leer. Para T52: `src/lib/idempotency.ts` es reutilizable. Para T58: copiar los esquemas a `app` (incluido `idempotencyKeySchema` de `schemas.ts`), una `Idempotency-Key` por envío reutilizada solo al reintentar; los clientes se eligen con `GET …/members?role=client` (filtrando los suspendidos) y el tipo con `GET …/ticket-types`. Ese listado no indica si la cuenta está bloqueada: la emisión falla entera y `detail` enumera los ids no válidos, que la pantalla debe señalar. Copiar `src/contract/` entero (`tickets.ts` importa de `schemas.ts`) hasta que `diff -r` salga vacío.

---

### T48 — API: consulta y anulación de tickets

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/consulta-anulacion-tickets`
- **Depende de**: T47
- **Requisitos**: RF-TKT-02, 04, 05 · **Leer**: `docs/tickets.md` (creado en T47)

**Alcance**
- Sí: esquemas de filtros de listado y de anulación en `src/contract/`; `GET /tickets?client_id=&status=&type_id=&cursor=` (`org_admin` todos; cliente y empleado solo los suyos como titular), `GET /tickets/{id}` (titular o admin), `POST /tickets/{id}/void` (`org_admin`, motivo obligatorio, solo `active`; `ticket_events` + auditoría). Estado `expired` calculado si `expires_at` pasó aunque el job no haya corrido.
**Verificación manual**: anular un ticket con motivo; como cliente, ver solo los propios.
**Changelog**: `Añadido — Consulta y anulación de tickets (T48, RF-TKT-04, RF-TKT-05).`

> **Hecha** (2026-12-14). Ver `api/docs/tickets.md` (consultas y anulación en `src/modules/tickets/queries.ts`). Para T49: vencido es `expires_at <= now()`, igual que en la consulta y el canje; el job debe tocar solo `status = 'active'`. Para T50: emitir QR solo de tickets efectivamente activos (no basta la columna `status`); en la matriz de autorización, las rutas «del titular» usan `holderOnly`. Para T59/T60: copiar `src/contract/` (`tickets.ts` y `schemas.ts`); el `org_admin` recibe `adminTicketPageSchema` y el resto `ticketPageSchema`, así que «mis tickets» de un `org_admin` pide `?client_id=‹propio›`. El motivo de anulación no se devuelve.

---

### T49 — API: job de caducidad

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/caducidad-tickets`
- **Depende de**: T11, T47
- **Requisitos**: RF-TKT-02, RF-TKT-13 · **Leer**: `docs/worker.md`, `docs/tickets.md`

**Alcance**
- Sí: job programado (cada 15 min) que pasa a `expired` los tickets activos con `expires_at` vencido, por lotes, con `ticket_events` (`expired`). Idempotente y seguro frente a un canje simultáneo (no caduca un ticket recién canjeado).
**Verificación manual**: emitir un ticket con caducidad en 1 minuto, esperar y lanzar el job a mano (comando documentado) → `expired`.
**Changelog**: `Añadido — Caducidad automática de tickets (T49).`

> **Hecha** (2026-12-14). Ver `api/docs/tickets.md` (Caducidad) y `api/docs/worker.md` (jobs periódicos: `cron` en `defineJob`; los jobs que tocan datos reciben `pool`). La columna `status` puede ir hasta 15 min por detrás de `expires_at`: se sigue comprobando la fecha. Comando manual: `pnpm job:enqueue tickets.expire`.

---

### T50 — API: firma de QR y QR dinámico

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/qr-dinamico`
- **Depende de**: T48
- **Requisitos**: RF-TKT-06 · **Leer**: `docs/redemptions.md`, `src/contract/qr.ts` (Formato de QR) · `valeQR-docs/docs/06-arquitectura.md` (QR), ADR-007

**Alcance**
- Sí: esquema de respuesta de QR dinámico (`token`, `expires_at`) en `src/contract/` (sin cambiar el formato de QR existente; si hace falta, ADR); `src/modules/qr/`: firma y verificación HMAC-SHA256 con `kid` (claves en `QR_SIGNING_KEYS` = `kid:base64,...`, la primera firma, todas verifican), comparación en tiempo constante, formato del contrato. `POST /tickets/{id}/qr` (solo titular, ticket activo) → token de 90 s con nonce.
- No: estático (T51), canje (T52).
**Criterios de aceptación**
- [ ] Tests: firma válida, manipulada, `kid` desconocido, caducado, rotación (token firmado con clave antigua aún válida).
**Verificación manual**: como cliente, pedir el QR de un ticket y decodificar el token (sin datos personales).
**Changelog**: `Añadido — Firma de QR y QR dinámico de 90 s (T50, RF-TKT-06).`

> **Hecha** (2026-12-14). Ver `api/docs/qr.md`. Para T51: reutilizar `seal`/`verifyQr` de `src/modules/qr/signer.ts` (el `kid` va dentro de la firma; `verifyQr` ya comprueba la firma de `v1s`). Para T52: `verifyQr` no consulta la BD (estado, organización y `static_qr_version` son del canje). Para T55: el PDF usa las mismas claves. Para T56: `QR_SIGNING_KEYS` es obligatoria en producción para `api` **y** `worker`. Para T61: copiar `src/contract/qr.ts` (`dynamicQrResponseSchema`).

---

### T51 — API: QR estático y regeneración

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/qr-estatico`
- **Depende de**: T50
- **Requisitos**: RF-TKT-11, RF-TKT-12, N5, N6 · **Leer**: `docs/qr.md` (creado en T50)

**Alcance**
- Sí: esquemas de QR estático en `src/contract/`; `GET /tickets/{id}/static-qr` (titular o admin; respeta `allow_static_qr` de la org) y `POST /tickets/{id}/static-qr/regenerate` (titular o admin; incrementa `static_qr_version`, `ticket_events` `static_qr_regenerated`, auditoría).
**Verificación manual**: obtener el estático, regenerar y comprobar que la versión del token cambia.
**Changelog**: `Añadido — QR estático y regeneración (T51, RF-TKT-11, RF-TKT-12).`

> **Hecha** (2026-12-14). Ver `api/docs/qr.md`. Para T52: el preview y el canje deben rechazar con `QR_STATIC_REVOKED` un token `v1s` con versión distinta de `static_qr_version` **o** si la organización tiene `allow_static_qr = false`. Para T55: `getStaticQr` (`src/modules/qr/service.ts`) ya comprueba titular o admin, ajuste y estado. Para T61: copiar `src/contract/qr.ts` (`staticQrResponseSchema`, `STATIC_QR_MAX_VERSION`); `QR_STATIC_REVOKED` en estas rutas significa que la organización no permite el impreso.

---

### T52 — API: endpoints de canje

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/canje-endpoints`
- **Depende de**: T51
- **Requisitos**: RF-RDM-02..05, 09..11 · **Leer**: `docs/redemptions.md`, `docs/qr.md` · `valeQR-docs/docs/14-testing-y-calidad.md` (Canje)

**Alcance**
- Sí: esquemas de preview de canje (cliente: nombre, email, teléfono; tipo; saldo restante; sedes elegibles) y de canje (respuesta, `replayed`) en `src/contract/`; `POST /redemptions/preview` (`employee`; acepta QR dinámico o estático; verifica firma, caducidad, versión estática → `QR_STATIC_REVOKED`, organización → `TICKET_WRONG_ORG`, estado; devuelve datos del cliente, tipo, saldo restante y sedes elegibles). `POST /redemptions` (`Idempotency-Key`, `qr`, `location_id`; sede por defecto si el empleado solo tiene una y la org una; reutiliza `redeemTicket`; registra `qr_kind` y dispositivo). Rate limit específico.
- No: notificación al cliente (T77).
**Criterios de aceptación**
- [ ] Un mismo ticket con QR dinámico y estático → solo un canje.
- [ ] Todos los rechazos de la sección Canje de [14](../docs/14-testing-y-calidad.md) con su `code`.
**Verificación manual**: cliente pide QR (T50), empleado hace preview y canje con curl; repetir canje → `TICKET_ALREADY_REDEEMED`; repetir con la misma clave → `replayed: true`.
**Changelog**: `Añadido — Endpoints de previsualización y canje (T52, RF-RDM-02).`

> **Hecha** (2026-12-14). Ver `api/docs/redemptions.md`. El cuerpo es `{ token, location_id? }` (no `qr`). Para T53: `location_id` puede ser nulo (un filtro por sede no verá esos canjes); devolver `qr_kind` y `device_id`. Para T54: tras revertir, repetir la `Idempotency-Key` antigua sigue devolviendo el canje revertido, así que volver a canjear exige una clave nueva; `static_qr_version` no cambia, así que el impreso vuelve a valer. Para T62: copiar `src/contract/` (`redemptions.ts`, `schemas.ts`, `qr.ts`, `tickets.ts`, `index.ts`) hasta que `diff -r` salga vacío; elegir sede con `location_required` y `locations` (si es obligatoria y la lista está vacía, avisar de que el admin debe asignarle una); una clave por confirmación, reutilizada solo al reintentar; un texto que no sea un QR responde `QR_INVALID`. Para T65–T67: las estadísticas por sede deben contemplar canjes sin sede. Para T77: publicar el evento tras el `COMMIT` del canje (y no en las repeticiones, `replayed`).

---

### T53 — API: listado de canjes

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/listado-canjes`
- **Depende de**: T52
- **Requisitos**: RF-RDM-05, RF-STAT-01, 02 · **Leer**: `docs/redemptions.md`

**Alcance**
- Sí: esquema de listado de canjes en `src/contract/`; `GET /redemptions?employee_id=&client_id=&location_id=&from=&to=&cursor=` (admin todos; empleado los que hizo; cliente los suyos). Incluye reversión si existe.
**Verificación manual**: listar como cada rol.
**Changelog**: `Añadido — Listado de canjes por rol (T53).`

> **Hecha** (2026-12-14). Ver `api/docs/redemptions.md` (consulta en `src/modules/redemptions/queries.ts`). Para T54: el listado ya marca la reversión con `reversal { reverted_at }` leyendo `redemption_reversals`; tras revertir y volver a canjear, el ticket aparece en dos canjes. Para T63: copiar `src/contract/` (`redemptions.ts`, `schemas.ts`, `platform-audit.ts`) hasta que `diff -r` salga vacío; `employee` y `org_admin` reciben `staffRedemptionPageSchema` y el `client` `redemptionPageSchema` (sin empleado ni dispositivo); `from` inclusivo y `to` exclusivo, así que un rango de días envía como `to` el día siguiente a las 00:00; filtrar por sede oculta los canjes sin sede. Para T65–T67: los revertidos salen aquí marcados y las estadísticas deben excluirlos; `dateFilterSchema` está en `schemas.ts`.

---

### T54 — API: reversión de canje

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/reversion-canje`
- **Depende de**: T52, T23
- **Requisitos**: RF-PLAT-06, RF-AUD-01, ADR-008 · **Leer**: `docs/redemptions.md`, `docs/data-and-tenancy.md`

**Alcance**
- Sí: esquema de reversión en `src/contract/`; `POST /v1/platform/redemptions/{id}/reverse` (motivo obligatorio, MFA reciente): inserta `redemption_reversals`, ticket a `active` (o `expired` si caducó), `ticket_events` (`redemption_reverted`), auditoría. Un canje solo se revierte una vez. Nada se modifica ni borra en tablas append-only.
**Criterios de aceptación**
- [ ] Test de la sección Reversión de [14](../docs/14-testing-y-calidad.md).
**Verificación manual**: revertir un canje y volver a canjear el ticket.
**Changelog**: `Añadido — Reversión de canjes por la plataforma (T54, RF-PLAT-06).`

---

### T55 — API: PDF imprimible

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/pdf-ticket`
- **Depende de**: T51
- **Requisitos**: RF-TKT-10 · **Leer**: `docs/qr.md` · `valeQR-docs/docs/12-diseno-y-marca.md`

**Alcance**
- Sí: `GET /tickets/{id}/pdf` (titular o admin): A4/A6 con nombre de la org, tipo, titular, caducidad, QR estático y código corto. Librerías de PDF y de QR justificadas (tamaño, mantenimiento, licencia). Respuesta `application/pdf`, `Cache-Control: no-store`.
**Verificación manual**: descargar el PDF con curl, abrirlo y escanear el QR con el móvil (debe leerse el token estático).
**Changelog**: `Añadido — PDF imprimible del ticket (T55, RF-TKT-10).`

> **Hecha** (2026-12-14). Ver `api/docs/qr.md`. Para T61: `GET …/tickets/{id}/pdf?format=a4|a6` (cookie o Bearer; descargar como blob), con los mismos errores que `static-qr` en `application/problem+json`; copiar `src/contract/tickets.ts` (`TICKET_PDF_FORMATS`). El nombre del fichero va en `Content-Disposition`, que CORS no expone a otro origen: en ese caso la app pone el suyo. Falta probar el escaneo de una hoja impresa con un móvil.

---

### T56 — Infra: claves de firma de QR

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/claves-qr`
- **Depende de**: T50
- **Leer**: `docs/secrets.md`

**Alcance**
- Sí: `QR_SIGNING_KEYS` en los `*.env.example`, en el `environment` de `api` y `worker` de `compose/docker-compose.yml` (sin ella no arrancan en producción; formato `kid:base64,...`) y en la plantilla de secretos cifrados; runbook de rotación (añadir clave nueva al principio, desplegar, retirar la antigua tras la vida máxima del estático) en `docs/secrets.md`.
**Verificación manual**: revisar el runbook.
**Changelog**: `Añadido — Gestión y rotación de claves de firma de QR (T56).`

> **Hecha** (2026-12-14). Ver `infra/docs/secrets.md`. La «plantilla de secretos cifrados» es `compose/prod.env.example`. Para T70: staging usa `MFA_ENCRYPTION_KEY` y `QR_SIGNING_KEYS` propias, y su Compose debe pasarlas a `api` y `worker`. Antes del primer despliegue real hay que resolver que la web (`APP_DOMAIN`) y la API (`API_DOMAIN`) son orígenes distintos (D de [17](../docs/17-riesgos-y-preguntas-abiertas.md)).

---

### T57 — App: tipos de ticket

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/tipos-ticket-ui`
- **Depende de**: T38, T46
- **Requisitos**: RF-TKT-07

**Alcance**
- Sí: esquemas copiados de `valeQR-api/src/contract/` a `src/contract/` (ficheros idénticos). `/o/:orgId/ticket-types`: lista, crear, editar, metadatos clave/valor, activar/desactivar.
**Verificación manual**: crear un tipo con dos metadatos.
**Changelog**: `Añadido — Tipos de ticket (T57).`

> **Hecha** (2026-12-14). Ver `app/docs/ticket-types.md`. Para T58: `src/contract/` de `app` es copia exacta de `api` a esta fecha (incluye `tickets.ts` e `idempotencyKeySchema`). `useTicketTypes(api, orgId)` (`features/ticket-types/api.ts`, clave `['org', orgId, 'ticket-types']`) es una consulta infinita (50 por página) **con inactivos**: el selector de emisión debe filtrar `active` y cargar el resto de páginas, o pedir su propia lista sin `include_inactive` (con otra clave).

---

### T58 — App: emisión de tickets

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/emision-ui`
- **Depende de**: T57, T47
- **Requisitos**: RF-TKT-01, 03, 08

**Alcance**
- Sí: diálogo «Emitir tickets» (selección de uno o varios clientes con búsqueda, tipo, cantidad, caducidad opcional, nota). Genera `Idempotency-Key` por envío y la reutiliza en reintentos. Accesible desde miembros y desde tickets.
**Verificación manual**: emitir 3 tickets a 2 clientes; cortar la red a mitad (DevTools offline) y reintentar → no se duplican.
**Changelog**: `Añadido — Emisión de tickets (T58).`

> **Hecha** (2026-12-14). Ver `app/docs/ticket-issuance.md`. Para T59: la sección `orgTickets` ya está registrada (`features/tickets/TicketsScreen.tsx`, con el botón de emitir); sustituir el texto de «próximamente» (`t.tickets.listSoon`) por el listado. La emisión invalida `['org', orgId, 'tickets']`.

---

### T59 — App: tickets de la organización

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/tickets-organizacion-ui`
- **Depende de**: T58, T48
- **Requisitos**: RF-TKT-02, 04

**Alcance**
- Sí: `/o/:orgId/tickets`: tabla con filtros (cliente, estado, tipo), detalle con historial de eventos y anulación con motivo.
**Verificación manual**: filtrar por cliente y anular un ticket.
**Changelog**: `Añadido — Gestión de tickets de la organización (T59).`

> **Hecha** (2026-12-14). Listado, filtros, detalle con historial de eventos y anulación (`app/docs/org-tickets.md`, `api/docs/tickets.md`); el historial no muestra motivos (D73). Para T60: los textos de estado están en `t.tickets.statuses`, `formatDateTime` en `features/tickets/format.ts`, las lecturas cuelgan de `['org', orgId, 'tickets']`; un `org_admin` pide `?client_id=‹propio›`. `tickets/mine` sigue resolviéndose por la ruta genérica (no hay `tickets/$ticketId`).

---

### T60 — App: mis tickets (cliente)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mis-tickets`
- **Depende de**: T38, T48
- **Requisitos**: RF-TKT-05 · **Leer**: `valeQR-docs/docs/12-diseno-y-marca.md` (pantallas de cliente)

**Alcance**
- Sí: `/o/:orgId/tickets/mine`: saldo destacado, pestañas activos/canjeados/caducados/anulados, detalle.
**Verificación manual**: como cliente con tickets en varios estados.
**Changelog**: `Añadido — Mis tickets (T60, RF-TKT-05).`

> **Hecha** (2026-12-14). Ver `app/docs/my-tickets.md`. Para T61: el detalle es `/o/:orgId/tickets/mine/:ticketId` (`features/tickets/MyTicketScreen.tsx`, componente `Detail`; ahí van el QR y el PDF, solo si `status === 'active'`), la ruta está en `router.tsx` (`myTicketRoute`; una pantalla de QR puede ser hija suya, y `activeSection` mantiene marcado el menú). Lecturas en `features/tickets/mineApi.ts`, claves `['org', orgId, 'tickets', 'mine', userId, …]`; `useHolder()` da `api`, `orgId`, `userId` y rol. Para un `org_admin`, el detalle ya descarta los tickets de otro: no saltarse `useMyTicket`. Copiar `src/contract/qr.ts` de `api` si ha cambiado.

---

### T61 — App: QR del cliente y PDF

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/qr-cliente`
- **Depende de**: T60, T51, T55
- **Requisitos**: RF-TKT-06, 10..12

**Alcance**
- Sí: pantalla de QR a pantalla completa (brillo y contraste altos), renovación automática antes de los 90 s con cuenta atrás; pestaña «Impreso»: descargar PDF y regenerar QR estático (confirmación explicando que invalida los impresos). Librería de QR justificada (compartir con T21 si ya existe).
- No: actualización instantánea tras canje (SSE, T84).
**Verificación manual**: mostrar el QR, escanearlo con la pantalla del empleado (T62) o con curl de preview.
**Changelog**: `Añadido — QR dinámico, QR estático y PDF para el cliente (T61).`

> **Hecha** (2026-12-14). Ver `app/docs/client-qr.md`. Para T62: falta escanear con cámara real el QR de pantalla y la hoja impresa; para probar el preview basta el token del QR (el cuerpo es `{ "token" }`). El QR se dibuja con `components/QrSvg.tsx`. Para T84: al recibir el canje, invalidar `['org', orgId, 'tickets']` (el detalle pasa a «Canjeado» y la pantalla del QR se cierra sola).

---

### T62 — App: escáner web y confirmación

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/escaner-web`
- **Depende de**: T38, T52
- **Requisitos**: RF-RDM-01..04, 10, 11 · **Leer**: `docs/shell-and-platform.md` (`platform/scanner.ts`) · `valeQR-docs/docs/12-diseno-y-marca.md` (flujo del empleado)

**Alcance**
- Sí: implementación web de `platform/scanner` (cámara del navegador; `BarcodeDetector` con alternativa en librería justificada). Flujo ≤ 3 toques: escanear → preview (cliente, tipo, saldo) → elegir sede si hace falta → confirmar → resultado verde/rojo con motivo. `Idempotency-Key` por intento de confirmación. Entrada manual del token para pruebas en escritorio (solo desarrollo).
- No: escáner nativo (T90).
**Verificación manual**: móvil en la misma red abriendo la web (`pnpm dev --host`) como empleado; escanear el QR mostrado por un cliente en el ordenador. Probar también QR ya usado y PDF impreso.
**Changelog**: `Añadido — Escáner web con previsualización y confirmación (T62, RF-RDM-01).`

> **Hecha** (2026-12-14). Ver `app/docs/scanner.md`. **Sin probar con cámara real ni móvil**: la verificación usó una cámara simulada en Chrome de escritorio. La cámara exige HTTPS o `localhost`, así que abrir `pnpm dev --host` por la IP de la red local no sirve: usar HTTPS o `adb reverse`. Para T63: el canje ya invalida `['org', orgId, 'redemptions']`; la carpeta es `features/redemptions/`. Para T72: el token se puede inyectar en «Contenido del QR (solo desarrollo)», que no existe en el build de producción. Para T90: implementar `Scanner.scan({ video, signal })` (`platform/scanner.ts`; el nativo ignora `video`) y registrarlo con `setScanner`.

---

### T63 — App: historial de canjes

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/historial-canjes`
- **Depende de**: T62, T53
- **Requisitos**: RF-RDM-05, RF-STAT-01, 02

**Alcance**
- Sí: `/o/:orgId/redemptions`: lista paginada por rol con filtros (fechas, cliente, empleado, sede según rol); marca de canjes revertidos.
**Verificación manual**: ver el historial como empleado (solo propios) y como admin (todos).
**Changelog**: `Añadido — Historial de canjes (T63).`

> **Hecha** (2026-12-14). Ver `app/docs/redemption-history.md`. El cliente también tiene la sección «Canjes». Para T68: la lista está en `features/redemptions/HistoryScreen.tsx`; las estadísticas deben excluir los revertidos, que aquí salen marcados. Para T72: el historial se lee como lista «Canjes».

---

## Estadísticas

### T64 — Contrato: esquemas de estadísticas (⏸️ absorbida en T65)

> **Tarea retirada**: `valeQR-contract` ya no existe ([ADR-017](../docs/16-decisiones-adr.md)). No hay repo, rama, versión ni tag. Su alcance (los esquemas) se reparte entre las tareas de `api` T65–T67, cada una con «Sí: esquemas X en `src/contract/`»; las tareas de `app` que los consumen copian esos ficheros a su `src/contract/`.

- **Depende de**: T45

---

### T65 — API: estadísticas de cliente y empleado

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/stats-cliente-empleado`
- **Depende de**: T53
- **Requisitos**: RF-STAT-01, RF-STAT-02 · **Leer**: `docs/redemptions.md`, `docs/tickets.md` · `valeQR-docs/docs/14-testing-y-calidad.md` (Estadísticas)

**Alcance**
- Sí: filtros comunes (`from`, `to`, `granularity` día/semana/mes, `location_id`, `employee_id`, `client_id`, `ticket_type_id`) y respuestas de `stats/me` y `stats/employee` en `src/contract/`; `GET /stats/me` y `GET /stats/employee` (empleado propias; admin con `?employee_id=`). Agregación en SQL con la **zona horaria de la organización** (`date_trunc` en `timezone`). Excluye canjes revertidos.
**Criterios de aceptación**
- [ ] Tests con datos conocidos, rango vacío y cambio de hora (último domingo de marzo/octubre).
**Verificación manual**: comparar los números con consultas SQL hechas a mano.
**Changelog**: `Añadido — Estadísticas de cliente y empleado (T65).`

> **Hecha** (2026-12-14). Ver `api/docs/stats.md`. Para T66 y T67: reutilizar `statsQuerySchema` (`src/contract/stats.ts`), la exclusión de revertidos y el `date_trunc` con la zona de `src/modules/stats/queries.ts`; contar canjes (un ticket puede tener varios) y contemplar los que no tienen sede. Para T68: copiar `src/contract/` (`stats.ts`, `index.ts`) hasta que `diff -r` salga vacío; la serie omite los periodos sin canjes (rellenar huecos en pantalla) y `period` es una fecha local, sin hora: no convertirla con `new Date()`; `/stats/me` rechaza `employee_id`.

---

### T66 — API: estadísticas de organización (resumen)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/stats-resumen`
- **Depende de**: T65
- **Requisitos**: RF-STAT-03, RF-STAT-06

**Alcance**
- Sí: esquema de respuesta de `stats/overview` en `src/contract/`; `GET /stats/overview`: emitidos vs canjeados vs caducados vs anulados por periodo, con todos los filtros. Índices nuevos solo si se justifican con `EXPLAIN`.
**Verificación manual**: semilla con datos de 3 meses y revisión de la serie.
**Changelog**: `Añadido — Resumen temporal de la organización (T66, RF-STAT-03).`

> **Hecha** (2026-12-14). Ver `api/docs/stats.md`. Para T69: copiar `src/contract/stats.ts` (`orgOverviewStatsSchema`); la serie omite los periodos sin movimientos (rellenar huecos en pantalla); con filtro de sede o empleado solo cambia `redeemed` (indicarlo en la pantalla, D84). Para T67: la condición de canje vigente (`NOT_REVERTED`) está en `src/modules/stats/queries.ts`.

---

### T67 — API: estadísticas de organización (clientes y empleados)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/stats-rankings`
- **Depende de**: T65
- **Requisitos**: RF-STAT-04, RF-STAT-05

**Alcance**
- Sí: esquemas de `stats/clients` y `stats/employees` (rankings) en `src/contract/`; `GET /stats/clients` (saldo vivo, último canje, sin saldo, inactivos N días) y `GET /stats/employees` (ranking de canjes por periodo), paginados y ordenables.
**Verificación manual**: comprobar que un cliente sin tickets aparece como «sin saldo».
**Changelog**: `Añadido — Estadísticas por cliente y por empleado (T67, RF-STAT-04, RF-STAT-05).`

> **Hecha** (2026-12-14). Ver `api/docs/stats.md`. Para T69: copiar `src/contract/stats.ts` (`clientRankingPageSchema`, `employeeRankingPageSchema`); el `next_cursor` va ligado a `sort` y `order` y al cambiar orden o filtros se vuelve a la primera página; `last_redemption_at` puede ser `null`; «sin saldo» es `active_tickets: 0` (filtro `no_balance=true`); la `series` de cada empleado omite los periodos sin canjes (D85, D86).

---

### T68 — App: estadísticas de cliente y empleado

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/stats-cliente-empleado-ui`
- **Depende de**: T65
- **Requisitos**: RF-STAT-01, 02 · **Leer**: `valeQR-docs/docs/12-diseno-y-marca.md`

**Alcance**
- Sí: esquemas copiados de `valeQR-api/src/contract/` a `src/contract/` (ficheros idénticos). Tarjetas de resumen y gráfico de serie temporal (librería ligera justificada o SVG propio) en el inicio del cliente y del empleado; selector de periodo.
**Verificación manual**: con datos de semilla, ver las gráficas en móvil y escritorio.
**Changelog**: `Añadido — Estadísticas de cliente y empleado (T68).`

> **Hecha** (2026-12-14). Ver `app/docs/stats.md`. Para T69: reutilizar `src/features/stats/` (`series.ts` y `BarChart.tsx`); `fillSeries` solo maneja `{ period, redemptions }`, así que para las cuatro cifras del resumen hay que generalizarla; la clave `['org', orgId, 'stats']` se invalida al canjear; la sección `stats` del `org_admin` sigue en «Próximamente»; `from` son las 00:00 del dispositivo.

---

### T69 — App: estadísticas de organización

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/stats-organizacion-ui`
- **Depende de**: T66, T67
- **Requisitos**: RF-STAT-03..06

**Alcance**
- Sí: `/o/:orgId/stats`: filtros, serie temporal, rankings de empleados y clientes, listas de sin saldo e inactivos con acceso directo a «Emitir».
**Verificación manual**: filtrar por sede y empleado.
**Changelog**: `Añadido — Panel de estadísticas de la organización (T69).`

> **Hecha** (2026-12-14). Ver `app/docs/org-stats.md`. Es la pantalla de entrada del `org_admin`. `fillPeriods` (`src/features/stats/series.ts`) rellena cualquier serie por periodos; emitir y anular invalidan ya las estadísticas. Sin exportación CSV (RF-STAT-07).

---

## Entornos y calidad

### T70 — Infra: staging

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/staging`
- **Depende de**: T12 (y decisión N3 de proveedor; si no está, preparar sin ejecutar)
- **Requisitos**: RNF-DISP-02, R16 · **Leer**: `docs/stack.md`, `docs/deploy.md` · `valeQR-docs/docs/11-despliegue-e-infraestructura.md`

**Alcance**
- Sí: `compose/staging` (mismo VPS, proyecto Compose separado, BD propia, límites de memoria bajos, subdominios `staging.*`); workflow que despliega a staging la imagen construida desde `v*/snapshot` de la API. Runbook.
- No: ejecutar nada en el VPS (lo hace el operador).
**Verificación manual**: `docker compose config` y lectura del runbook; si ya hay VPS, despliegue guiado por ti.
**Changelog**: `Añadido — Entorno de staging desplegado desde snapshot (T70).`

> **Preparada, sin desplegar** (2026-12-14): falta el VPS, el dominio, las claves y la imagen publicada; pasos en `infra/docs/staging.md`. Para T71: `scripts/web-deploy.sh <tar> staging`; build sin `VITE_API_URL`. Para T73 y T74: Compose de producción ya no incluye Caddy (está en `compose/edge/`). Para T92: el Caddyfile sirve la SPA desde el fragmento `(web)`, común a ambos entornos.

---

### T71 — Infra: despliegue automático de la web

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/despliegue-web`
- **Depende de**: T70
- **Leer**: `docs/deploy.md`

**Alcance**
- Sí: workflow que recibe el artefacto `dist.tar.gz` de la CI de la app (snapshot → staging, tag → producción con aprobación) y ejecuta `web-deploy.sh`. Ajuste correspondiente documentado para la CI de la app (tarea aparte en app si hace falta).
**Changelog**: `Añadido — Despliegue automático de la web (T71).`

> **Preparada, sin desplegar ni automatizar** (2026-12-14): `infra/scripts/web-release.sh` y el workflow manual `deploy-web.yml` (ver `infra/docs/deploy.md`), ensayado el script en local y validado el workflow con `actionlint`, sin ejecutarlo. Faltan: VPS y secretos (`DEPLOY_*`, `APP_DEPLOY_KEY`); que `deploy-web.yml` llegue a `main`; y, para el «automático», reintroducir la CI de `app` (hoy no hay artefacto ni disparo, D10), que lance el workflow al fusionar en `snapshot` o etiquetar.

---

### T72 — App: E2E con Playwright

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/e2e-playwright`
- **Depende de**: T62
- **Leer**: `valeQR-docs/docs/14-testing-y-calidad.md` (E2E web)

**Alcance**
- Sí: Playwright con API y BD levantadas por Compose (imagen de la API por tag) y semilla; tests: login, emitir ticket, cliente muestra QR, empleado canjea (inyectando el token en el escáner), segundo canje rechazado; `axe` en esas pantallas. Job opcional de CI.
**Verificación manual**: `pnpm e2e` en local.
**Changelog**: `Añadido — Tests E2E con Playwright (T72).`

> **Hecha** (2026-12-14). Ver `app/docs/e2e.md`. Sin job de CI (no hay CI). La API se construye desde `../valeQR-api` (o `VALEQR_API_IMAGE`). Para añadir flujos: reutilizar `e2e/stack.ts` (`seed()`); el worker no se levanta, así que nada que dependa de correo o de trabajos en segundo plano.

---

### T73 — Infra: WAL continuo con pgBackRest

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/pgbackrest`
- **Depende de**: T70 (y N3: almacenamiento de backups)
- **Requisitos**: RNF-DUR-01..03, R4 · **Leer**: `docs/backups.md`

**Alcance**
- Sí: pgBackRest con archivado WAL a almacenamiento externo cifrado; `restore-test.sh` ampliado a restauración a un instante (PITR). Runbook.
**Verificación manual**: PITR en local a un instante anterior a un borrado de prueba.
**Changelog**: `Añadido — Archivado WAL y PITR (T73).`

> **Preparada, sin activar** (2026-12-14): configuración, `scripts/pgbackrest.sh`, `restore-test.sh --pitr` y runbook en `infra/docs/backups.md`; PITR ensayado en local contra un S3 simulado. Faltan el VPS, el bucket (N3), las claves y el primer `init` + copia completa. Para T74: vigilar `pgbackrest.sh check` con `PGBACKREST_PING_URL` y el espacio en disco.

---

### T74 — Infra: monitorización y Sentry

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/monitorizacion`
- **Depende de**: T70
- **Leer**: `valeQR-docs/docs/11-despliegue-e-infraestructura.md` (observabilidad)

**Alcance**
- Sí: Uptime Kuma (o comprobación externa equivalente) para `/healthz`, `/readyz` y la web; variables `SENTRY_DSN` para API, worker y app (la integración en código va en tareas aparte de api/app si hace falta); alertas por email. Runbook.
**Changelog**: `Añadido — Monitorización y gestión de errores (T74).`
