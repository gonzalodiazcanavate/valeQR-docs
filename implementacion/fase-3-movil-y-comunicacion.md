# Fase 3 — Comunicación y web móvil (T75–T95, T123, T124, T127, T128)

Objetivo: notificaciones (in-app, SSE, email, Web Push), mensajería, perfil y borrado de cuenta, y la web instalable como PWA. **valeQR es solo web** ([ADR-018](../docs/16-decisiones-adr.md)): no hay app nativa (Capacitor, Android/iOS, tiendas) ni Firebase/FCM/APNs; las tareas T88–T94 quedan aplazadas. Salida: flujo completo en navegadores móviles reales (Chrome/Android y Safari/iOS, instalada como PWA). Proceso general en [README.md](README.md); reglas comunes de API y app al principio de [fase-2-nucleo.md](fase-2-nucleo.md).

Orden recomendado del resto de la fase: T81 → T82 → T83 → T84 → T85–T87 y, en paralelo, **T95 (PWA, prioritaria) → T123 (Web Push en la API) → T124 (suscripción Web Push en la app)**. T88–T94 (móvil nativo) están ⏸️ aplazadas por el [ADR-018](../docs/16-decisiones-adr.md).

---

## Notificaciones, mensajería y perfil (API)

### T75 — Contrato: esquemas de notificaciones, mensajería y perfil (⏸️ absorbida en T76)

> **Tarea retirada**: `valeQR-contract` ya no existe ([ADR-017](../docs/16-decisiones-adr.md)). No hay repo, rama, versión ni tag. Su alcance (los esquemas) se reparte entre las tareas de `api` T76–T83, cada una con «Sí: esquemas X en `src/contract/`»; las tareas de `app` que los consumen copian esos ficheros a su `src/contract/`.

- **Depende de**: T64

---

### T76 — API: notificaciones in-app

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/notificaciones`
- **Depende de**: T52
- **Requisitos**: RF-NTF-01 · **Leer**: `docs/data-and-tenancy.md`, `docs/worker.md`, skill `new-migration`

**Alcance**
- Sí: esquemas de notificación (tipo, título, cuerpo, enlace, `read_at`) en `src/contract/`; Migración `notifications` (`user_id`, `organization_id` nullable, tipo, datos, `read_at`; RLS por usuario). Servicio `notify(userId, …)` que inserta y encola entrega (push/email en tareas posteriores). `GET /v1/notifications?cursor=&unread=`, `POST /v1/notifications/{id}/read`, `POST /v1/notifications/read-all`. Notificar al cliente al emitir y al canjear.
**Verificación manual**: emitir un ticket y ver la notificación del cliente con curl; marcarla leída.
**Changelog**: `Añadido — Notificaciones in-app (T76, RF-NTF-01).`

---

### T77 — API: SSE y evento de canje

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/sse`
- **Depende de**: T76
- **Requisitos**: RF-RDM-06, ADR-012 · **Leer**: `docs/notifications.md` (creado en T76) · `valeQR-docs/docs/06-arquitectura.md` (SSE)

**Alcance**
- Sí: esquemas de tipos de evento SSE (`ticket.redeemed`, `ticket.granted`, `notification.created`, `message.created`) en `src/contract/`; `GET /v1/events` (SSE autenticado, heartbeat cada 25 s, `Last-Event-ID` best-effort). Difusión entre procesos con `LISTEN/NOTIFY` de PostgreSQL. Eventos `ticket.redeemed` (al titular, tras confirmar el canje) y `notification.created`. Límite de conexiones por usuario. Comprobar que Caddy no bufferiza (anotar en infra si hace falta).
**Verificación manual**: `curl -N localhost:3000/v1/events -H "Authorization: Bearer $TOKEN_CLIENTE"` en una terminal y canjear un ticket de ese cliente en otra → llega el evento.
**Changelog**: `Añadido — Eventos en tiempo real por SSE (T77, RF-RDM-06).`

> **Hecha** (2026-12-15). Ver `api/docs/events.md`. Para T84 (cliente): usar `EventSource('/v1/events')` (misma origen, cookie; en móvil, `fetch` con `Authorization: Bearer` y lectura del stream, porque `EventSource` no admite cabeceras); eventos `notification.created`, `ticket.redeemed` y `ticket.granted` (esquemas en `src/contract/events.ts`, a copiar en `app`); el `id` es el de la notificación, así que basta ignorar los repetidos; el servidor cierra cada stream a los 15 min y reconecta solo (el navegador reenvía `Last-Event-ID`); un 401 al reconectar significa sesión caducada; si no hay stream, sondeo de `GET /v1/notifications?unread=true`. `message.created` llegará con T81. Caddy ya envía `/v1/events` sin búfer.

