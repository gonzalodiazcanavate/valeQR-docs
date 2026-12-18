# 05 — Modelo de dominio y de datos

Base de datos: PostgreSQL. Identificadores: **UUID v7** (ordenables por tiempo, no enumerables). Fechas: `timestamptz` en UTC. Nombres en `snake_case`, inglés.

## Diagrama

```mermaid
erDiagram
    users ||--o{ memberships : tiene
    organizations ||--o{ memberships : agrupa
    organizations ||--o{ locations : "tiene sedes"
    locations ||--o{ redemptions : "se canjea en"
    memberships ||--o{ membership_locations : "asignada a"
    users ||--o{ terms_acceptances : acepta
    organizations ||--o{ invitations : emite
    organizations ||--o{ tickets : posee
    users ||--o{ tickets : "titular (client)"
    tickets ||--o| redemptions : "se canjea en"
    redemptions ||--o{ redemption_reversals : "revierte"
    users ||--o{ redemptions : "canjea (employee)"
    organizations ||--o{ conversations : recibe
    users ||--o{ conversations : abre
    conversations ||--o{ messages : contiene
    users ||--o{ notifications : recibe
    users ||--o{ sessions : abre
    users ||--o{ auth_tokens : "tokens de un solo uso"
    users ||--o{ push_devices : registra
    users ||--o{ audit_log : actor
```

## Tablas

### Identidad y tenancy

| Tabla | Campos principales | Notas |
|---|---|---|
| `users` | `id`, `email` (citext, único), `password_hash` (argon2id), `name`, `phone`, `locale`, `avatar_key`, `is_platform_admin`, `email_verified_at`, `mfa_secret_enc`, `mfa_enabled_at`, `mfa_last_step`, `failed_login_count`, `locked_until`, `status` (`active`/`blocked`/`deleted`), `created_at`, `deleted_at` | Un único usuario global por email. `mfa_secret_enc` guarda el secreto TOTP cifrado (AES-256-GCM, `v1.<iv>.<tag>.<cifrado>`); con `mfa_enabled_at` nulo es un alta pendiente. `mfa_last_step` es el último paso TOTP aceptado (anti-repetición). `failed_login_count` y `locked_until` implementan el bloqueo progresivo |
| `organizations` | `id`, `name`, `slug` (único), `legal_name`, `tax_id`, `vertical`, `timezone`, `status` (`active`/`suspended`/`closed`), `plan`, `settings` (jsonb), `created_at` | `vertical` = `driving_school` inicialmente. `plan` (`basic`/`advanced`/`professional`, por defecto `basic`) fija los límites de sedes, empleados y clientes (ver RF-PLAT-11); solo lo modifica la plataforma. La facturación queda fuera de la aplicación. `settings` guarda `require_mfa` (por defecto `false`), `allow_static_qr` (`true`) y `default_expiry_days` (`null`); el `org_admin` solo puede cambiar `name`, `timezone` y `settings` (política RLS y trigger, migración `0007`) |
| `locations` | `id`, `organization_id`, `name`, `address`, `active`, `created_at` | Sedes. Toda organización tiene al menos una: se crea la sede «Principal» al dar de alta la organización (y la migración `0023` la dio a las existentes; D116 en [17](17-riesgos-y-preguntas-abiertas.md)). Atributo, no límite de permisos |
| `membership_locations` | `membership_id`, `location_id` | Sedes asignadas a un empleado/`org_admin` |
| `terms_acceptances` | `id`, `user_id`, `document` (`terms`/`privacy`), `version`, `accepted_at`, `ip` | Se vuelve a pedir si cambia la versión (RF-AUTH-10); `terms_accepted` = hay aceptación de la versión vigente de ambos documentos. RLS por usuario |
| `memberships` | `id`, `organization_id`, `user_id`, `role` (`client`/`employee`/`org_admin`), `status` (`active`/`suspended`/`removed`), `created_at`, `removed_at` | Único `(organization_id, user_id)`. Borrado lógico |
| `invitations` | `id`, `kind` (`org_onboarding`/`member`), `organization_id` (nullable en onboarding), `email`, `role`, `token_hash`, `expires_at`, `used_at`, `used_by`, `revoked_at`, `invited_by`, `payload` (jsonb) | Token aleatorio 256 bit; solo se guarda su hash. Un solo uso. `payload`: en `org_onboarding`, `plan` y nombre sugerido; `source: platform` en la del primer `org_admin` creada por la plataforma |
| `sessions` | `id`, `user_id`, `token_hash`, `device_label`, `ip`, `user_agent`, `mfa_verified_at`, `created_at`, `last_used_at`, `expires_at`, `revoked_at` | Sesiones opacas en servidor. `mfa_verified_at` (nulo si se abrió sin MFA) alimenta la guardia de «MFA reciente»; `device_label` se deduce de `User-Agent`/`X-Client` |
| `mfa_recovery_codes` | `id`, `user_id`, `code_hash`, `used_at`, `created_at` (`UNIQUE (user_id, code_hash)`) | Códigos de recuperación de MFA (T110, migración `0014`): 10 por conjunto, solo el SHA-256; `used_at` marca el código gastado. Tabla de plataforma (RLS por usuario). Regenerar, desactivar MFA o resetearlo (T34) borra el conjunto |
| `auth_tokens` | `id`, `user_id`, `purpose` (`password_reset`/`email_verification`/`password_set`/`mfa_login`/`email_change`), `token_hash` (único), `expires_at`, `used_at`, `attempts`, `new_email` (solo `email_change`: la dirección pendiente), `created_at` | Sustituye a las tablas previstas `password_resets`/`email_verifications`. Tabla de plataforma (sin `organization_id`; RLS por usuario o contexto de plataforma). Solo se guarda el SHA-256 del token; un solo uso. Caducidad: 1 h (`password_reset`), 48 h (`email_verification`), 5 min (`mfa_login`, máx. 5 intentos). `password_set` reservado (T30) |

