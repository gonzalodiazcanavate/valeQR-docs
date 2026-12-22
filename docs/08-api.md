# 08 — Diseño de la API

REST sobre HTTPS, JSON, prefijo `/v1`. Contrato definido con Zod en `src/contract/` de `valeQR-api` (copia idéntica en `valeQR-app`; ver [Esquemas de la API](#esquemas-de-la-api)) y publicado como OpenAPI (`/v1/openapi.json`, solo en entornos no productivos o protegido).

## Esquemas de la API

Los esquemas Zod (roles, estados, errores de dominio, planes, paginación, formato de QR, auth) viven en `src/contract/` de **`valeQR-api`** y de **`valeQR-app`**; el repo `valeQR-contract` está retirado ([ADR-017](16-decisiones-adr.md)). No hay paquete, tag ni versión: la versión de la API es `/v1`.

- Un cambio de API se implementa en `api` (`src/contract/` + test) y se replica en `app` copiando los mismos ficheros, en la misma tarea o en la tarea de `app` que lo consume.
- Riesgo de deriva entre ambas copias. Mitigación: ficheros idénticos (se puede comprobar con `diff -r valeQR-api/src/contract valeQR-app/src/contract`), tests de contrato en `api` que validan las respuestas reales contra los esquemas, y la regla de que ninguna tarea define esquemas de la API fuera de `src/contract/`.
- Los cambios incompatibles requieren campo opcional o `API v2`; los códigos de error se añaden al catálogo `errors.ts` de ambos repos.

## Convenciones

- **Recursos con organización en la ruta**: `/v1/orgs/{orgId}/...`. El servidor verifica la membership y el rol en **cada** petición.
- **Autenticación**: web → cookie de sesión `HttpOnly; Secure; SameSite=Lax` + cabecera `X-CSRF-Token` (doble envío) en métodos no seguros. Clientes no web (hoy ninguno; la web móvil usa la cookie) → `Authorization: Bearer <token opaco>` con `X-Client: mobile`.
- **Errores**: `application/problem+json` (RFC 9457): `type`, `title`, `status`, `detail`, `code` (estable, p. ej. `TICKET_ALREADY_REDEEMED`), `request_id`.
- **Paginación**: por cursor (`?limit=50&cursor=...`), respuesta `{ items, next_cursor }`.
- **Idempotencia**: cabecera `Idempotency-Key` obligatoria en operaciones críticas (canje, emisión de lote).
- **Fechas**: ISO 8601 UTC. **IDs**: UUID v7.
- **Versión de cliente**: cabecera `X-App-Version`; si es inferior a la mínima, `426 Upgrade Required` (RF-PLT-04).
- **Rate limiting**: por IP y por usuario, más estricto en `auth/*`, `redemptions` y mensajes. En `redemptions/preview` y `redemptions` (implementado, T102): límite por IP (`REDEMPTION_RATE_LIMIT_MAX`) y, tras autenticar, por usuario y ruta (`REDEMPTION_USER_RATE_LIMIT_MAX`), ambos 60/min por defecto; superarlos → 429 `RATE_LIMITED`. En el resto de rutas el límite por usuario sigue sin implementarse.
- **Idioma**: `Accept-Language` para mensajes de error legibles; los `code` no cambian.

## Endpoints (MVP)

### Auth

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/v1/auth/login` | Email + contraseña y `remember?` («Recuérdame»: sesión de 30 días; sin él, 1 día). Con MFA activo no abre sesión: responde 200 `{ mfa_required: true, mfa_token }` (5 min, un solo uso) |
| POST | `/v1/auth/logout` | Cierra la sesión actual |
| POST | `/v1/auth/mfa/verify` | Segundo factor del login: `{ mfa_token, code, remember? }` (`remember` como en `login`: aquí es donde se crea la sesión) (`code` = TOTP de 6 dígitos o código de recuperación de un solo uso) → crea la sesión (`AUTH_TOKEN_INVALID` 410 / `AUTH_MFA_INVALID` 401). Los códigos erróneos cuentan para el bloqueo por cuenta; bloqueada → `AUTH_TOKEN_INVALID` |
| POST | `/v1/auth/mfa/enroll` · `/confirm` | Alta TOTP (requieren sesión): `enroll` devuelve `{ otpauth_url, secret }`; `confirm` `{ code }` la activa y responde 200 `{ recovery_codes }` (10 códigos de un solo uso, solo se ven esta vez) |
| POST | `/v1/auth/mfa/recovery-codes` | Regenera los códigos de recuperación (requiere sesión): `{ code }` TOTP actual → 200 `{ recovery_codes }`; los anteriores dejan de valer (T110) |
| POST | `/v1/auth/mfa/disable` | Desactiva MFA (requiere sesión): `{ password, code }` (TOTP o de recuperación) → 204. `platform_admin` → `FORBIDDEN_ROLE` 403; sin MFA activo → `VALIDATION_ERROR` 422; los fallos cuentan para el bloqueo por cuenta (T110) |
| POST | `/v1/auth/mfa/reverify` | Renueva la «MFA reciente» de la sesión actual con un código TOTP (204) |
| POST | `/v1/auth/password/forgot` · `/reset` | Recuperación. `forgot` siempre 204; `reset` revoca todas las sesiones |
| POST | `/v1/auth/email/verify` | Verificación con el token del email (un solo uso, 48 h) |
| POST | `/v1/me/email/verification` | Reenvía el enlace de verificación (requiere sesión; 204) |
| GET | `/v1/auth/invitations/{token}` | Pública. `{ kind, organization_name, role, email_masked, expires_at }` |
| POST | `/v1/auth/invitations/{token}/accept` | `{ name?, password?, accept_terms_version, accept_privacy_version, organization? }`: crea la cuenta o, con sesión del email invitado, añade la membership (en `org_onboarding` crea además la organización). Responde `{ organization_id, organization_name, role }`; no abre sesión |
| GET | `/v1/me` · PATCH `/v1/me` | Perfil. `GET` devuelve usuario (`email_verified`, `mfa_enabled`, `mfa_enrollment_required`), memberships, `mfa_recommended` y `terms_accepted`; el usuario incluye `phone`. `PATCH` (T82) edita `{ name?, phone? (null lo borra), locale? }` (al menos uno; otro campo → 422) y responde `{ user }` |
| POST | `/v1/me/password` | Cambio de contraseña (T82, requiere sesión): `{ current_password, new_password }` → 204. Revoca las demás sesiones, invalida los enlaces de recuperación pendientes y avisa por email; contraseña actual incorrecta → `AUTH_INVALID_CREDENTIALS` 401 (cuenta para el bloqueo por cuenta); nueva igual a la actual → 422 |
| POST | `/v1/me/email/change` · `/v1/auth/email/change/confirm` | Cambio de email con reverificación (T82). `change` (sesión): `{ new_email, password }` → 204; envía un enlace de 48 h a la dirección **nueva** y un aviso a la antigua, y el email no cambia hasta confirmar; dirección ya usada por otra cuenta → 204 sin enviar nada; misma dirección → 422; más de 5 solicitudes por hora → `RATE_LIMITED` 429. `confirm` (pública): `{ token }` → 204, fija el email verificado y revoca **todas** las sesiones; token inválido → `AUTH_TOKEN_INVALID` 410 |
| GET | `/v1/me/sessions` · DELETE `/v1/me/sessions/{id}` | Dispositivos: sesiones activas con la actual marcada; cerrar una propia (404 si no es del usuario) |
| DELETE | `/v1/me` | Borrado de cuenta con anonimización (T83, requiere sesión): `{ password, code? }` (`code` TOTP o de recuperación, obligatorio con MFA activo) → 204 y limpia las cookies. Contraseña incorrecta → `AUTH_INVALID_CREDENTIALS` 401 (cuenta para el bloqueo); MFA activo sin código → `AUTH_MFA_REQUIRED` 401, código erróneo → `AUTH_MFA_INVALID` 401; único `org_admin` activo de una organización no cerrada, o único `platform_admin` → `LAST_ADMIN` 409. Conserva canjes, eventos y auditoría sin datos personales (ver [05](05-modelo-de-dominio.md#borrado-y-retención-rgpd)) |
| GET | `/v1/me/memberships` | Mis organizaciones y roles: `{ items: [{ organization_id, organization_name, role }], mfa_recommended }`, membership activas en organizaciones activas (igual que `GET /v1/me`); sin guardia de términos |
| GET | `/v1/legal/terms` | Versión vigente de términos y privacidad (pública) |
| POST | `/v1/me/terms-acceptances` | Registra la aceptación de un documento y versión (`{ document, version }`, 204; RF-AUTH-10) |

**Estado tras la fase 1**: implementados `login`, `logout`, `mfa/*` (incluido `reverify`), `password/*`, `email/verify`, `me/email/verification`, `GET /v1/me`, `me/sessions`, `legal/terms` y `me/terms-acceptances`. Perfil (T82): `PATCH /v1/me`, `me/password`, `me/email/change` y `auth/email/change/confirm`. Borrado de cuenta (T83): `DELETE /v1/me`. Con la **cookie de sesión** (`autoqr_session`, `HttpOnly`) la web envía `X-CSRF-Token` igual a la cookie `autoqr_csrf`; con `X-Client: mobile` el login devuelve `token` en el cuerpo (Bearer) y no usa cookies. Rate limit propio por IP (`AUTH_RATE_LIMIT_MAX`/min, 10 por defecto) en `login`, `mfa/*`, `password/*`, `email/verify`, `me/email/verification`, `me/password`, `me/email/change`, `email/change/confirm` y las dos rutas de invitaciones. También tienen ese límite enviar y reenviar invitaciones de organización y el alta manual de miembros.

**Invitaciones** (implementado, T27 y T28). Token inexistente, usado, revocado, caducado o de organización cerrada → `INVITATION_INVALID` (410); organización suspendida → `ORG_SUSPENDED` (403). `accept`: sin sesión y sin `name`/`password`, o con un email que ya tiene cuenta → `AUTH_INVALID_CREDENTIALS` (401, mismo cuerpo); sesión de otro email, membership `suspended` o cookie sin CSRF → `FORBIDDEN_ROLE` (403); membership ya activa, versiones no vigentes o `name`/`password` con sesión → `VALIDATION_ERROR` (422); plan sin plaza → `PLAN_LIMIT_REACHED` (409). Ningún rechazo consume la invitación. Una sesión caducada o revocada cuenta como «sin sesión».

**Alta de organización** (`kind: org_onboarding`, T28): el `GET` devuelve `role: null` y `organization_name` con el nombre sugerido o `null`. `accept` exige `organization: { name, slug, legal_name, tax_id }` (en las de miembro no se admite); crea en una transacción la organización con el plan de la invitación, la cuenta si no existe y la membership `org_admin`. Sin esos datos o con un slug ocupado → `VALIDATION_ERROR` (422) sin consumir la invitación.

### Organización

Orden de las guardias en todo `/v1/orgs/{orgId}/...` (implementado en T25): sesión (401; CSRF si es cookie) → términos aceptados (`TERMS_NOT_ACCEPTED` 403) → membership (`NOT_FOUND` 404 si no existe, está `removed`, la organización está `closed`, no existe o el `orgId` no es un UUID; mismo cuerpo en todos los casos) → membership `suspended` (`FORBIDDEN_ROLE` 403) → organización `suspended` (`ORG_SUSPENDED` 403) → rol mínimo (`FORBIDDEN_ROLE` 403). `platform_admin` sin membership recibe 404.

`GET /v1/orgs/{orgId}` (implementado, T25; cualquier miembro) responde `{ organization: { id, name, slug, legal_name, vertical, timezone, status }, membership: { id, organization_id, role, status }, settings? }`: sin plan ni NIF. `settings` (`{ require_mfa, allow_static_qr, default_expiry_days }`) solo se incluye para `org_admin`.

`PATCH /v1/orgs/{orgId}` (implementado, T26; `org_admin`) es parcial: `name` (1–120), `timezone` (nombre IANA, no desplazamientos), `require_mfa` (se guarda, sin efecto: la MFA se recomienda, no se exige; D117), `allow_static_qr`, `default_expiry_days` (1–3650 o `null`). Campo desconocido o cuerpo vacío → `VALIDATION_ERROR`. Responde como el `GET` y audita `organization.settings_changed`. El logo está aplazado.

`GET /v1/orgs/{orgId}/plan` (implementado, T26; `org_admin`) responde `{ plan, limits: { locations, employees, clients }, usage: { locations, employees, clients } }`.

`GET /v1/orgs/{orgId}/locations` (implementado, T29; cualquier miembro) responde `{ items: [{ id, name, address, active, created_at }] }`, sin paginar y solo con las activas; `?include_inactive=true` añade las inactivas solo para `org_admin`. `POST` (`{ name, address? }`, 201) y `PATCH …/{locationId}` (`{ name?, address?, active? }`) son de `org_admin`. Crear o reactivar sin plaza → `PLAN_LIMIT_REACHED`; desactivar la última sede activa → `VALIDATION_ERROR`.

`GET /v1/orgs/{orgId}/members?role=&q=&cursor=` (implementado, T30) responde `{ items, next_cursor }` con `{ user_id, name, email, phone, role }`; para `org_admin` además `status`, `locations` y `created_at`. El empleado solo ve clientes activos. `POST` (`org_admin`, `{ email, role, name, phone? }`, 201) crea la cuenta si no existe y envía un enlace de 7 días para fijar la contraseña (se consume en `/v1/auth/password/reset`). El alta tiene el límite por IP de las rutas que envían correo y cada cuenta recibe como mucho 3 de esos enlaces cada 24 h (pasado el tope, se da de alta sin correo). Si el email ya tiene cuenta, la membership se da directamente y se avisa a la persona por notificación (`membership.updated`) y email, como mucho uno por organización cada 24 h; la respuesta devuelve el `name` y `phone` enviados por el admin, no los de la cuenta (T103, D115). El alta y la baja revocan las invitaciones sin usar de ese email en la organización. `PATCH …/members/{userId}` (`{ role?, status?: active|suspended }`) y `DELETE` (baja lógica, 204) son de `org_admin`; dejar la organización sin admin activo → `LAST_ADMIN`. `PUT …/members/{userId}/locations` (`org_admin`, `{ location_ids }`) sustituye las sedes de un empleado o admin; las memberships de `GET /v1/me` incluyen `locations`.

`/v1/orgs/{orgId}/invitations` (implementado, T33; `org_admin`): `GET` paginado, `POST` (`{ email, role, expires_in_days? }`, 201), `POST …/{id}/resend` y `DELETE …/{id}` (204). El enlace solo viaja por email.

**QR estático** (implementado, T51; sin cuerpo; titular u `org_admin`, para el resto un ticket ajeno es 404). `GET …/tickets/{id}/static-qr` responde `{ token, version }` de la versión vigente; `POST …/static-qr/regenerate` sube la versión (invalida los impresos) y responde igual. Solo tickets activos no vencidos: canjeado → `TICKET_ALREADY_REDEEMED`, anulado o caducado → `TICKET_NOT_ACTIVE`. Con `allow_static_qr` desactivado, ambas → 422 `QR_STATIC_REVOKED`.

**PDF imprimible** (implementado, T55; titular u `org_admin`). `GET …/tickets/{id}/pdf?format=a4|a6` (por defecto `a4`) responde `application/pdf` como adjunto, sin caché, con el QR estático vigente. Mismos errores que `GET …/static-qr`; formato no válido → 422 `VALIDATION_ERROR`. No escribe nada.

**Guías de uso** (RF-PLT-06). `GET /v1/orgs/{orgId}/guides/{client|employee|org_admin}`: PDF (`attachment`, `private, no-store`). Rol mínimo = el de la guía (`403 FORBIDDEN_ROLE` si no llega); `platform_admin` y cualquier otro tipo → 404. La guía del administrador de plataforma no se sirve.

| Método | Ruta | Rol mín. |
|---|---|---|
| GET/PATCH | `/v1/orgs/{orgId}` | C lectura / A edición |
| GET/PUT/DELETE | `/v1/orgs/{orgId}/logo` (PNG o JPEG ≤ 200 KB; implementado, T114) | C lectura / A escritura |
| GET | `/v1/orgs/{orgId}/plan` (plan, límites y uso) | A |
| GET/POST | `/v1/orgs/{orgId}/locations` | C lectura / A creación |
| PATCH | `/v1/orgs/{orgId}/locations/{id}` | A |
| PUT | `/v1/orgs/{orgId}/members/{userId}/locations` | A (asignar sedes) |
| GET | `/v1/orgs/{orgId}/members?role=&q=` | E (solo `role=client`) · A (todos) |
| POST | `/v1/orgs/{orgId}/members` | A (alta manual) |
| PATCH | `/v1/orgs/{orgId}/members/{userId}` | A (rol, estado) |
| DELETE | `/v1/orgs/{orgId}/members/{userId}` | A (baja lógica) |
| GET/POST | `/v1/orgs/{orgId}/invitations` | A |
| DELETE | `/v1/orgs/{orgId}/invitations/{id}` | A (revocar) |
| POST | `/v1/orgs/{orgId}/invitations/{id}/resend` | A |

### Tickets y canje

`POST …/tickets/{id}/qr` (implementado, T50; sin cuerpo) responde `{ token, expires_at }`: solo al titular (cualquier otro, también el `org_admin`, 404) y solo con el ticket activo y no vencido (`TICKET_ALREADY_REDEEMED` o `TICKET_NOT_ACTIVE`). El token dura 90 s, o menos si el ticket caduca antes.

| Método | Ruta | Rol mín. |
|---|---|---|
| POST | `/v1/orgs/{orgId}/tickets` | A (emitir; `client_ids[]`, `ticket_type_id`, `quantity`, `expires_at?`, `note?`; `Idempotency-Key`) |
| GET/POST | `/v1/orgs/{orgId}/ticket-types` | C lectura / A creación |
| PATCH | `/v1/orgs/{orgId}/ticket-types/{id}` | A (editar, activar o desactivar) |
| GET | `/v1/orgs/{orgId}/tickets?client_id=&status=&type_id=&limit=&cursor=` | A todos; C/E solo propios |
| GET | `/v1/orgs/{orgId}/tickets/{id}` | titular o A |
| GET | `/v1/orgs/{orgId}/tickets/{id}/events?limit=&cursor=` | A (historial de eventos) |
| POST | `/v1/orgs/{orgId}/tickets/{id}/void` | A (motivo) |
| POST | `/v1/orgs/{orgId}/tickets/{id}/qr` | titular (QR dinámico, 90 s) |
| GET | `/v1/orgs/{orgId}/tickets/{id}/static-qr` | titular o A (QR estático vigente) |
| GET | `/v1/orgs/{orgId}/tickets/{id}/pdf` | titular o A (PDF imprimible con QR estático) |
| POST | `/v1/orgs/{orgId}/tickets/{id}/static-qr/regenerate` | titular o A (invalida los impresos anteriores) |
| POST | `/v1/orgs/{orgId}/redemptions/preview` | E (`{ token }`; QR dinámico o estático) |
| POST | `/v1/orgs/{orgId}/redemptions` | E (`{ token, location_id? }`; `Idempotency-Key`) |
| GET | `/v1/orgs/{orgId}/redemptions?employee_id=&client_id=&location_id=&from=&to=&limit=&cursor=` | A todos; E los que hizo; C los de sus tickets |

**Tipos de ticket** (implementado, T46). `GET …/ticket-types?include_inactive=&limit=&cursor=` responde `{ items, next_cursor }`, del más reciente al más antiguo; `include_inactive` solo tiene efecto para `org_admin`. Cada tipo: `id`, `name`, `description`, `utility`, `metadata`, `default_validity_days`, `active`, `created_at`. `POST` `{ name, description?, utility?, metadata?, default_validity_days?, active? }` → 201. `PATCH` admite los mismos campos, todos opcionales (`metadata` sustituye al mapa entero). `name` 1–80, `description` 1–500, `utility` 1–200 (`null` los quita); `metadata` hasta 20 entradas (clave 1–60, valor de texto 1–200, sin orden garantizado); `default_validity_days` 1–3650 o `null` (hereda el de la organización, [D15](17-riesgos-y-preguntas-abiertas.md)). Un tipo ajeno o inexistente → 404.

**Emisión de tickets** (implementado, T47). `POST …/tickets` con cabecera `Idempotency-Key` (8–128 caracteres) y `{ client_ids, ticket_type_id, quantity, expires_at?, note? }`: `client_ids` 1–100 sin repetidos, `quantity` 1–100 por cliente, `expires_at` futura con zona (sin ella: caducidad del tipo → de la organización → ninguna), `note` 1–500 (interna). Responde 201 `{ batch_id, ticket_type: { id, name }, granted_at, expires_at, note, total, items: [{ client_id, tickets: [{ id, short_code }] }] }`, en el orden de `client_ids`. Repetir la petición con la misma clave (24 h, también a la vez) devuelve la misma respuesta sin emitir de nuevo; con otro cuerpo, `VALIDATION_ERROR`. Un tipo ajeno, inexistente o desactivado, o algún destinatario que no sea cliente activo → `VALIDATION_ERROR` y no se crea nada (con destinatarios no válidos, `detail` enumera sus ids). El cliente genera una clave por envío del formulario y la reutiliza solo al reintentarlo.

**Consulta y anulación de tickets** (implementado, T48). `GET …/tickets?client_id=&status=&type_id=&limit=&cursor=` responde `{ items, next_cursor }`, del emitido más reciente al más antiguo. Cada ticket: `id`, `ticket_type { id, name }` (también si el tipo está desactivado), `status`, `metadata`, `granted_at`, `expires_at`, `short_code`; el `org_admin` recibe además `client { id, name }`, `granted_by`, `note` y `batch_id`. `client` y `employee` solo ven los tickets de los que son titulares (`client_id` no amplía). `status` es el efectivo: un activo vencido sale como `expired` aunque el job no haya corrido. `GET …/tickets/{id}`: mismo recurso; ajeno, inexistente o de otro titular → 404. `POST …/tickets/{id}/void` (`org_admin`) `{ reason }` (3–300) → 200 con el ticket; solo activos no vencidos: canjeado → `TICKET_ALREADY_REDEEMED`, anulado o caducado → `TICKET_NOT_ACTIVE`.

**Historial de eventos de un ticket** (implementado, T59; `org_admin`). `GET …/tickets/{id}/events?limit=&cursor=` responde `{ items, next_cursor }`, del más reciente al más antiguo: `id`, `type` (`granted`, `redeemed`, `redemption_reverted`, `voided`, `expired`, `static_qr_regenerated`), `at` y `actor { id, name } | null` (`null` en la caducidad y en la reversión por la plataforma). No devuelve motivos ni los datos del evento. Un ticket ajeno o inexistente → 404.

**Canje** (implementado, T52; `employee` u `org_admin`). `POST …/redemptions/preview` `{ token }` (el texto del QR escaneado) responde `{ qr_kind, client { id, name, email, phone }, ticket { id, short_code, ticket_type { id, name }, metadata, expires_at }, remaining_tickets, locations: [{ id, name }], location_required }` sin escribir nada; `locations` son las sedes activas asignadas a quien canjea y `location_required` indica que hay más de una sede activa. `POST …/redemptions` `{ token, location_id? }` con `Idempotency-Key` (8–128) responde 201 `{ id, redeemed_at, qr_kind, ticket { id, short_code, ticket_type }, client { id, name }, location | null, replayed }`. Repetir con la misma clave devuelve el mismo canje con `replayed: true`, también si el QR dinámico ya caducó; la clave queda ligada al ticket y a la sede (con otros, `VALIDATION_ERROR`) y no caduca. La app genera una clave por confirmación y la reutiliza solo al reintentar. Rechazos: `QR_INVALID`, `QR_EXPIRED`, `TICKET_WRONG_ORG`, `SELF_REDEMPTION_FORBIDDEN`, `QR_STATIC_REVOKED`, `TICKET_ALREADY_REDEEMED`, `TICKET_NOT_ACTIVE` y, al canjear, `LOCATION_REQUIRED` (antes que los de estado del ticket). Límite propio por IP y ruta (60/min).

**Historial de canjes** (implementado, T53). `GET …/redemptions?employee_id=&client_id=&location_id=&from=&to=&limit=&cursor=` responde `{ items, next_cursor }`, del canje más reciente al más antiguo. El `org_admin` ve todos, el `employee` los que hizo y el `client` los de sus tickets; los filtros se combinan con AND y nunca amplían eso. El `client` no puede usar `employee_id` (`VALIDATION_ERROR`). `from` es inclusivo y `to` exclusivo (ISO 8601 con zona; `from > to` → 422); `location_id` deja fuera los canjes sin sede. Cada canje: `id`, `redeemed_at`, `qr_kind`, `ticket { id, short_code, ticket_type }`, `client { id, name }`, `location | null` y `reversal: { reverted_at } | null`; `employee` y `org_admin` reciben además `employee { id, name }` y `device_id`. No se devuelven la IP ni el motivo o autor de una reversión.

### Estadísticas

| Método | Ruta | Rol mín. |
|---|---|---|
| GET | `/v1/orgs/{orgId}/stats/me` | C (propias) |
| GET | `/v1/orgs/{orgId}/stats/employee` | E (propias) · A con `?employee_id=` |
| GET | `/v1/orgs/{orgId}/stats/overview` | A |
| GET | `/v1/orgs/{orgId}/stats/clients` · `/stats/employees` | A |
| GET | `/v1/orgs/{orgId}/stats/overview.csv` · `/stats/clients.csv` · `/stats/employees.csv` | A |

**Estadísticas de cliente y empleado** (implementado, T65). `GET …/stats/me` (cualquier miembro, sus tickets) y `GET …/stats/employee` (`employee` u `org_admin`, sus canjes; el `org_admin` puede pedir otro con `?employee_id=`). Filtros: `from` (inclusivo), `to` (exclusivo), `granularity=day|week|month` (`day` por defecto), `location_id`, `employee_id` (no en `/me`), `client_id`, `ticket_type_id`; nunca amplían lo que ve el rol. Ambas responden `{ timezone, granularity, total_redemptions, series: [{ period: 'YYYY-MM-DD', redemptions }] }` con los canjes vigentes (sin los revertidos) agrupados en la zona horaria de la organización, semanas desde el lunes y sin los periodos vacíos. `/me` añade `tickets { active, redeemed, expired, voided }` (estado actual) y `/employee` añade `clients: [{ client { id, name }, redemptions }]`.

**Resumen de la organización** (implementado, T66; `org_admin`). `GET …/stats/overview` admite los mismos filtros (también `employee_id`) y responde `{ timezone, granularity, totals: { issued, redeemed, expired, voided }, series: [{ period, issued, redeemed, expired, voided }] }`. Cada cifra va en el periodo de su propio instante, al que se aplican `from` y `to`: emisión, canje vigente (canjes, no tickets), caducidad ya cumplida y anulación. `client_id` y `ticket_type_id` filtran las cuatro; `location_id` y `employee_id` solo filtran `redeemed`. Los periodos con las cuatro cifras a cero no aparecen.

**Rankings de la organización** (implementado, T67; `org_admin`). `GET …/stats/clients` responde `{ items: [{ client { id, name }, active_tickets, redemptions, last_redemption_at }], next_cursor }` con todos los clientes no dados de baja; `sort=redemptions|balance|last_redemption|name`, `no_balance=true`, `inactive_days=N` (sin canje vigente en N días, o nunca). `from`, `to`, `location_id` y `employee_id` solo cambian `redemptions`; `ticket_type_id` afecta también a saldo y último canje. `GET …/stats/employees` responde `{ timezone, granularity, items: [{ employee { id, name }, redemptions, series }], next_cursor }` con el personal actual (aunque tenga cero) y quien ya no lo es pero canjeó en el periodo; `sort=redemptions|name`. En ambos, `order=asc|desc`, `limit` (1–100, 50) y `cursor` (desplazamiento ligado a `sort` y `order`).

**Exportación CSV** (implementado, T116, RF-STAT-07; `org_admin`). `GET …/stats/overview.csv`, `/stats/clients.csv` y `/stats/employees.csv` descargan los mismos informes que las rutas JSON, con los mismos filtros, `sort` y `order`, pero completos: sin `limit` ni `cursor`. UTF-8 con BOM, coma, CRLF, cabecera fija (`period,issued,redeemed,expired,voided` más una fila `total`; `client_id,name,active_tickets,redemptions,last_redemption_at`; `employee_id,name,redemptions`). Los textos que empiezan por `=`, `+`, `-` o `@` llevan un `'` delante para que la hoja de cálculo no los ejecute. Cada descarga queda en `audit_log` (`stats.exported`). La web la ofrece con un botón «Exportar CSV» por informe en `/o/:orgId/stats` (T117).

### Mensajería y notificaciones

| Método | Ruta | Rol mín. |
|---|---|---|
| GET/POST | `/v1/orgs/{orgId}/conversations` | GET: C (propias) · A (todas); POST: solo C (implementado, T80) |
| GET | `/v1/orgs/{orgId}/conversations/{id}/messages` | participante (C titular) o A (implementado, T81) |
| POST | `/v1/orgs/{orgId}/conversations/{id}/messages` | participante (C titular) o A (implementado, T81) |
| PATCH | `/v1/orgs/{orgId}/conversations/{id}` | cerrar: C titular o A · reabrir: solo C titular (implementado, T80) |
| GET | `/v1/notifications` (`?limit=`, `?cursor=`, `?unread=true`) · POST `/v1/notifications/{id}/read` · POST `/v1/notifications/read-all` | usuario (implementado, T76) |
| POST/DELETE | `/v1/me/push-devices` | usuario (implementado, T79 y T123) |
| GET | `/v1/events` | usuario (SSE; implementado, T77) |

**Notificaciones in-app** (implementado, T76, RF-NTF-01). Rutas de cuenta, sin organización: cada persona ve y marca solo las suyas (una ajena responde 404). `GET /v1/notifications` responde `{ items, next_cursor }` de la más reciente a la más antigua; cada ítem es `{ id, type, title, body, link, data, organization_id, read_at, created_at }` (`type`: `ticket.granted` al emitir tickets al cliente, `ticket.redeemed` al canjearle uno `message.received` al recibir un mensaje (T81) y `membership.updated` al añadirte a mano a una organización (T103); `link` relativo de la web; `data` solo ids). `POST …/{id}/read` devuelve la notificación leída (idempotente) y `POST …/read-all` responde `{ updated }`. Se crean en la misma transacción que la emisión o el canje.

**Conversaciones y mensajes** (implementado, T80 y T81, RF-MSG-01 a 05). `POST …/conversations` (solo `client`) con `{ category: 'question' | 'complaint', subject (1–120), ticket_id? | redemption_id? }` responde 201 con `{ id, category, subject, status, client { id, name }, ticket_id, redemption_id, created_at, updated_at, closed_at }`; la referencia es opcional, única y debe ser un ticket o canje propio de esa organización (si no, 422 `VALIDATION_ERROR`). `GET …/conversations` (`?status=open|closed`, `?category=`, `?limit=`, `?cursor=`) lista de la más reciente a la más antigua: el cliente, las suyas; el `org_admin`, todas. `PATCH …/conversations/{id}` con `{ status }`: cierra el cliente titular o el `org_admin`; reabre solo el cliente titular (el admin recibe 403 `FORBIDDEN_ROLE`); repetir el estado no cambia nada; una conversación ajena responde 404. Los empleados no participan: lista y alta, 403; una concreta, 404. Esquemas en `src/contract/conversations.ts`. **Mensajes** (T81): `POST …/conversations/{id}/messages` con `{ body }` (1–2000 caracteres, se recorta) responde 201 con `{ id, conversation_id, author { id, name, role: 'client' | 'org_admin' }, body, created_at }`; `GET …/messages` (`?limit=`, `?cursor=`) responde `{ items, next_cursor }` del **más antiguo al más reciente**. Participan el cliente titular y los `org_admin`; el resto, 404. Una conversación cerrada se lee pero no admite mensajes (409 `CONVERSATION_CLOSED`). Cada mensaje notifica al otro lado (`message.received`, `link` `/o/{orgId}/conversations/{id}`, `data { conversation_id, message_id }`, sin el texto) y emite el evento SSE `message.created`. Anti-spam: 10 mensajes/min por usuario y conversación y 5 conversaciones abiertas por cliente y organización (429 `RATE_LIMITED`; abrir o reabrir por encima del tope también).

**Push** (Web Push con VAPID; implementado, T79 y T123, RF-NTF-02, [ADR-018](16-decisiones-adr.md)). `POST /v1/me/push-devices` con `{ endpoint, keys: { p256dh, auth } }` (se puede mandar `PushSubscription.toJSON()` tal cual; `expirationTime` se ignora) registra la suscripción de este navegador y responde 201 `{ id, created_at, last_seen_at }` (nunca devuelve endpoint ni claves; idempotente; si era de otra cuenta, pasa a esta). El `endpoint` debe ser HTTPS público en el puerto 443, sin IP literal (422 si no). `DELETE /v1/me/push-devices` con `{ endpoint }` la da de baja (204, idempotente). Tras cada notificación in-app, el worker envía el push cifrado con `{ title, body, data: { notification_id, type, link } }` (`link` es una ruta de la web), `TTL` de un día y `Urgency` `high` al canjear; borra las suscripciones que responden 404/410. La clave pública está en `GET /v1/app-config` (`vapid_public_key`, `null` sin configurar). Esquemas en `src/contract/notifications.ts` y `app-config.ts`.

**Eventos en tiempo real** (implementado, T77, RF-RDM-06, ADR-012). `GET /v1/events` abre un stream `text/event-stream` de la persona autenticada (cookie o Bearer; 401 sin sesión), con `: heartbeat` cada 25 s. Cada evento lleva `id` (el de la notificación que lo origina), `event` y `data` JSON: `notification.created` (la notificación completa), `ticket.redeemed` (`{ ticket_id, ticket_type_id, organization_id }`, al titular tras confirmar el canje) y `ticket.granted` (`{ batch_id, ticket_type_id, quantity, organization_id }`); `message.created` (`{ conversation_id, message_id, organization_id }`) lo emite la mensajería (T81) al otro lado de la conversación. Con la cabecera `Last-Event-ID` se reenvían, best-effort, los eventos de las notificaciones posteriores. Máximo 5 streams por usuario y proceso (se cierra el más antiguo) y vida máxima de 15 min por stream: el navegador reconecta solo. Esquemas en `src/contract/events.ts`.

### Plataforma (solo `platform_admin`, MFA reciente)

Orden de las guardias en todo `/v1/platform/*`: sesión (401) → `platform_admin` (`FORBIDDEN_ROLE` 403) → términos aceptados (`TERMS_NOT_ACCEPTED` 403) → **MFA reciente** (`AUTH_MFA_REQUIRED` 401 si el usuario no tiene MFA, la sesión no tiene `mfa_verified_at` o ésta supera `PLATFORM_MFA_MAX_AGE_MIN`, 720 min por defecto). El cliente la renueva con `POST /v1/auth/mfa/reverify`. Implementado en la fase 1: `GET/POST /v1/platform/orgs`, `PATCH /v1/platform/orgs/{id}` y `PATCH .../plan`. `GET /v1/platform/orgs` pagina por cursor opaco (`?limit=` 1–100, 50 por defecto; `?cursor=`; `?q=` busca por nombre o slug sin distinguir mayúsculas) y responde `{ items, next_cursor }`; un cursor manipulado da `VALIDATION_ERROR`.

| Método | Ruta |
|---|---|
| GET/POST | `/v1/platform/orgs` (cada organización lleva `closed_at`, nulo si no está cerrada; T126; `POST` admite `admin_email`: invita al primer `org_admin`) |
| GET/POST | `/v1/platform/org-invitations` |
| POST | `/v1/platform/orgs/{id}/admin-invitations` (reinvitar al primer `org_admin`; 201 con enlace, 404 si cerrada) |
| DELETE | `/v1/platform/org-invitations/{id}` (revocar; 204, o 404) |
| GET | `/v1/platform/orgs/{id}/export` (ZIP con `organization.json` y un CSV por tabla de la organización; auditado; 404 si desconocida o purgada; T113) |
| PATCH | `/v1/platform/orgs/{id}` (suspender, reactivar, cerrar) |
| PATCH | `/v1/platform/orgs/{id}/plan` (cambiar plan; 409 `PLAN_LIMIT_REACHED` si el uso no cabe) |
| GET | `/v1/platform/users` (`?q=` nombre o email, cursor) |
| GET/PATCH | `/v1/platform/users/{id}` (detalle con memberships; bloquear, desbloquear, forzar cambio de contraseña, resetear MFA) |
| GET | `/v1/platform/redemptions` (`?org_id=` obligatorio, `code`, `from`, `to`, cursor) |
| POST | `/v1/platform/redemptions/{id}/reverse` (motivo) |
| GET | `/v1/platform/audit` |
| POST | `/v1/platform/impersonate` (fase S) |

**Localizar canjes** (implementado, T100). `GET /v1/platform/redemptions?org_id=&code=&from=&to=&limit=&cursor=` (MFA reciente; `org_id` obligatorio, 404 si no existe; `code` = código corto del ticket, sin distinguir mayúsculas) responde `{ items, next_cursor }`, del más reciente al más antiguo: `id`, `redeemed_at`, `qr_kind`, `ticket { id, short_code, ticket_type }`, `client`, `employee`, `location` y `reversal { id, reverted_at }` o `null`. Sin IP, dispositivo ni motivo de la reversión (D60). El `id` sirve para la reversión.

**Reversión de canjes** (implementado, T54). `POST /v1/platform/redemptions/{id}/reverse` `{ reason }` (10–500 caracteres) responde 201 `{ id, redemption_id, reverted_at, ticket: { id, status } }`. No modifica el canje: añade la reversión, el evento `redemption_reverted` y la auditoría `ticket.redemption_reverted` (sin el motivo), y el ticket vuelve a `active`, o a `expired` si ya venció; el QR impreso vuelve a valer. Canje desconocido → 404; ya revertido → 409 `REDEMPTION_ALREADY_REVERTED`. La `Idempotency-Key` del canje revertido sigue devolviéndolo (`replayed: true`); para volver a canjear hace falta otra.

**Usuarios de plataforma** (implementado, T34). `GET /v1/platform/users` responde `{ items, next_cursor }` y el detalle añade `memberships` (sin las dadas de baja). `PATCH` admite `{ status?: "active"|"blocked", force_password_change?: true, reset_mfa?: true }` (al menos uno) y responde el detalle; toda acción efectiva revoca las sesiones de la cuenta (desbloquear no las recupera) y se audita. Forzar el cambio anula la contraseña y envía un enlace de recuperación (1 h). Sobre la cuenta propia, una borrada o forzar el cambio en una bloqueada → `VALIDATION_ERROR`.

**Auditoría** (implementado, T35). `GET /v1/platform/audit?org_id=&actor_id=&action=&from=&to=&limit=&cursor=` responde `{ items, next_cursor }`, de la entrada más reciente a la más antigua: `id`, `at`, `actor_id`, `impersonator_id`, `organization_id`, `action`, `entity`, `entity_id`, `metadata` (solo claves admitidas) e `ip`. Filtros combinables; `action` exacta; `from` inclusivo y `to` exclusivo (ISO 8601 con zona; `from > to` → `VALIDATION_ERROR`). Los eventos `auth.*` y `user.*` no tienen organización, así que `org_id` los excluye.

**Invitaciones de plataforma** (implementado, T28). `POST /v1/platform/org-invitations` `{ email, plan, organization_name? }` responde 201 `{ id, kind, email, plan, organization_id, organization_name, expires_at, created_at, link }`. `POST /v1/platform/orgs` con `admin_email` añade a la organización `admin_invitation: { id, email, expires_at, link }`. El enlace **solo** aparece en esas dos respuestas. `GET` pagina por cursor las pendientes emitidas por la plataforma (`org_onboarding` y primer `org_admin`), sin enlace. El email se encola en la misma transacción. **Reinvitar al primer `org_admin`** (implementado, T97): `POST /v1/platform/orgs/{id}/admin-invitations` `{ email }` responde 201 `{ id, email, expires_at, link }` (enlace solo ahí); revoca las invitaciones de plataforma sin usar a ese email en la organización, audita y encola el email; organización cerrada o desconocida → 404, email ya miembro → `VALIDATION_ERROR`. Las rutas de plataforma que envían correo llevan el límite `AUTH_RATE_LIMIT_MAX`.

### Sistema

| Método | Ruta |
|---|---|
| GET | `/healthz` (liveness) · `/readyz` (BD) |
| GET | `/v1/app-config` (versión mínima y clave pública VAPID: `{ min_app_version, vapid_public_key }`) |
| POST | `/v1/contact` (pública, D132): `{ name, email, topic, message, website? }` → 204. `topic`: `signup`, `question`, `suggestion`, `complaint`; `website` es un señuelo; 5 envíos por IP y hora y tope diario |
| POST | `/v1/me/contact` (sesión, D132): `{ topic, message }` → 204; nombre y email salen de la sesión |

## Códigos de error de dominio (selección)

| `code` | HTTP | Significado |
|---|---|---|
| `AUTH_INVALID_CREDENTIALS` | 401 | Credenciales incorrectas (mensaje genérico) |
| `AUTH_MFA_REQUIRED` | 401 | Ruta de plataforma sin MFA activo o sin verificación reciente (el login con MFA ya no lo usa: responde `mfa_required`) |
| `AUTH_MFA_INVALID` | 401 | Código TOTP o de recuperación incorrecto o ya usado, o sin alta previa |
| `AUTH_TOKEN_INVALID` | 410 | Token de recuperación, verificación o `mfa_token` falso, usado, caducado o agotado |
| `FORBIDDEN_ROLE` | 403 | Rol insuficiente en la organización |
| `ORG_SUSPENDED` | 403 | Organización suspendida |
| `QR_INVALID` / `QR_EXPIRED` | 422 | Firma incorrecta / token dinámico caducado |
| `QR_STATIC_REVOKED` | 422 | QR impreso invalidado por regeneración, o la organización no permite el QR impreso |
| `LOCATION_REQUIRED` | 422 | Falta `location_id` o el empleado no está asignado a esa sede |
| `TERMS_NOT_ACCEPTED` | 403 | Hay que aceptar la versión vigente de términos |
| `TICKET_NOT_ACTIVE` | 409 | Anulado, caducado o no activo |
| `TICKET_ALREADY_REDEEMED` | 409 | Ya canjeado |
| `REDEMPTION_ALREADY_REVERTED` | 409 | El canje ya está revertido (solo se revierte una vez) |
| `TICKET_WRONG_ORG` | 422 | Ticket de otra organización |
| `SELF_REDEMPTION_FORBIDDEN` | 403 | Auto-canje |
| `LAST_ADMIN` | 409 | Operación dejaría la organización sin admin |
| `CONVERSATION_CLOSED` | 409 | La conversación está cerrada: no admite mensajes (T81) |
| `PLAN_LIMIT_REACHED` | 409 | Se alcanzó el límite de sedes, empleados o clientes del plan |
| `INVITATION_INVALID` | 410 | Caducada, usada o revocada |
| `RATE_LIMITED` | 429 | Demasiadas peticiones |
| `APP_UPGRADE_REQUIRED` | 426 | Versión de app no soportada |

## Seguridad específica de la API

- Respuestas de `login`/`forgot`/`invitation` no revelan si un email existe.
- La web llama a `/v1` en su propio dominio (proxy de Caddy; en desarrollo, de Vite): no usa CORS y las cookies de sesión y CSRF son de ese dominio. El dominio propio de la API queda para la monitorización y posibles clientes futuros.
- CORS restringido a los orígenes de la variable `CORS_ORIGINS` (lista separada por comas; vacía = sin CORS), con `@fastify/cors`: sin uso hoy (la web va por el mismo origen); previsto por si algún día hay otro origen (la app nativa quedó descartada, [ADR-018](16-decisiones-adr.md)).
- Cabeceras: HSTS, `X-Content-Type-Options`, CSP estricta en la web, `Referrer-Policy`.
- Tamaño máximo de cuerpo ajustado por ruta; validación Zod en todas las entradas.
- Todas las consultas parametrizadas (Drizzle); prohibido SQL por concatenación.