---

### T78 — API: emails de tickets

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/emails-tickets`
- **Depende de**: T13, T76
- **Requisitos**: RF-TKT-09, RF-NTF-03 · **Leer**: `docs/email.md`, `docs/notifications.md`

**Alcance**
- Sí: email al recibir tickets (agrupado por emisión) y aviso de caducidad próxima (job diario: tickets que caducan en 7 días, sin repetir aviso). Plantillas nuevas.
**Verificación manual**: emitir tickets y ver el email en Mailpit; lanzar el job de aviso a mano.
**Changelog**: `Añadido — Emails de tickets recibidos y por caducar (T78, RF-TKT-09).`

> **Hecha** (2026-12-15). Ver `api/docs/tickets.md` y `api/docs/email.md`. Email `ticketsReceived` al emitir (uno por cliente y emisión, encolado en la misma transacción) y job diario `tickets.expiry-notice` (08:00 UTC; 7 días de antelación; marca `tickets.expiry_notified_at`, migración `0017`, requiere `pnpm migrate`). Sin cambios en `app` ni en la API pública.

---

### T79 — API: push (base: dispositivos, job y encolado desde `notify()`)

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/push`
- **Depende de**: T76
- **Requisitos**: RF-NTF-02 · **Leer**: `docs/notifications.md`, `docs/push.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`

**Alcance**
- Sí: esquema de registro de dispositivo push en `src/contract/`; migración `push_devices`; `POST/DELETE /v1/me/push-devices`; job `push.send` encolado por `notify()`; borra los tokens inválidos. Sin datos personales en el cuerpo del push más allá de lo imprescindible.
- No: el proveedor real. El primer proveedor fue FCM; el [ADR-018](../docs/16-decisiones-adr.md) lo sustituye por Web Push VAPID (T123).
**Verificación manual**: la de T123 (envío real a un navegador).
**Changelog**: `Añadido — Notificaciones push (T79, RF-NTF-02).`

> **✅ Base hecha; proveedor FCM sustituido por T123** (2026-12-15). Ver `api/docs/push.md`. Hecho y probado con proveedor y `fetch` falsos: tabla `push_devices` (migración `0018`, requiere `pnpm migrate`), `POST/DELETE /v1/me/push-devices`, job `push.send` encolado por `notify()`. El proveedor FCM actual y su forma de dispositivo (`platform` `android`/`ios`, `token`) se reemplazan en T123 por suscripciones Web Push (VAPID); el push lleva `data` `{ notification_id, type, link }`; esquemas en `src/contract/notifications.ts`.

---

### T80 — API: conversaciones

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/conversaciones`
- **Depende de**: T25
- **Requisitos**: RF-MSG-01, 03, 04 · **Leer**: `docs/org-context.md`, skill `new-migration`

**Alcance**
- Sí: esquemas de conversación (categoría `question`/`complaint`, estado, referencia opcional a ticket/canje) en `src/contract/`; migraciones `conversations` y `messages` (con `organization_id` y RLS). `GET/POST /conversations` (cliente: propias; admin: todas, filtros por estado y categoría), `PATCH /conversations/{id}` (cerrar: admin o cliente; reabrir: cliente). Referencia opcional a ticket o canje propio.
- No: mensajes (T81).
**Verificación manual**: el cliente abre una reclamación sobre un canje; el admin la lista.
**Changelog**: `Añadido — Conversaciones cliente ⇄ organización (T80, RF-MSG-01).`

---

### T81 — API: mensajes

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/mensajes`
- **Depende de**: T80
- **Requisitos**: RF-MSG-02, RF-MSG-05 · **Leer**: `docs/messaging.md` (creado en T80)

**Alcance**
- Sí: esquema de mensaje (texto ≤ 2000) en `src/contract/`; `GET/POST /conversations/{id}/messages` (participante o admin), notificación al otro lado (T76) y evento SSE. Anti-spam: rate limit por usuario y conversación, tamaño máximo, conversaciones abiertas por cliente limitadas.
**Verificación manual**: intercambio cliente ↔ admin con curl y superar el límite de frecuencia → 429.
**Changelog**: `Añadido — Mensajes con límites anti-spam (T81, RF-MSG-02, RF-MSG-05).`