### Tickets (núcleo del negocio)

| Tabla | Campos principales | Notas |
|---|---|---|
| `ticket_types` | `id`, `organization_id`, `name`, `description`, `utility`, `metadata` (jsonb, clave/valor libres), `default_validity_days` (nullable: hereda el de la organización, D15), `active`, `created_at` | Definidos por la organización (RF-TKT-07). No se crea ningún tipo por defecto: el primero lo crea el `org_admin` (D116) |
| `tickets` | `id`, `organization_id`, `client_id` (→ users), `ticket_type_id`, `metadata` (jsonb, copia del tipo al emitir), `status`, `granted_by`, `granted_at`, `expires_at` (nullable), `note`, `batch_id`, `short_code`, `static_qr_version` (int) | `status` es una **proyección** del libro de eventos. `short_code` único por organización (RF-RDM-07). `static_qr_version` se incrementa al regenerar el QR impreso (RF-TKT-12) |
| `redemptions` | `id`, `ticket_id` (FK), `organization_id`, `location_id`, `client_id`, `employee_id`, `redeemed_at`, `qr_kind` (`dynamic`/`static`), `device_id`, `idempotency_key`, `ip` | **Append-only**. Sin `UPDATE`/`DELETE` (permisos de BD + trigger). `location_id` es nulo si el canje se hizo sin sede (organización sin sedes activas, o con una sola no asignada a quien canjea; migración `0013`). `idempotency_key` es única por organización y empleado. `device_id` es una etiqueta del cliente HTTP, no un identificador de aparato |
| `redemption_reversals` | `id`, `redemption_id` (único), `reverted_by` (platform admin), `reason`, `reverted_at` | **Append-only**. Una reversión devuelve el ticket a `active` (si no ha caducado) |
| `ticket_events` | `id`, `ticket_id`, `type` (`granted`/`redeemed`/`redemption_reverted`/`voided`/`expired`/`static_qr_regenerated`), `actor_id`, `data`, `at` | Libro de eventos append-only; base de estadísticas y reconstrucción |

### Comunicación

