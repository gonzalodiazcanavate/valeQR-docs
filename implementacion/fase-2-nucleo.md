# Fase 2 — Núcleo del producto (T24–T74 y T96–T122)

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
- No: deep links móviles (T93, ⏸️ aplazada: solo web, [ADR-018](../docs/16-decisiones-adr.md)); el enlace de la invitación se abre en el navegador.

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
- No: escáner nativo (T90, ⏸️ aplazada: solo web, [ADR-018](../docs/16-decisiones-adr.md)).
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

> **En curso (🔄): desplegado en el VPS con dominio `valeqr.es` y TLS** (2026-12-18; D125: `https://staging.valeqr.es` y `api.staging.valeqr.es` con Let's Encrypt, login del administrador de pruebas por HTTPS verificado con la API, correo de Brevo con dominio autenticado). Solo falta lo de «Falta» sin dominio/TLS/SMTP. Histórico de la primera pasada (sin dominio):
>
> - **Hecho**: `compose/staging/` y Caddy común (`compose/edge/`), workflow `deploy-staging.yml`, runbook `infra/docs/staging.md`. Desplegado de verdad en el VPS (`infra/docs/vps-bootstrap.md` §8, D123): imagen `sha-76df7c4` cargada con `docker save | load` (sin GHCR), secretos propios cifrados con sops+age, PostgreSQL + 26 migraciones + API + worker sanos, web servida por Caddy y login de un administrador de plataforma sembrado solo en staging (200). Producción desplegada igual (sin seed). Staging solo se alcanza desde el propio VPS (`staging.localhost`).
> - **Falta**: que el workflow llegue a `main` y secretos `DEPLOY_*` del *environment* (T120) y una prueba de login desde navegador real (con curl por HTTPS funciona). Dominio, DNS, TLS y SMTP están hechos (D125).
>
> Para T71: `scripts/web-deploy.sh <tar> staging`; build sin `VITE_API_URL`. Para T73 y T74: Compose de producción ya no incluye Caddy (está en `compose/edge/`). Para T92: el Caddyfile sirve la SPA desde el fragmento `(web)`, común a ambos entornos.

---

### T71 — Infra: despliegue automático de la web

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/despliegue-web`
- **Depende de**: T70
- **Leer**: `docs/deploy.md`

**Alcance**
- Sí: workflow que recibe el artefacto `dist.tar.gz` de la CI de la app (snapshot → staging, tag → producción con aprobación) y ejecuta `web-deploy.sh`. Ajuste correspondiente documentado para la CI de la app (tarea aparte en app si hace falta).
**Changelog**: `Añadido — Despliegue automático de la web (T71).`

> **En curso (🔄): preparada, sin desplegar ni automatizar** (2026-12-14).
>
> - **Hecho**: `infra/scripts/web-release.sh` y workflow manual `deploy-web.yml` (ver `infra/docs/deploy.md`); script ensayado en local y workflow validado con `actionlint`, sin ejecutarlo.
> - **Hecho también (2026-12-18)**: primer despliegue **manual** de la web en el VPS (staging y prod), con `web-release.sh build` y `web-deploy.sh` por SSH; Caddy la sirve y `/v1/app-config` responde a su través.
> - **Falta**: secretos (`DEPLOY_*`, `APP_DEPLOY_KEY`), que `deploy-web.yml` llegue a `main`, el tag `v0.1.0` para producción (hoy se envió el build de `snapshot`) y la parte **automática**: la CI de `app` que lance el workflow (**T121**; hoy no hay artefacto ni disparo, D10).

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

> **Cerrada (✅) con alcance reducido** (2026-12-18, D124): sin bucket S3 ni pgBackRest (código inactivo en el repo); queda la copia lógica diaria cifrada con `age` en el VPS con retención local de 30 días y vigilancia de disco. RPO real ≤ 24 h. Antes: preparada y ensayada en local, sin activar (2026-12-14).
>
> - **Hecho**: configuración de pgBackRest, `scripts/pgbackrest.sh`, `restore-test.sh --pitr` y runbook en `infra/docs/backups.md`; PITR ensayado en local contra un S3 simulado.
> - **Estado VPS (2026-12-18)**: hay VPS, `PG_ARCHIVE_MODE=off` y todas las variables `PGBACKREST_*` vacías en su `.env`; además corre ya la copia lógica diaria `backup.sh` por cron (primera copia creada; **`restore-test.sh` sin ejecutar**: pendiente de un equipo con `age`).
> - **Falta**: bucket S3 (N3) y claves, activar el archivado, primer `init` y copia completa, y un PITR de prueba en el VPS. El RPO de 15 min no se cumple hasta entonces.
>
> Para T74: vigilar `pgbackrest.sh check` con `PGBACKREST_PING_URL` y el espacio en disco.

---

### T74 — Infra: monitorización y Sentry

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/monitorizacion`
- **Depende de**: T70
- **Leer**: `valeQR-docs/docs/11-despliegue-e-infraestructura.md` (observabilidad)

**Alcance**
- Sí: Uptime Kuma (o comprobación externa equivalente) para `/healthz`, `/readyz` y la web; variables `SENTRY_DSN` para API, worker y app (la integración en código va en tareas aparte de api/app si hace falta); alertas por email. Runbook.
**Changelog**: `Añadido — Monitorización y gestión de errores (T74).`

> **En curso (🔄): preparada, sin activar** (2026-12-14).
>
> - **Hecho**: `compose/monitoring/` (Uptime Kuma para una máquina aparte), `scripts/host-check.sh`, latidos de las copias, variables `SENTRY_DSN` / `VITE_SENTRY_DSN` y runbook `infra/docs/monitoring.md`, ensayado en local.
> - **Hecho también (2026-12-18)**: cron de `host-check.sh` (prod y staging, cada 5 min) en el VPS, sin latido hasta tener monitor.
> - **Falta**: máquina de monitorización y dominio `push.`, configurar monitores y correo de alertas (N3), probar una alerta real, y cuenta de Sentry (UE, DPA). La integración en código es **T118** (`api`) y **T119** (`app`); las variables no tienen efecto hasta entonces.

---

## Pendientes tras la fase 2 (T96–T122)

Añadidas el 2026-12-14 al contrastar el tablero con el código, los requisitos de [03](../docs/03-requisitos-funcionales.md) y las decisiones de [17](../docs/17-riesgos-y-preguntas-abiertas.md). Las que empiezan con «Necesita decisión del usuario» no se implementan hasta tenerla. Orden recomendado: en el orden de los grupos, adelantando T108 y T109 antes del primer despliegue.

### Grupo: Huecos de requisitos ya empezados (sin decisiones pendientes)

#### T96 — App: PDF y QR impreso de tickets de clientes (`org_admin`)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/qr-tickets-organizacion`
- **Depende de**: T59, T61
- **Requisitos**: RF-TKT-10, RF-TKT-12 · **Leer**: `docs/org-tickets.md`, `docs/client-qr.md`

**Alcance**
- Sí: en el detalle de un ticket activo de `/o/:orgId/tickets`: descargar el PDF (A4) y regenerar el QR impreso con confirmación (invalida los impresos). La API ya lo permite al `org_admin` (D52); reutilizar `qrApi.ts`. Mensaje para `QR_STATIC_REVOKED` (la organización no permite el impreso).
- No: QR dinámico de un cliente (la API solo lo da al titular, D49); impresión en lote (D64).

**Criterios de aceptación**
- [ ] Solo aparece en tickets activos no vencidos y solo al `org_admin`.
- [ ] Con `allow_static_qr` desactivado se explica en vez de fallar sin mensaje.
- [ ] Tests de descarga, regeneración y error.

**Verificación manual**
1. Como `org_admin`, abrir el ticket de un cliente, descargar el PDF y regenerar.
2. Comprobar con `…/redemptions/preview` que el impreso anterior da `QR_STATIC_REVOKED`.

**Changelog**: `Añadido — PDF y regeneración del QR impreso desde los tickets de la organización (T96, RF-TKT-10, RF-TKT-12).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T97 — API: plataforma — reinvitar al primer `org_admin`

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/reinvitar-admin`
- **Depende de**: T28
- **Requisitos**: RF-PLAT-01, RF-PLAT-05 · **Leer**: `docs/platform-orgs.md`, `docs/invitations.md` · `valeQR-docs/docs/17` (D20)

**Alcance**
- Sí: `POST /v1/platform/orgs/{id}/admin-invitations` `{ email }` (MFA reciente), reutilizando `inviteFirstAdmin`: revoca las invitaciones de plataforma sin usar de ese email en la organización, crea otra, encola el email y devuelve el enlace solo en esa respuesta. Auditoría y límite de las rutas que envían correo. Esquemas en `src/contract/invitations.ts`; matriz de `test/isolation`.
- No: pantalla (T98).

**Criterios de aceptación**
- [ ] Funciona en una organización sin ningún `org_admin` activo; organización cerrada → rechazo.
- [ ] Un email que ya es miembro activo → `VALIDATION_ERROR`.
- [ ] Tests de rol (no `platform_admin` → 403) y del flujo completo hasta `GET /v1/orgs/{orgId}`.

**Verificación manual**
1. Crear una organización sin `admin_email`, invitar con curl, aceptar desde Mailpit y entrar.

**Changelog**: `Añadido — Invitación del primer administrador a una organización existente (T97, RF-PLAT-01).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T98 — App: plataforma — reinvitar al administrador

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/reinvitar-admin-ui`
- **Depende de**: T97, T43
- **Requisitos**: RF-PLAT-01 · **Leer**: `docs/dashboard.md`

**Alcance**
- Sí: esquemas copiados de `api`; en Organizaciones, acción «Invitar administrador» (no en las cerradas), con el enlace copiable solo al crear (como D36).

**Criterios de aceptación**
- [ ] El enlace no se conserva al cerrar el panel; la lista de invitaciones se relee.
- [ ] Tests de éxito y error.

**Verificación manual**
1. Revocar la invitación del primer admin e invitarlo de nuevo desde la web.

**Changelog**: `Añadido — Invitar al administrador de una organización desde plataforma (T98, RF-PLAT-01).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T99 — App: plataforma — buscar y paginar organizaciones

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/plataforma-organizaciones-busqueda`
- **Depende de**: T43
- **Requisitos**: RF-PLAT-04 · **Leer**: `docs/dashboard.md`

**Alcance**
- Sí: la pantalla de Organizaciones pide hoy solo la primera página (50) y no busca; añadir búsqueda (`?q=`) y «Cargar más» (`next_cursor`), como en Usuarios. La API ya lo ofrece (T10).
- No: cambios en la API; detalle en ruta propia.

**Criterios de aceptación**
- [ ] Buscar, limpiar y cargar más; estado vacío de la búsqueda.
- [ ] Las acciones (estado, plan) siguen releyendo la lista.

**Verificación manual**
1. Con más de 50 organizaciones de prueba, cargar la segunda página y buscar por slug.

**Changelog**: `Añadido — Búsqueda y paginación de organizaciones en plataforma (T99, RF-PLAT-04).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T100 — API: plataforma — localizar canjes

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/plataforma-buscar-canjes`
- **Depende de**: T54, T35
- **Requisitos**: RF-PLAT-06 · **Leer**: `docs/redemptions.md`, `docs/platform-audit.md` · `valeQR-docs/docs/17` (D11, D63)

**Alcance**
- Sí: `GET /v1/platform/redemptions?org_id=&code=&from=&to=&limit=&cursor=` (MFA reciente; `org_id` obligatorio; `code` = código corto del ticket): canje con fecha, ticket, tipo, cliente, empleado, sede y reversión. Hoy no hay forma de buscarlo: la plataforma no accede a `/v1/orgs/...` (D11) y la auditoría solo da UUID (`ticket.redeemed`, `metadata.redemption_id`) sin filtrar por ticket, así que no sirve para atender una reclamación. Contrato en `src/contract/`; matriz de `test/isolation`.
- No: cambiar la reversión; pantalla (T101).

**Criterios de aceptación**
- [ ] Filtra siempre por la organización pedida (test de aislamiento).
- [ ] Sin IP ni dispositivo en la respuesta.
- [ ] No `platform_admin` → 403.

**Verificación manual**
1. Canjear un ticket, localizarlo por su código y revertirlo con el `id` devuelto.

**Changelog**: `Añadido — Búsqueda de canjes para la plataforma (T100, RF-PLAT-06).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T101 — App: plataforma — reversión de canjes

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/plataforma-reversion-ui`
- **Depende de**: T100, T44
- **Requisitos**: RF-PLAT-06 · **Leer**: `docs/dashboard.md`, `docs/auth.md` · `valeQR-docs/docs/17` (D59–D63)

**Alcance**
- Sí: esquemas copiados de `api`; sección «Canjes» de plataforma: elegir organización, buscar por código o fechas y revertir con motivo (10–500) y confirmación que avisa de que el ticket vuelve a valer, también el impreso (D61).
- No: mostrar motivos al `org_admin` (D59, D60).

**Criterios de aceptación**
- [ ] Canje ya revertido marcado y sin botón; `REDEMPTION_ALREADY_REVERTED` explicado.
- [ ] La re-verificación MFA funciona sin código propio (`setMfaHandler`, `retry: false`).

**Verificación manual**
1. Revertir un canje desde la web y comprobarlo en el historial de la organización.

**Changelog**: `Añadido — Reversión de canjes desde el dashboard de plataforma (T101, RF-PLAT-06).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T102 — API: límite de canje por usuario

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/limite-canje-usuario`
- **Depende de**: T52
- **Requisitos**: RNF-SEC-01 · **Leer**: `docs/redemptions.md`, `docs/foundation.md` · `valeQR-docs/docs/08-api.md` (Rate limiting), `valeQR-docs/docs/17` (D56)

**Alcance**
- Sí: además del límite por IP, límite por usuario autenticado en `preview` y `redemptions` (mismo valor `REDEMPTION_RATE_LIMIT_MAX` por defecto, variable propia si hace falta), aplicado después de autenticar.
- No: límite por usuario en el resto de rutas; almacén compartido entre instancias (hay una sola).

**Criterios de aceptación**
- [ ] Dos empleados tras la misma IP cuentan por separado en el límite de usuario; uno que cambia de IP sigue limitado.
- [ ] Superarlo → `RATE_LIMITED` (429).

**Verificación manual**
1. Con el límite bajado a 3, repetir el preview con un mismo empleado hasta el 429.

**Changelog**: `Seguridad — Límite de canje por usuario además de por IP (T102, D56).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

### Grupo: Con decisión del usuario pendiente

#### T103 — API: añadir cuentas existentes solo con consentimiento

> **Decidido por el usuario (2026-12-18, D115) y hecha**: en lugar de la recomendación siguiente, si el email ya tiene cuenta el alta manual da la membership directamente y avisa por notificación (`membership.updated`) y email (`membershipUpdated`); la respuesta no devuelve nombre ni teléfono de la cuenta; un aviso por organización cada 24 h. La ficha original queda como historial. Recomendación original: si el email ya tiene cuenta, el alta manual **crea una invitación** en vez de la membership y no devuelve nombre ni teléfono. Alternativa: membership «pendiente de aceptar» (cambia el modelo). En ambas sigue sabiéndose que la cuenta existe: confirmar que se acepta.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/fix/alta-con-consentimiento`
- **Depende de**: T30, T33
- **Requisitos**: RF-ORG-01, RF-AUTH-08 · **Leer**: `docs/members.md`, `docs/invitations.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md` §7, `valeQR-docs/docs/17` (D23, D24)

**Alcance**
- Sí: el cambio decidido en `POST …/members`, con su respuesta en `src/contract/members.ts`; incluye el caso de reactivar a un miembro dado de baja.
- No: pantalla (T104).

**Criterios de aceptación**
- [ ] Ninguna respuesta del alta expone nombre o teléfono de una cuenta que no ha aceptado.
- [ ] Límite de plan y plazas reservadas coherentes con T33.
- [ ] Test que reproduce el hallazgo y falla sin el arreglo.

**Verificación manual**
1. Dar de alta con curl un email que ya tiene cuenta en otra organización: no hay membership hasta aceptar el enlace.

**Changelog**: `Seguridad — Las cuentas existentes solo entran en una organización si aceptan (T103, D23).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T104 — App: alta de miembros con aviso a la cuenta existente

> **Hecha (2026-12-18)**. **Decisión tomada (D115)**: no hay membership «pendiente»; la API da la membership al instante y avisa a la persona. T104 solo ajusta la pantalla: el texto del alta debe decir que si el email ya tiene cuenta entra directamente y recibe un aviso, y el nombre y teléfono no se completan con los de la cuenta.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/fix/alta-con-consentimiento-ui`
- **Depende de**: T103, T41, T42
- **Requisitos**: RF-ORG-01 · **Leer**: `docs/members.md`

**Alcance**
- Sí: esquemas copiados de `api`; un único resultado (no hay «invitación pendiente» en el alta); el texto de ayuda y el de confirmación dicen que una cuenta existente entra directamente y recibe un aviso; releer miembros, invitaciones y plan.

**Criterios de aceptación**
- [x] El alta explica el caso de cuenta existente (entra directa y se le avisa), sin nombre ni teléfono de la cuenta, y relee miembros, invitaciones y plan.

**Verificación manual**
1. Dar de alta un email nuevo y otro existente desde la web: ambos entran como miembros; el existente recibe notificación y correo.

**Changelog**: `Cambiado — El alta de miembros informa de que una cuenta existente entra directamente y recibe un aviso (T104, D115).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T105 — API: sede por defecto al crear la organización

> **Decidido (2026-12-18, D116)**: opción A de D22 y D40 sin tipo por defecto. Opciones originales: A, crear una sede «Principal» en el alta manual y en la de invitación, y con una migración en las organizaciones sin ninguna. Opción B: dejarlo como está y cambiar `05`. Decidir en la misma respuesta D40 (tipo de ticket por defecto, que `05` también prevé; recomendación: no crearlo y corregir `05`, porque nombre y utilidad dependen de cada negocio).

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/sede-por-defecto`
- **Depende de**: T28, T29, T46
- **Requisitos**: RF-ORG-09 · **Leer**: `docs/locations.md`, `docs/platform-orgs.md` · `valeQR-docs/docs/05-modelo-de-dominio.md`, `valeQR-docs/docs/17` (D22, D40, D53)

**Alcance**
- Sí: opción decidida, en la misma transacción del alta, sin superar el límite de plan; actualizar `05`.
- No: asignar empleados automáticamente (revisar D53 con esta decisión).

**Criterios de aceptación**
- [ ] Toda organización nueva y existente queda con una sede activa (test de la migración).

**Verificación manual**
1. Crear una organización desde plataforma y ver su sede.

**Changelog**: `Añadido — Sede por defecto al crear una organización (T105, D22).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T106 — API: recomendar MFA al personal (D117)

> **Decidido por el usuario (2026-12-18)**: la MFA NO es obligatoria; se recomienda a `org_admin` y `employee` al iniciar sesión (D117). Sin guardia ni `ORG_MFA_REQUIRED`.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/recomendar-mfa`
- **Depende de**: T17b, T26
- **Requisitos**: RF-ORG-06, RF-AUTH-06 · **Leer**: `docs/org-context.md`, `docs/auth.md` · `valeQR-docs/docs/17` (D13, D117)

**Alcance**
- Sí: `mfa_recommended` (booleano) en `login`, `mfa/verify`, `GET /v1/me` y `GET /v1/me/memberships`: `true` si es `org_admin` o `employee` en alguna organización activa y no tiene MFA activo; `require_mfa` se conserva sin efecto; `mfa/disable` ya no se rechaza por él.
- No: bloquear accesos; pantalla (T107); desactivar MFA (T110).

**Criterios de aceptación**
- [x] Tests por rol (`org_admin`, `employee`, `client`), que no bloquea con `require_mfa` activo y que se apaga al activar MFA.

**Verificación manual**
1. Entrar como empleado sin MFA y ver `mfa_recommended: true`; activar MFA y ver `false`.

**Changelog**: `Añadido — MFA recomendada, no obligatoria: mfa_recommended (T106, D117).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T107 — App: aviso de MFA recomendada

> **Decidido (D117)**: aviso no obligatorio y descartable; nunca bloquea.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/aviso-mfa-recomendada`
- **Depende de**: T106, T21, T39
- **Requisitos**: RF-ORG-06, RF-AUTH-06 · **Leer**: `docs/auth.md`, `docs/org-settings.md` · `valeQR-docs/docs/17` (D117)

**Alcance**
- Sí: esquemas copiados de `api` (`mfa_recommended`); al iniciar sesión y mientras sea `true`, aviso descartable (recordar el descarte en la sesión) con enlace a `/mfa/alta`; retirar de Ajustes el interruptor `require_mfa` (sin efecto).
- No: redirecciones forzosas ni bloqueo.

**Criterios de aceptación**
- [x] El aviso aparece solo con `mfa_recommended`, se puede descartar y no hay bucles de redirección.

**Verificación manual**
1. Entrar como empleado sin MFA, descartar el aviso y, en otra sesión, completar el alta desde él.

**Changelog**: `Añadido — Aviso descartable que recomienda activar MFA (T107, D117).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T114 — API: logo de organización

> **Decidido (D118, 2026-12-18)**: PostgreSQL, PNG o JPEG ≤ 200 KB sin SVG, y logo en el PDF del ticket.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/logo-organizacion`
- **Depende de**: T26, T55
- **Requisitos**: RF-ORG-06 · **Leer**: `docs/org-context.md`, `docs/qr.md` · `valeQR-docs/docs/17` (D14, D65)

**Alcance**
- Sí: subir, quitar y servir el logo (`org_admin` escribe; los miembros leen), validando el contenido real del fichero y con límite de tamaño de cuerpo; logo en el PDF si se decide.
- No: pantalla (T115); recorte o redimensionado en servidor.

**Criterios de aceptación**
- [ ] Fichero que no es la imagen que dice ser → `VALIDATION_ERROR`; aislamiento entre organizaciones.

**Verificación manual**
1. Subir un logo, pedirlo como cliente y generar un PDF.

**Changelog**: `Añadido — Logo de la organización (T114, RF-ORG-06).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T115 — App: logo de organización

> **Decisión tomada**: D118 (T114 hecha).

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/logo-organizacion-ui`
- **Depende de**: T114, T39
- **Requisitos**: RF-ORG-06 · **Leer**: `docs/org-settings.md`, `docs/shell-and-platform.md`

**Alcance**
- Sí: esquemas copiados de `api`; subir y quitar en Ajustes con vista previa; mostrarlo en la cabecera y el selector de organización.

**Criterios de aceptación**
- [ ] Errores de tipo y tamaño explicados; la CSP actual no cambia.

**Verificación manual**
1. Cambiar el logo y verlo en la cabecera.

**Changelog**: `Añadido — Logo de la organización en la web (T115).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

### Grupo: Antes de tratar datos reales

#### T108 — App: páginas de términos y privacidad

> **✅ Hecha (2026-12-19, D126)**: rutas `/legal/terms`, `/legal/privacy` y `/legal/notice` con los borradores de `legal/` y banner «BORRADOR, sin revisión legal»; el texto final y N1 siguen siendo un paso manual del usuario. Se actualiza con `pnpm legal:sync` (`valeQR-app/docs/legal.md`).
> **Necesita decisión del usuario antes de implementar**: qué texto se publica y dónde (N1: datos del titular; los documentos de `legal/` son borradores sin revisar). Recomendación: páginas en la web con los borradores marcados como tales en staging, y no operar con datos reales hasta la revisión.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/paginas-legales`
- **Depende de**: T22
- **Requisitos**: RF-AUTH-10 · **Leer**: `docs/auth.md`, `docs/routing.md` · `valeQR-docs/legal/`

**Alcance**
- Sí: rutas públicas `/legal/terms` y `/legal/privacy` (y aviso legal/cookies) con el contenido de `valeQR-docs/legal`. **Hoy no existen**: la API enlaza por defecto a `APP_PUBLIC_URL/legal/...` y la web muestra «no encontrado», así que se acepta algo que no se puede leer. Sin sesión ni guardia de términos.
- No: redactar o revisar los textos.

**Criterios de aceptación**
- [ ] Los enlaces de la aceptación de términos y de la invitación abren el documento, sin sesión.
- [ ] La versión mostrada coincide con `TERMS_VERSION` / `PRIVACY_VERSION`.

**Verificación manual**
1. Abrir los dos enlaces desde `/terminos` y desde una invitación.

**Changelog**: `Añadido — Páginas de términos y privacidad (T108, RF-AUTH-10).`
**Pasos manuales después**: completar marcadores de `legal/` y revisión por asesor antes de datos reales (el merge lo hace el agente, §2.1).

---

#### T109 — Infra: variables de la API que Compose no pasa

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/fix/variables-api-compose`
- **Depende de**: T19, T56 (los ficheros de staging los dejó T70, ya fusionados aunque siga 🔄)
- **Requisitos**: RF-AUTH-10 · **Leer**: `docs/stack.md`, `docs/deploy.md` · `valeQR-api/src/config.ts`

**Alcance**
- Sí: pasar a `api` (y donde toque a `worker`) `TERMS_VERSION`, `PRIVACY_VERSION`, `TERMS_URL`, `PRIVACY_URL`, `SESSION_TTL_DAYS`, `PLATFORM_MFA_MAX_AGE_MIN` y `REDEMPTION_RATE_LIMIT_MAX`, con los valores por defecto de la API, y añadirlas a los `*.env.example` de producción y staging. Hoy no se puede publicar una versión nueva de los términos sin editar el Compose.
- No: cambiar valores por defecto.

**Criterios de aceptación**
- [ ] `docker compose config` válido con y sin las variables; ninguna llega vacía a la API si no se define.

**Verificación manual**
1. Ensayo local con `TERMS_VERSION=2`: `GET /v1/legal/terms` la devuelve.

**Changelog**: `Corregido — Compose pasa a la API la versión de términos y el resto de ajustes (T109).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T110 — API: códigos de recuperación y desactivación de MFA

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/mfa-recuperacion`
- **Depende de**: T17b
- **Requisitos**: RF-AUTH-06, R10 · **Leer**: `docs/auth.md`, skill `new-migration` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, `valeQR-docs/docs/17` (D4)

**Alcance**
- Sí: códigos de un solo uso (solo hash) al confirmar MFA y para regenerarlos; `mfa/verify` los admite; desactivar MFA con contraseña y código (no para `platform_admin`; la MFA es recomendada, no exigida: D117). Auditoría; los fallos cuentan para el bloqueo por cuenta (D99). Contrato en `src/contract/auth.ts`.
- No: pantalla (T111); passkeys (RF-AUTH-07).

**Criterios de aceptación**
- [ ] Un código de recuperación vale una sola vez, también con dos peticiones simultáneas.
- [ ] Reset de plataforma (T34) borra los códigos.

**Verificación manual**
1. Entrar con un código de recuperación y comprobar que no sirve una segunda vez.

**Changelog**: `Añadido — Códigos de recuperación y desactivación de MFA (T110, RF-AUTH-06).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T111 — App: códigos de recuperación y desactivación de MFA

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mfa-recuperacion-ui`
- **Depende de**: T110, T21
- **Requisitos**: RF-AUTH-06 · **Leer**: `docs/auth.md`

**Alcance**
- Sí: esquemas copiados de `api`; mostrar los códigos una sola vez (copiar y descargar), entrada alternativa en el segundo paso del login, regenerar y desactivar.

**Criterios de aceptación**
- [ ] Los códigos no quedan en caché ni en almacenamiento del navegador.

**Verificación manual**
1. Alta de MFA, guardar códigos, entrar con uno y desactivar.

**Changelog**: `Añadido — Códigos de recuperación y desactivación de MFA en la web (T111).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T112 — API: purga por retención

> **Decisión tomada**: `audit_log` NO se purga (es append-only); `[24 meses]` sigue como marcador en la política y el plazo queda pendiente de fijar con el asesor (D102 en `17`). Se implementó todo lo demás.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/purga-retencion`
- **Depende de**: T49
- **Requisitos**: retención (RGPD) · **Leer**: `docs/worker.md`, `docs/data-and-tenancy.md` · `valeQR-docs/docs/05-modelo-de-dominio.md` (Borrado y retención), `legal/02-politica-de-privacidad.md`

**Alcance**
- Sí: job diario en el worker: sesiones caducadas o revocadas de más de 30 días, `idempotency_keys` de emisión de más de 24 h (hoy solo se borran si el mismo usuario vuelve a usarlas, D43), y `auth_tokens` e invitaciones caducados con el plazo que se documente.
- No: tocar `redemptions`, `redemption_reversals`, `ticket_events`; borrado de cuenta (T83).

**Criterios de aceptación**
- [ ] Test por tabla: borra lo vencido y conserva lo vigente; las claves de canje no se tocan.

**Verificación manual**
1. Envejecer filas en BD, lanzar `pnpm job:enqueue` y comprobar.

**Changelog**: `Añadido — Purga diaria de sesiones, claves y tokens caducados (T112).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T113 — API: baja de organización con exportación y purga

> **✅ Hecha (2026-12-18)** con las decisiones de [D119](../docs/17-riesgos-y-preguntas-abiertas.md): plazo de 5 años, ZIP de CSV/JSON descargable por la plataforma, libro y auditoría conservados sin datos personales. Quedan T125 (cuentas inactivas) y T126 (pantalla).

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/baja-organizacion`
- **Depende de**: T26, T35
- **Requisitos**: RF-PLAT-03 · **Leer**: `docs/platform-orgs.md`, `docs/data-and-tenancy.md`, `docs/worker.md` · `valeQR-docs/docs/05-modelo-de-dominio.md`, `09-seguridad-y-privacidad.md`, `legal/03-contrato-encargo-tratamiento.md`

**Alcance**
- Sí: hoy `closed` solo corta el acceso. Añadir la exportación de los datos de una organización por la plataforma (MFA reciente, auditada) y la purga programada de las cerradas pasado el plazo.
- No: pantalla (se usa por API); exportación por el propio `org_admin` (RF-ORG-08, fase S).

**Criterios de aceptación**
- [ ] La exportación solo contiene datos de esa organización.
- [ ] La purga no afecta a cuentas con otras membership ni a otras organizaciones; no se ejecuta antes del plazo.

**Verificación manual**
1. Cerrar una organización de prueba, exportarla y ejecutar la purga con el plazo a 0 en local.

**Changelog**: `Añadido — Exportación y purga de organizaciones dadas de baja (T113, RF-PLAT-03).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

### Grupo: Calidad, entorno y prioridad S

#### T116 — API: exportar estadísticas a CSV

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/stats-csv`
- **Depende de**: T66, T67
- **Requisitos**: RF-STAT-07 (prioridad S) · **Leer**: `docs/stats.md` · `valeQR-docs/docs/17` (D84–D86)

**Alcance**
- Sí: descarga CSV del resumen y de los rankings de clientes y empleados con los mismos filtros (`org_admin`), completa y en una sola consulta (no con el cursor por desplazamiento de D86), auditada y con escape de fórmulas de hoja de cálculo (`=`, `+`, `-`, `@`).
- No: informes por email (RF-STAT-08); exportación de datos de la organización (RF-ORG-08).

**Criterios de aceptación**
- [ ] UTF-8 legible en Excel; un nombre que empieza por `=` no se ejecuta.
- [ ] Las cifras coinciden con las rutas JSON.

**Verificación manual**
1. Descargar los tres CSV con curl y abrirlos.

**Changelog**: `Añadido — Exportación CSV de estadísticas (T116, RF-STAT-07).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T117 — App: exportar estadísticas a CSV

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/stats-csv-ui`
- **Depende de**: T116, T69
- **Requisitos**: RF-STAT-07 (prioridad S) · **Leer**: `docs/org-stats.md`

**Alcance**
- Sí: botones «Exportar CSV» en `/o/:orgId/stats` que respetan los filtros activos.

**Criterios de aceptación**
- [ ] Estados de descarga y error.

**Verificación manual**
1. Exportar con un filtro de fechas y comparar con la pantalla.

**Changelog**: `Añadido — Botones de exportación CSV en las estadísticas (T117, RF-STAT-07).`
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).

---

#### T118 — API: integrar Sentry

> **Necesita decisión del usuario antes de implementar**: D96: cuenta de Sentry en la región UE y DPA firmado (subencargado). El código puede escribirse sin DSN (queda inactivo).

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/sentry`
- **Depende de**: T11 (las variables de Compose las dejó T74, ya fusionadas aunque siga 🔄)
- **Requisitos**: RNF-OBS-01 · **Leer**: `docs/foundation.md`, `docs/worker.md` · `valeQR-infra/docs/monitoring.md`, `valeQR-docs/docs/17` (D96)

**Alcance**
- Sí: SDK justificado, activo solo con `SENTRY_DSN`; errores 500 de la API y fallos de jobs, con `SENTRY_ENVIRONMENT` y versión; sin cuerpos, cabeceras, cookies, tokens, email ni IP.
- No: trazas de rendimiento.

**Criterios de aceptación**
- [ ] Sin DSN no hay red; test de que el evento sale saneado (incluidos los tokens en la ruta).

**Verificación manual**
1. Con un DSN de prueba, provocar un 500 y revisar el evento.

**Changelog**: `Añadido — Errores de API y worker a Sentry (T118).`
**Pasos manuales después**: crear el proyecto y poner el DSN en el `.env` (el merge lo hace el agente, §2.1).

---

#### T119 — App: integrar Sentry

> **Hecha (2026-12-18)**, decisión D121: se abre la CSP solo al host de ingesta UE (`SENTRY_CONNECT_SRC` en Caddy `edge`, rama `v0.1.0/feat/csp-sentry-web` en `valeQR-infra`, hecha dentro de esta tarea). `@sentry/react` bajo demanda; sin DSN no hay red.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/sentry`
- **Depende de**: T07 (`VITE_SENTRY_DSN` la dejó T74, ya fusionada aunque siga 🔄)
- **Requisitos**: RNF-OBS-01 · **Leer**: `docs/foundation.md` · `valeQR-infra/docs/monitoring.md`

**Alcance**
- Sí: SDK justificado, activo solo con `VITE_SENTRY_DSN`; errores de React y no capturados, sin datos personales ni URL con tokens.
- No: replay de sesión ni analítica.

**Criterios de aceptación**
- [ ] Sin DSN no hay red ni se infla el arranque de forma apreciable; URL saneadas.

**Verificación manual**
1. Con un DSN de prueba, provocar un error en la web de staging o local.

**Changelog**: `Añadido — Errores de la web a Sentry (T119).`
**Pasos manuales después**: DSN en el build; crear antes la tarea de CSP o túnel según la decisión (el merge lo hace el agente, §2.1).

---

#### T120 — API: CI y publicación de la imagen

> **Necesita decisión del usuario antes de implementar**: D10: si es el momento de reintroducir GitHub Actions (se eliminó a propósito).

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/ci`
- **Depende de**: —
- **Requisitos**: RNF-MNT-01 · **Leer**: `docs/dev-and-ci.md` · `valeQR-docs/docs/17` (D10, D91)

**Alcance**
- Sí: workflow con lint, tipos, tests, build, docs-check, `gitleaks` y `pnpm audit`; publicar la imagen `sha-<commit>` en GHCR desde `v*/snapshot` y `v*/release`.
- No: desplegar.

**Criterios de aceptación**
- [ ] Una rama con un test roto falla; no se publica imagen si fallan las comprobaciones.

**Verificación manual**
1. Push de prueba y revisar la ejecución y la imagen.

**Changelog**: `Añadido — CI y publicación de la imagen (T120).`
**Pasos manuales después**: permitir a Actions publicar en GHCR (el merge lo hace el agente, §2.1).

---

#### T121 — App: CI de la web y disparo del despliegue

> **Necesita decisión del usuario antes de implementar**: la de T120 (D10). Sin esta tarea T71 no puede completarse (su parte «automática»).

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/ci-despliegue`
- **Depende de**: T70
- **Requisitos**: RNF-MNT-01 · **Leer**: `docs/e2e.md` · `valeQR-infra/docs/deploy.md`, `valeQR-docs/docs/17` (D10, D92, D93)

**Alcance**
- Sí: workflow con las comprobaciones de la app y, al fusionar en `snapshot` o etiquetar `v‹ver›`, lanzar `deploy-web.yml` de `infra` (staging o producción con aprobación).
- No: E2E en CI (D93).

**Criterios de aceptación**
- [ ] El disparo usa una credencial mínima; producción exige aprobación.

**Verificación manual**
1. Fusionar un cambio trivial en `snapshot` y verlo en staging.

**Changelog**: `Añadido — CI de la web con despliegue a staging (T121).`
**Pasos manuales después**: secretos y environments de GitHub; que `deploy-web.yml` esté en `main` (el merge lo hace el agente, §2.1).

---

#### T125 — API: purga de cuentas inactivas (5 años)

> **✅ Hecha (2026-12-18)** con [D122](../docs/17-riesgos-y-preguntas-abiertas.md): `last_seen_at` diario, aviso por email a los 30 días previos, anonimización con la función de T83; excepciones `platform_admin` y último `org_admin` de organización activa.

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/purga-cuentas-inactivas` · **Depende de**: T112, T113 · **Requisitos**: RF-PLAT-03, RGPD (limitación del plazo de conservación)
- **Alcance**: decisión del usuario (D119): usuarios y empleados inactivos se purgan a los 5 años. Hoy no se guarda actividad (las sesiones se purgan a los 30 días): añadir `users.last_seen_at` (se actualiza como mucho una vez al día al usar una sesión) y un job diario que anonimiza (función de T83) las cuentas activas sin actividad en 5 años que no sean `platform_admin` ni último `org_admin` de una organización activa, con aviso previo por email. Las cuentas existentes empiezan a contar desde la migración.
- **Criterios**: no purga cuentas con actividad reciente, `platform_admin` ni último `org_admin`; el libro se conserva.
- **Changelog**: `Añadido — Purga de cuentas inactivas (T125, D119).`

---

#### T126 — App: exportar y dar de baja organizaciones (plataforma)

> **✅ Hecha (2026-12-18)**: `closed_at` en `organizationSchema` (api, copiado a app); botón «Exportar datos» (fetch con cookie y MFA reciente + enlace de descarga; la CSP no cambia) y aviso «Se purgará el …» en las cerradas.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/baja-organizacion-ui` · **Depende de**: T113, T44
- **Alcance**: en las organizaciones de plataforma, botón «Exportar datos» (descarga de `GET /v1/platform/orgs/{id}/export`, con MFA reciente) y, en las cerradas, aviso de la fecha de purga (`closed_at` + 5 años; requiere exponer `closed_at` en el esquema de organización de `api`).
- **Changelog**: `Añadido — Exportación de organizaciones en plataforma (T126).`

---

#### T122 — Verificación en navegadores móviles reales (manual)

- **Repo**: todos · **lo haces tú** (no es tarea de agente)
- **Depende de**: T61, T62, T70 (y T95 si ya está hecha, para probar la PWA instalada)
- **Requisitos**: RF-RDM-01, RF-RDM-10, RF-TKT-10 · **Leer**: `app/docs/scanner.md` · `valeQR-docs/docs/17` (D80), [ADR-018](../docs/16-decisiones-adr.md)

**Alcance**
- Sí: con móviles reales (Chrome en Android y Safari en iOS, en el navegador y, tras T95, instalada como PWA), en staging (o local con `adb reverse` o un túnel HTTPS): escanear con la cámara del navegador el QR de pantalla y una hoja PDF impresa, y el alta de MFA con una app TOTP real. Los agentes solo han probado con cámara simulada. Sin app nativa ([ADR-018](../docs/16-decisiones-adr.md)).
- No: escáner nativo (T90, ⏸️ aplazada); pruebas de Web Push (las cubre T124).

**Criterios de aceptación**
- [ ] Canje correcto con los dos QR en Chrome/Android y en Safari/iOS; fallos anotados como tareas `fix`.

**Verificación manual**
1. La del alcance.

> **🔄 Parcialmente hecha** (2026-12-18). Verificado por un agente en **Chrome de escritorio** (Linux, Chrome real, no Chromium de Playwright) con api, worker, app y Mailpit locales: aviso de MFA recomendada, descartarlo y alta TOTP con código de la clave mostrada (T107) y segundo paso del login con TOTP; alta de MFA obligatoria de `platform_admin`; sede «Principal» al crear una organización desde plataforma y aceptar la invitación del primer admin (T105); alta de un miembro con cuenta existente: entra directo y recibe el email (T104); logo en Ajustes (subir, vista previa, persistencia) y en la cabecera con `<img>` del mismo origen, sin errores de CSP (T115); exportar ZIP de una organización (11 ficheros) y, al cerrarla, aviso de purga con fecha (cierre + 1825 días, igual que el job) (T126); emitir un ticket, canjearlo desde el escáner (campo de desarrollo con el QR impreso; sin cámara, el error «No se ha encontrado ninguna cámara» es claro) y diseño a 390 px (iframe, sin desbordes salvo la tabla, que hace scroll propio). **Corregido**: el aviso del alta de miembro nombraba el nombre escrito (no el de la cuenta existente); ahora nombra el correo.
>
> **No verificado aquí (te toca)**:
> 1. *Chrome/Android y Safari/iOS reales*: publica staging (o usa `adb reverse tcp:5173 tcp:5173` (y `3000` si no usas el proxy de Vite) con Chrome/Android y `chrome://inspect`; en iOS, un túnel HTTPS) y entra como cliente con tickets: «Mis tickets» → ticket → el QR dinámico en pantalla completa; en otro móvil, con el empleado, «Escanear QR» y concede la cámara: debe salir la previsualización y, al confirmar, el resultado verde. Repite con el **PDF impreso** (descargado por el `org_admin` desde el detalle del ticket) escaneando el QR impreso. Anota cada fallo como tarea `fix`.
> 2. *Alta de MFA con una app TOTP real* (Google Authenticator, Aegis…): escanea el QR de `/mfa/alta`, introduce el código y comprueba que el login lo pide. Los códigos aquí se calcularon con la clave en texto.
> 3. *PWA*: en Android «Instalar app» y abrir los atajos «Escanear» y «Mis tickets»; en iOS Safari «Añadir a pantalla de inicio» (la cámara en PWA instalada de iOS puede pedir permiso cada vez). Aviso de versión nueva tras un despliegue.
> 4. *Web Push* con toque real sobre el aviso en Android e iOS instalada (T124): requiere claves VAPID en el entorno (aquí inactivo sin ellas).
> 5. *Impresión real* del PDF A4 y A6 y lectura del QR con la cámara a distintas distancias.
>
> Hallazgo menor sin arreglar: en `/mfa/alta`, cuando es obligatoria (`platform_admin` sin MFA), no hay botón de cerrar sesión (la pantalla no tiene cabecera); hay que borrar la cookie o completar el alta.

**Changelog**: ninguno (sin código).
**Pasos manuales después**: ninguno (el merge lo hace el agente, §2.1).