> **Hecha** (2026-12-15). Ver `api/docs/messaging.md`. Para T85 y T86 (app; esquemas en `src/contract/conversations.ts`, a copiar en `app`, junto con el código `CONVERSATION_CLOSED` de `errors.ts`, el tipo de notificación `message.received` de `notifications.ts` y el evento `message.created` de `events.ts`): `GET/POST /v1/orgs/{orgId}/conversations/{id}/messages` (listado del más antiguo al más reciente, `next_cursor` hacia los nuevos; autor con `role` `client` u `org_admin`); conversación cerrada: solo lectura (409 `CONVERSATION_CLOSED`); 429 `RATE_LIMITED` por exceso de mensajes (10/min) o de conversaciones abiertas (5), también al reabrir. La notificación `message.received` lleva `link` `/o/{orgId}/conversations/{id}` (ruta que la app debe resolver) y `data { conversation_id, message_id }`; el evento SSE `message.created` avisa de que hay que recargar los mensajes. Sin migración nueva (variables `MESSAGE_RATE_LIMIT_MAX` y `MESSAGE_MAX_OPEN_CONVERSATIONS`). Decisiones en D106 de docs/17.

---

### T82 — API: perfil

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/perfil`
- **Depende de**: T16, T76
- **Requisitos**: RF-PRF-01, RF-PRF-02 · **Leer**: `docs/auth.md`

**Alcance**
- Sí: esquemas de perfil (`PATCH /me`: nombre, teléfono, idioma) y de cambio de email y contraseña en `src/contract/`; `PATCH /v1/me` (nombre, teléfono, idioma); cambio de contraseña (pide la actual, revoca las demás sesiones); cambio de email con reverificación en la dirección nueva y aviso a la antigua.
- No: avatar (subida de ficheros, aplazado).
**Verificación manual**: cambiar el email y confirmar desde Mailpit.
**Changelog**: `Añadido — Edición de perfil, email y contraseña (T82, RF-PRF-01, RF-PRF-02).`

> **Hecha** (2026-12-15). Ver `api/docs/auth.md` («Perfil»). Para T87 (app; esquemas en `src/contract/auth.ts`, a copiar en `app`: `updateProfileRequestSchema`, `profileResponseSchema`, `changePasswordRequestSchema`, `changeEmailRequestSchema`, `confirmEmailChangeRequestSchema` y `phone` en `authUserSchema`): `PATCH /v1/me` → `{ user }`; `POST /v1/me/password` `{ current_password, new_password }` → 204 (401 `AUTH_INVALID_CREDENTIALS` si la actual es incorrecta; las demás sesiones se cierran, la actual sigue); `POST /v1/me/email/change` `{ new_email, password }` → 204 (el email no cambia hasta confirmar; 429 si hay más de 5 en una hora); el enlace llega a la dirección nueva como `/confirmar-cambio-email?token=…` (ruta que la app debe resolver, pública) y llama a `POST /v1/auth/email/change/confirm` `{ token }` → 204 (410 `AUTH_TOKEN_INVALID`); al confirmar se cierran **todas** las sesiones: la pantalla debe llevar a iniciar sesión con el email nuevo. Migración `0020`. Decisiones en D107 de docs/17.

---

### T83 — API: borrado de cuenta

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/borrado-cuenta`
- **Depende de**: T82
- **Requisitos**: RF-AUTH-09 · **Leer**: `docs/auth.md`, `docs/data-and-tenancy.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, `legal/02-politica-de-privacidad.md`

**Alcance**
- Sí: esquema de borrado de cuenta (confirmación con contraseña) en `src/contract/`; `DELETE /v1/me` (contraseña + MFA si lo tiene): anonimiza `users` (email irrecuperable, nombre «Usuario eliminado», sin teléfono), `status = deleted`, revoca sesiones y push, memberships `removed`. El libro de canjes se conserva. Regla del último admin: rechazar si es el único `org_admin` de alguna organización.
**Verificación manual**: borrar una cuenta de cliente con canjes y comprobar en BD que los canjes siguen y los datos personales no.
**Changelog**: `Añadido — Borrado de cuenta con anonimización (T83, RF-AUTH-09).`

> **Hecha** (2026-12-16). Ver `api/docs/auth.md` («Borrado de cuenta»). Para T87 (app; esquema `deleteAccountRequestSchema` en `src/contract/auth.ts`, a copiar en `app`): `DELETE /v1/me` con cuerpo `{ password, code? }` → 204 (la sesión y las cookies desaparecen: llevar a la portada); 401 `AUTH_INVALID_CREDENTIALS` (contraseña), 401 `AUTH_MFA_REQUIRED` (pide el campo `code` si el usuario tiene MFA) o `AUTH_MFA_INVALID`; 409 `LAST_ADMIN` (único `org_admin` o `platform_admin`: explicar que debe nombrar a otro antes). Migración `0021`. Decisiones en D108 de docs/17.

---

### T123 — API: Web Push (VAPID) en lugar de FCM

- **Repo**: `valeQR-api` (y `valeQR-infra` para variables y secretos) · **Rama**: `v‹ver›/feat/web-push`
- **Depende de**: T79
- **Requisitos**: RF-NTF-02 · **Leer**: `docs/push.md`, `docs/notifications.md`, `docs/worker.md` · `valeQR-docs/docs/16-decisiones-adr.md` (ADR-018), `09-seguridad-y-privacidad.md`, `legal/02-politica-de-privacidad.md`

**Alcance**
- Sí: sustituir el proveedor FCM (`src/modules/push/fcm.ts`) por Web Push con VAPID, enviado desde el worker del VPS (sin cuentas de terceros). Suscripciones push del navegador en `push_devices` (migración que sustituye `platform`/`token` por `endpoint` único, `p256dh` y `auth`; el `endpoint` es el identificador y nunca se devuelve; RLS por usuario, igual que hoy). `POST /v1/me/push-devices` con `{ endpoint, keys: { p256dh, auth } }` (idempotente; si el endpoint era de otra cuenta, pasa a esta) y `DELETE` con `{ endpoint }`; esquemas actualizados en `src/contract/notifications.ts` (a copiar en `app`). Claves VAPID y `VAPID_SUBJECT` por configuración y secretos; el worker sin claves deja el push inactivo (como hoy sin FCM). Envío con la librería estándar `web-push` (cifrado `aes128gcm` RFC 8291 y firma VAPID RFC 8292 mantenidos y auditados; implementarlo a mano es fácil de equivocar); justificarlo en la ficha de la PR. Borrar la suscripción ante 404/410, reintentar fallos transitorios (5xx/429, con `Retry-After`), `TTL` y `Urgency` razonables. Carga mínima: título y cuerpo de la notificación in-app y `data` `{ notification_id, type, link }`.
- Infra (anotado aquí, se hace en esta tarea): quitar `FCM_SERVICE_ACCOUNT_JSON` y `FCM_DRY_RUN` de `compose/docker-compose.yml`, `.env.example` y `docs/secrets.md` y poner `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` (`mailto:`) con runbook de generación (`web-push generate-vapid-keys`) y de rotación (rotar invalida todas las suscripciones: los clientes se resuscriben al abrir la app). Exponer la clave pública VAPID a la app (p. ej. `GET /v1/app-config`).
- No: la suscripción desde el navegador (T124).
**Criterios de aceptación**
- [ ] Sin FCM en código, tests, config, Compose y documentación de `api` e `infra`.
- [ ] Tests con `fetch`/proveedor falsos: envío correcto, 404/410 borra la suscripción, 5xx reintenta, sin claves no hace nada, RLS de `push_devices`.
- [ ] Migración probada con datos previos (las filas FCM antiguas se descartan).
**Verificación manual**: generar claves VAPID, registrar con curl una suscripción real obtenida desde el navegador (DevTools) y emitir un ticket → llega el push; borrar la suscripción desde el navegador y reenviar → se borra en BD.
**Changelog**: `Cambiado — Push con Web Push (VAPID) en lugar de FCM (T123, RF-NTF-02).`
**Pasos manuales después**: generar las claves VAPID y ponerlas en el `.env` del worker del VPS (`valeQR-infra/docs/secrets.md`).

> **✅ Hecha** (2026-12-16). Ver `api/docs/push.md`. Probada en local con la API y el worker reales contra un servicio push falso (cifrado descifrado con una implementación aparte, firma VAPID, 410, `Retry-After`, bloqueo de un nombre que resuelve a loopback). Con T124 se probó el envío a Chromium por el servicio push de Google; falta la verificación manual en Chrome de escritorio y Android.

---

## Comunicación (app)

### T84 — App: notificaciones y SSE

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/notificaciones-ui`
- **Depende de**: T38, T77
- **Requisitos**: RF-NTF-01, RF-RDM-06