| Tabla | Campos principales |
|---|---|
| `conversations` | `id`, `organization_id`, `client_id`, `subject` (1–120), `category` (`question`/`complaint`), `ticket_id`, `redemption_id` (nulos; como mucho uno, siempre propio del cliente), `status` (`open`/`closed`), `created_at`, `updated_at`, `closed_at`, `closed_by` (implementada, T80; RLS por organización; sin `DELETE`; `ticket_id` e `redemption_id` en lugar de `related_*`) |
| `messages` | `id`, `organization_id`, `conversation_id`, `author_id`, `body` (1–2000), `created_at` (tabla creada en T80 con RLS por organización y clave compuesta con la conversación; rutas, notificación `message.received` y anti-spam en T81; no se editan ni se borran; el autor es el titular o un `org_admin`, y su rol se deduce de la conversación; los acuses `read_by_*` quedan fuera de T80/T81) |
| `notifications` | `id`, `user_id`, `organization_id` (nulo en las de cuenta), `type`, `title`, `body`, `link`, `data` (jsonb), `created_at`, `read_at` (implementada, T76; RLS por usuario) |
| `push_devices` | `id`, `user_id`, `endpoint` (único), `p256dh`, `auth`, `created_at`, `last_seen_at` (suscripciones Web Push del navegador, T79 y T123; de cuenta, sin `organization_id`; RLS por usuario; una suscripción tiene un solo dueño); el `endpoint` y las claves nunca se devuelven |
| `notification_prefs` | `user_id`, `type`, `channel`, `enabled` |

### Transversales

| Tabla | Campos principales | Notas |
|---|---|---|
| `audit_log` | `id`, `at`, `actor_id`, `impersonator_id`, `organization_id`, `action`, `entity`, `entity_id`, `metadata`, `ip` | Append-only. Sin datos sensibles en `metadata` |
| `idempotency_keys` | `key`, `user_id`, `route`, `request_hash`, `response`, `created_at` | TTL 24 h. PK `(user_id, key, route)`; `route` incluye la organización. La usa la emisión de tickets (T47). El canje no: su clave vive en `redemptions` |
| esquema `pgboss` (pg-boss) | gestionado por la librería | Cola de trabajos (emails, push, caducidades). Lo instala `pnpm migrate` con el rol propietario y concede permisos a `autoqr_app`; sin RLS, así que el payload lleva ids y no datos dependientes de la organización |

## Estados del ticket

```mermaid
stateDiagram-v2
    [*] --> active: granted
    active --> redeemed: redemption (employee)
    active --> voided: void (org_admin)
    active --> expired: expires_at alcanzado (job)
    redeemed --> active: redemption_reverted (platform_admin) y no caducado
    redeemed --> expired: redemption_reverted y ya caducado
    voided --> [*]
    expired --> [*]
```

## Invariantes (deben ser tests)

1. Un ticket tiene como máximo **una** redención no revertida (`UPDATE tickets SET status='redeemed' WHERE id=$1 AND status='active' RETURNING` dentro de la misma transacción que inserta en `redemptions`).
2. `redemptions.organization_id = tickets.organization_id` y el empleado tiene membership `employee`/`org_admin` activa en ella.
3. `redemptions.employee_id <> redemptions.client_id` (sin auto-canje).
4. `redemptions` y `redemption_reversals`, `ticket_events` y `audit_log` no admiten `UPDATE`/`DELETE` por parte del rol de la aplicación.
5. Una organización nunca se queda sin `org_admin` activo.
6. El cliente titular debe tener membership activa en la organización del ticket al emitirlo.
7. `redemptions.location_id`, si no es nulo, pertenece a la misma organización y el empleado está asignado a esa sede. Es obligatorio si la organización tiene más de una sede activa.
8. Un QR estático solo es válido si su `static_qr_version` coincide con la del ticket y la organización permite el QR impreso (`allow_static_qr`).

## Multi-tenancy