**Alcance**
- Sí: esquemas copiados de `valeQR-api/src/contract/` a `src/contract/` (ficheros idénticos). Campana con contador y panel de notificaciones; conexión SSE única que invalida consultas de React Query (tickets, canjes, notificaciones) y reconecta con *backoff*; la pantalla de QR del cliente se cierra con «¡Canjeado!» al recibir `ticket.redeemed`.
**Verificación manual**: cliente con el QR abierto en un navegador; el empleado canjea desde otro → la pantalla cambia al instante.
**Changelog**: `Añadido — Centro de notificaciones y actualización en tiempo real (T84).`

> **Hecha** (2026-12-16). Ver `app/docs/notifications.md`. Verificado en navegador con API y web locales (canje por API con la pantalla del QR abierta, cierre del stream por `SSE_MAX_AGE_SECONDS` y sesión caducada); no verificado a través de Caddy. Para T85 y T86: las consultas de mensajería van bajo `['org', orgId, 'conversations']`, que el evento `message.created` ya invalida. Decisiones en D109.

---

### T85 — App: mensajería (cliente)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mensajeria-cliente`
- **Depende de**: T38, T81
- **Requisitos**: RF-MSG-01, 03, 04

**Alcance**
- Sí: «Contactar» en el menú del cliente: lista de conversaciones, nueva (categoría, referencia opcional a ticket/canje desde su detalle), hilo, cerrar/reabrir.
**Verificación manual**: crear una reclamación desde el detalle de un canje.
**Changelog**: `Añadido — Mensajería para clientes (T85).`

> **Hecha** (2026-12-16). Ver `app/docs/messaging.md`. «Detalle de un canje»: no existe esa pantalla; el botón «Reclamar» está en cada canje del historial. Verificado en Chromium con API y web locales (la parte del `org_admin`, llamando a la API: aún no tiene pantalla); no verificado a través de Caddy ni en móviles reales. Para T86: abrir al `org_admin` la sección y la ruta `/o/:orgId/conversations/:id` (hoy solo `client`; su notificación `message.received` ya apunta ahí y lo devuelve a la entrada), adaptar el hilo (no reabre; el enlace al ticket propio es del cliente) y reutilizar las claves `['org', orgId, 'conversations', …]`. Decisiones en D110.

---

### T86 — App: mensajería (organización)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mensajeria-organizacion`
- **Depende de**: T85
- **Requisitos**: RF-MSG-02, 04

**Alcance**
- Sí: bandeja del `org_admin` con filtros (abiertas, reclamaciones), hilo, responder, cerrar; acceso al ticket/canje referenciado.
**Verificación manual**: responder la reclamación de T85 y verla en el cliente.
**Changelog**: `Añadido — Bandeja de mensajes de la organización (T86).`

> **Hecha** (2026-12-16). Ver `app/docs/messaging.md`. Verificado en Chromium con API y web locales (reclamación creada por el cliente y respondida por el `org_admin` en «Gimnasio Otra»); no verificado a través de Caddy ni en móviles reales. Decisiones en D111.

---

### T87 — App: perfil y borrado de cuenta

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/perfil-ui`
- **Depende de**: T82, T83
- **Requisitos**: RF-PRF-01, 02, RF-AUTH-09

**Alcance**
- Sí: `/account`: datos, idioma, cambio de email y contraseña, enlaces a sesiones (T22) y MFA (T21), «Eliminar mi cuenta» con explicación y confirmación (accesible desde la propia cuenta, sin soporte).
**Verificación manual**: editar perfil y borrar una cuenta de prueba.
**Changelog**: `Añadido — Perfil y borrado de cuenta (T87).`

> **Hecha** (2026-12-16). Ver `app/docs/account.md`. Rutas `/account` y `/confirmar-cambio-email`; los esquemas ya estaban en `src/contract/`. Verificado en Chromium con API, worker, web y Mailpit locales; no verificado: `LAST_ADMIN` en real (solo test), Caddy ni móviles reales. Sin avatar (D107) e idioma solo español (D112).

---

### T124 — App: suscripción Web Push

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/web-push-ui`
- **Depende de**: T123, T95
- **Requisitos**: RF-NTF-02