- Esquema único, columna `organization_id` en todas las tablas de negocio.
- **Row Level Security** de PostgreSQL con `current_setting('app.org_id')` fijado por transacción desde el middleware. Es una defensa en profundidad: un bug de la aplicación no debe poder cruzar organizaciones.
- La aplicación se conecta con un rol sin `BYPASSRLS`; solo el rol de migraciones/operaciones lo tiene.

## Borrado y retención (RGPD)

- Borrado de cuenta (T83, `DELETE /v1/me`): `users` se **anonimiza** (`name='Usuario eliminado'`, email `deleted-‹id›@deleted.invalid` irrecuperable, sin teléfono, avatar, contraseña ni MFA, `status='deleted'`, `deleted_at`). Se **borran** sus sesiones, tokens de un solo uso, códigos de recuperación MFA, dispositivos push, notificaciones, claves de idempotencia y sedes asignadas; sus memberships pasan a `removed`; las invitaciones a su email quedan sin email y revocadas; la IP de sus aceptaciones de términos se anula (la aceptación se conserva). Los registros del libro (`redemptions`, `redemption_reversals`, `ticket_events`, `audit_log`; append-only) se conservan referenciando al usuario anonimizado, por interés legítimo contable/de auditoría de la organización; solo guardan su id y datos técnicos (IP, dispositivo), sin email ni nombre. Un `org_admin` único de una organización activa o el único `platform_admin` no puede borrarse (`LAST_ADMIN`).
- Mensajes de un usuario anonimizado: sus conversaciones como cliente se cierran y el asunto y el texto de todos sus mensajes (y de los de esas conversaciones) se sustituyen por «[Contenido eliminado]». Los tickets del usuario pierden la nota y los activos se anulan (`ticket_events` `voided`, motivo `account_deleted`). Decisión D108 en [17](17-riesgos-y-preguntas-abiertas.md).
- Baja de organización (T113, D119): `status='closed'` y `closed_at`; la plataforma puede exportar sus datos (ZIP de CSV, `GET /v1/platform/orgs/{id}/export`); a los **5 años** el job diario `organizations.purge` la purga: vacía nombre y datos fiscales (`purged_at`), borra logo, invitaciones y notificaciones, quita notas, metadatos de tickets, direcciones de sedes y texto de mensajes, y anonimiza (como el borrado de cuenta) las cuentas que solo pertenecían a ella. El libro y `audit_log` se conservan sin datos personales. Usuarios y empleados inactivos (T125, D122): mismo plazo de 5 años sin actividad (`users.last_seen_at`, como mucho una escritura al día); el job diario `accounts.purge-inactive` avisa por email 30 días antes y anonimiza a quienes no vuelven, salvo `platform_admin` y el último `org_admin` de una organización activa.
- Retención: sesiones caducadas o revocadas 30 días; idempotency keys 24 h (las del canje se conservan con el canje); tokens de un solo uso e invitaciones vencidos 30 días; audit_log 24 meses (revisable). Una purga diaria del worker (T112) aplica todo esto **salvo `audit_log`**, que es append-only y no se purga hasta fijar el plazo con el asesor ([17](17-riesgos-y-preguntas-abiertas.md), D102). Canjes, reversiones y eventos de ticket no se purgan.

## Índices relevantes

- `tickets (organization_id, client_id, status)`
- `tickets (organization_id, status, expires_at)`
- `tickets (expires_at) WHERE status='active'` para el job de caducidad, que recorre todas las organizaciones (T49)
- `redemptions (organization_id, redeemed_at)`, `(organization_id, employee_id, redeemed_at)`, `(organization_id, client_id, redeemed_at)`
- `redemptions (organization_id, location_id, redeemed_at)`
- `memberships (user_id) WHERE status='active'`
- `notifications (user_id, created_at DESC, id DESC)` y parcial `WHERE read_at IS NULL` (T76)
- `audit_log (organization_id, at)` y `(at, id)` para la auditoría global de plataforma

Estadísticas: consultas directas con agregaciones sobre estos índices; si el volumen lo requiere, vistas materializadas o tabla `stats_daily` actualizada por job (ver [arquitectura](06-arquitectura.md)).