> **De T123** (`api/docs/push.md`): copiar `src/contract/notifications.ts` y `app-config.ts` (y sustituir el `appConfigSchema` propio de `router.tsx`). La clave es `vapid_public_key` (`null` = sin push). `POST /v1/me/push-devices` admite `subscription.toJSON()` tal cual (claves base64url sin `=`; `expirationTime` se ignora). Si la `applicationServerKey` de la suscripción existente no coincide con `vapid_public_key` (rotación), darla de baja y volver a suscribir. Carga: `pushPayloadSchema`; `data.link` ya es una ruta de la web, así que `sw.js` no tiene que traducir nada: actualizar la nota «Pendiente para T124» de `app/docs/pwa.md` y la de `app/docs/notifications.md` sobre los `link`.

**Alcance**
- Sí: `platform/push` web: pedir el permiso en un momento con contexto (no al arrancar; p. ej. desde el centro de notificaciones o tras el primer ticket), suscribirse con `PushManager.subscribe` y la clave VAPID pública de `GET /v1/app-config`, registrar la suscripción en `POST /v1/me/push-devices` (esquemas copiados de `api`), darla de baja (`unsubscribe` + `DELETE`) al cerrar sesión; permiso denegado o navegador sin soporte → explicación y la app sigue con SSE/notificaciones in-app. El service worker de T95 gestiona `push` (muestra la notificación) y `notificationclick` (abre el `link` de `data`). Nota iOS: Web Push solo funciona con la PWA instalada en la pantalla de inicio (iOS/iPadOS 16.4+); la pantalla lo explica.
- No: la API (T123) ni el service worker base (T95).
**Verificación manual**: en Chrome de escritorio y en Android: activar avisos, emitir un ticket desde otra sesión → llega el push y al tocarlo abre el ticket; cerrar sesión y repetir → no llega.
**Changelog**: `Añadido — Notificaciones push en la web (T124, RF-NTF-02).`

> **✅ Hecha** (2026-12-17). Ver `app/docs/push.md`. Probada en Chromium (Playwright) con API, worker y web locales contra el servicio push de Google: entrega, baja al cerrar sesión, cambio de cuenta y rotación de la clave. **Falta** la verificación manual en Chrome de escritorio y Android con un toque real sobre el aviso (el clic se simuló) e iOS instalada (T122). Decisiones en D114.

### T127 — App: instalación guiada de la PWA

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/instalar-pwa`
- **Depende de**: T95
- **Requisitos**: RF-PLT-01

**Alcance**
- Sí: marca visible «valeQR» (manifiesto, `index.html`, textos, logo, título de las notificaciones); `platform/install` (evento `beforeinstallprompt` capturado antes de montar React, `appinstalled`, detección de modo instalado e iOS Safari, descarte recordado 30 días en `localStorage`); aviso `InstallBanner` solo en móvil (botón «Instalar» en Chromium, pasos de «Añadir a pantalla de inicio» en Safari de iOS); página pública `/instalar` con QR de su dirección para compartir o imprimir, exenta de la guardia de términos, y enlace en el pie de acceso.
- No: APK/TWA o Google Play, apps nativas con Capacitor (T88–T94, aplazadas por [ADR-018](../docs/16-decisiones-adr.md)), CI/CD, cambios en `api` o `infra`. Los textos legales siguen con «AutoQR» hasta su revisión (D126).
**Verificación manual**: instalar en un Android y en un iPhone reales (icono, arranque a pantalla completa, atajos y push) — pasos en T122.
**Changelog**: `Añadido — Instalación guiada de la PWA (T127, RF-PLT-01).`

> **✅ Hecha** (2026-12-19). Ver `app/docs/pwa.md` y [D127](../docs/17-riesgos-y-preguntas-abiertas.md). Probada con tests y en Chrome de escritorio sobre staging (manifiesto, `/instalar` con QR y `beforeinstallprompt`); **no en un móvil real** (T122).

### T128 — App: instalar la app, mucho más visible

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/instalar-visible`
- **Depende de**: T127
- **Requisitos**: RF-PLT-01

**Alcance**
- Sí: tarjeta «Instalar la app» / «Cómo instalar» en login, recuperación e invitación (móvil, sin descarte); tarjeta arriba del inicio del cliente y del empleado con «Ahora no» 3 días (antes 30, compartido con la barra); botón «Instalar app» en la cabecera y entrada en el menú de perfil (sin depender del descarte); barra inferior de marca apilada con `UpdateBanner`; diálogo accesible de iOS (3 pasos; «Ábrela en Safari» con copiar enlace en Chrome/Firefox de iOS) y pasos del menú ⋮ en Firefox de Android; todo oculto con la app instalada; `/instalar` intacta y enlazada («Más información»).
- No: APK/TWA, Capacitor, cambios en `api` o `infra`, CI/CD.
**Verificación manual**: en un Android (Chrome) y un iPhone (Safari y Chrome) reales: la tarjeta en el login, instalar desde ella, y que con el icono instalado desaparezca todo (T122).
**Changelog**: `Añadido — Instalar la app más visible (T128, RF-PLT-01).`

> **✅ Hecha** (2026-12-19). Ver `app/docs/pwa.md` y [D128](../docs/17-riesgos-y-preguntas-abiertas.md). Probada con tests (plataformas, descarte, diálogo); **no en un móvil real** (T122).

---

## Móvil nativo (⏸️ aplazado: solo web, ver [ADR-018](../docs/16-decisiones-adr.md))

> **Aplazadas** (decisión del 2026-12-15): valeQR es solo web, sin app nativa. Las fichas T88–T94 se conservan por si se reabre, pero no se implementan. Lo que sí aporta a móvil se hace en la web: PWA (T95, prioritaria), escáner web (T62, ya hecho) y Web Push (T123, T124). Verificación en móviles reales: T122.

### T88 — App: proyectos Capacitor (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/capacitor`
- **Depende de**: T07
- **Requisitos**: RF-PLT-02 · **Leer**: `docs/shell-and-platform.md` · `valeQR-docs/docs/07-stack-tecnologico.md`, `12-diseno-y-marca.md` (iconos)

**Alcance**
- Sí: Capacitor (versión estable actual), `android/` e `ios/` versionados, id de app, nombre, iconos y splash desde `assets/` de `valeQR-docs`, `VITE_API_URL` para builds móviles, scripts `cap:sync`, `cap:android`, `cap:ios`. Documento `docs/mobile.md` con requisitos y pasos de compilación.
- No: plugins nativos (siguientes tareas).
**Verificación manual**: `pnpm build && pnpm cap:sync && pnpm cap:android` → la app abre en el emulador y conecta con la API local (IP de la máquina).
**Changelog**: `Añadido — Proyectos Android e iOS con Capacitor (T88).`

---

### T89 — App: almacenamiento seguro y Bearer en móvil (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/almacenamiento-seguro`
- **Depende de**: T88
- **Requisitos**: RNF-SEC-01 · **Leer**: `docs/api-client.md`, `docs/mobile.md`

**Alcance**
- Sí: `platform/secure-storage` (Keychain/Keystore con plugin justificado; web: no aplica, sigue la cookie). En nativo, login con `X-Client: mobile` y `Authorization: Bearer` desde el almacenamiento seguro; logout lo borra. Nunca en `localStorage`.
**Verificación manual**: login en el emulador, cerrar y abrir la app → sigue la sesión; logout → pide login.
**Changelog**: `Añadido — Sesión móvil con token en almacenamiento seguro (T89).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): la API ya admite Bearer (`X-Client: mobile`) y `lib/api.ts` de `app` ya envía `Authorization` si se le da un token. Falta todo lo nativo.

---

### T90 — App: escáner nativo (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/escaner-nativo`
- **Depende de**: T88, T62
- **Requisitos**: RF-RDM-01, RF-PLT-02 · **Leer**: `docs/shell-and-platform.md`, `docs/mobile.md`

**Alcance**
- Sí: implementación nativa de `platform/scanner` con plugin mantenido (ML Kit / AVFoundation) y permisos de cámara (textos de permiso en ambos proyectos); permiso denegado → explicación y enlace a ajustes. Mismo flujo que T62.
**Verificación manual**: en un dispositivo real, escanear el QR de un cliente y un PDF impreso.
**Changelog**: `Añadido — Escáner QR nativo (T90, RF-RDM-01).`

---

### T91 — App: forzar actualización (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/forzar-actualizacion`
- **Depende de**: T88
- **Requisitos**: RF-PLT-04 · **Leer**: `docs/api-client.md`

**Alcance**
- Sí: ante `APP_UPGRADE_REQUIRED` (426) o versión inferior a la de `/v1/app-config`, pantalla bloqueante con botón a la tienda (URLs por plataforma en configuración).
**Verificación manual**: subir `MIN_APP_VERSION` en la API por encima de la de la app y abrirla.
**Changelog**: `Añadido — Pantalla de actualización obligatoria (T91, RF-PLT-04).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): la API ya responde 426 y `GET /v1/app-config`; el cliente de API tiene `onUpgradeRequired`, pero `main.tsx` no lo conecta y no hay pantalla. Ojo: la web también envía `X-App-Version`.

---

### T92 — Infra: app links y universal links (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/app-links`
- **Depende de**: T70
- **Requisitos**: RF-PLT-03 · **Leer**: `docs/stack.md` (Caddy)

**Alcance**
- Sí: servir `/.well-known/assetlinks.json` y `/.well-known/apple-app-site-association` (JSON, sin redirecciones) desde Caddy, con valores (huella SHA-256, team id) parametrizados.
**Verificación manual**: `caddy validate` y `curl -i` a ambas rutas en local.
**Changelog**: `Añadido — Ficheros de verificación de app links (T92).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): el Caddyfile ya fija el `Content-Type` del `apple-app-site-association`; los dos ficheros no existen (`infra/docs/stack.md` prevé que los aporte `public/.well-known/` de `app`: decidirlo al hacer la tarea).

---

### T93 — App: deep links de invitación (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/deep-links`
- **Depende de**: T37, T88, T92
- **Requisitos**: RF-PLT-03

**Alcance**
- Sí: intent filters (Android) y associated domains (iOS) para `/invitacion` y `/restablecer-password`; al abrir el enlace, la app navega a la ruta correspondiente.
**Verificación manual**: `adb shell am start -a android.intent.action.VIEW -d "https://‹dominio›/invitacion?token=‹token›"` abre la app en la pantalla de invitación.
**Changelog**: `Añadido — Enlaces profundos para invitaciones y recuperación (T93).`

---

### T94 — App: registro de push (⏸️ aplazada: solo web, ver ADR-018)

> **⏸️ Aplazada**: no hay app nativa ([ADR-018](../docs/16-decisiones-adr.md)); no implementar salvo que se reabra la decisión. Ficha conservada como referencia.

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/push-nativo`
- **Depende de**: T79, T89 (sustituida por T124, Web Push)
- **Requisitos**: RF-NTF-02

**Alcance**
- Sí: `platform/push`: pedir permiso en un momento con contexto (no al arrancar), registrar el token en `/v1/me/push-devices`, darlo de baja al cerrar sesión; al tocar una notificación, navegar a su enlace.
**Verificación manual**: emulador Android con Google Play Services: emitir un ticket → llega el push.
**Changelog**: `Añadido — Notificaciones push en móvil (T94).`

---

### T95 — App: PWA (prioritaria)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/pwa`
- **Depende de**: T07
- **Requisitos**: RF-PLT-01 · **Leer**: `docs/shell-and-platform.md` · `valeQR-docs/docs/16-decisiones-adr.md` (ADR-018), `12-diseno-y-marca.md` (iconos)

**Alcance**
- Sí: **prioritaria** (es la «app» móvil: [ADR-018](../docs/16-decisiones-adr.md)); va antes de T124. Instalable: `manifest.webmanifest` (nombre, `display: standalone`, `start_url`, `theme_color`, iconos de marca 192/512 y *maskable*, enlaces a las rutas de uso frecuente), metas para iOS (`apple-touch-icon`, `apple-mobile-web-app-capable`). Service worker **solo** para (1) caché de estáticos versionados (nunca respuestas de `/v1`, nunca HTML con datos de sesión) y (2) los eventos `push` y `notificationclick` (el envío y la suscripción son T123/T124; aquí solo el gancho y un `push` de prueba local). Aviso de «nueva versión disponible» con recarga controlada. Sin modo offline de datos (el canje es online, ADR-014). Caddy: `Service-Worker-Allowed`/caché de `sw.js` sin `immutable` (anotar en infra si hace falta).
- No: suscripción Web Push (T124); caché de la API.
**Criterios de aceptación**
- [ ] Instalable en Chrome/Android y «Añadir a pantalla de inicio» en Safari/iOS con icono y arranque a pantalla completa.
- [ ] `/v1/*` nunca se cachea; tras cerrar sesión no queda nada de usuario en cachés.
**Verificación manual**: Lighthouse (sección PWA) y DevTools (Application) para comprobar manifiesto, que el SW solo cachea estáticos y que `/v1/*` no se cachea; instalarla en un móvil real.
**Changelog**: `Añadido — Instalación como PWA (T95).`

> **Hecha** (2026-12-16). Lighthouse ya no tiene categoría PWA: la instalabilidad se comprobó con DevTools Protocol en Chromium. Pendiente en un móvil real (T122). Sin cambios en Caddy (`sw.js` ya sale con `no-cache`). Para T124: la carga push no basta para resolver las rutas de tickets de la web (`valeQR-app/docs/pwa.md`).
