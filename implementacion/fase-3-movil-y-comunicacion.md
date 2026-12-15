# Fase 3 — Comunicación y móvil (T75–T95)

Objetivo: notificaciones (in-app, SSE, email, push), mensajería, perfil y borrado de cuenta, y apps Android/iOS con Capacitor. Salida: flujo completo en dispositivos reales (TestFlight y pruebas internas de Google Play). Proceso general en [README.md](README.md); reglas comunes de API y app al principio de [fase-2-nucleo.md](fase-2-nucleo.md).

Antes de empezar las tareas nativas (T88+): decidir N4 (cuenta de desarrollador) en [docs/17](../docs/17-riesgos-y-preguntas-abiertas.md) y tener Android Studio / Xcode disponibles.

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

### T79 — API: push FCM/APNs

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/push`
- **Depende de**: T76
- **Requisitos**: RF-NTF-02 · **Leer**: `docs/notifications.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`

**Alcance**
- Sí: esquema de registro de dispositivo push en `src/contract/`; migración `push_devices`; `POST/DELETE /v1/me/push-devices`; job `push.send` con FCM HTTP v1 (Android e iOS vía FCM; justificar si se usa APNs directo) y credenciales por variable de entorno; borra tokens inválidos. Sin datos personales en el cuerpo del push más allá de lo imprescindible.
**Verificación manual**: con un emulador Android tras T94, o con un token de prueba y el modo *dry run* de FCM.
**Changelog**: `Añadido — Notificaciones push (T79, RF-NTF-02).`

> **Hecha salvo la prueba real** (2026-12-15). Ver `api/docs/push.md`. Hecho y probado con proveedor y `fetch` falsos: tabla `push_devices` (migración `0018`, requiere `pnpm migrate`), `POST/DELETE /v1/me/push-devices` (cuerpo `{ platform: 'android'|'ios', token }` y `{ token }`), job `push.send` encolado por `notify()`, proveedor FCM HTTP v1 (solo FCM, D103) activo únicamente con `FCM_SERVICE_ACCOUNT_JSON`; variables en `infra`. **Pendiente (manual, requiere credenciales)**: proyecto y cuenta de servicio de Firebase, clave APNs en Firebase, `FCM_SERVICE_ACCOUNT_JSON` en el worker y envío real con `FCM_DRY_RUN=true` y después sin él. Para T94 (app): llamar a `POST /v1/me/push-devices` con el token FCM tras el login y `DELETE` al cerrar sesión; el push lleva `data` `{ notification_id, type, link }`; esquemas a copiar de `src/contract/notifications.ts`.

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

---

### T83 — API: borrado de cuenta

- **Repo**: `valeQR-api` · **Rama**: `v‹ver›/feat/borrado-cuenta`
- **Depende de**: T82
- **Requisitos**: RF-AUTH-09 · **Leer**: `docs/auth.md`, `docs/data-and-tenancy.md` · `valeQR-docs/docs/09-seguridad-y-privacidad.md`, `legal/02-politica-de-privacidad.md`

**Alcance**
- Sí: esquema de borrado de cuenta (confirmación con contraseña) en `src/contract/`; `DELETE /v1/me` (contraseña + MFA si lo tiene): anonimiza `users` (email irrecuperable, nombre «Usuario eliminado», sin teléfono), `status = deleted`, revoca sesiones y push, memberships `removed`. El libro de canjes se conserva. Regla del último admin: rechazar si es el único `org_admin` de alguna organización.
**Verificación manual**: borrar una cuenta de cliente con canjes y comprobar en BD que los canjes siguen y los datos personales no.
**Changelog**: `Añadido — Borrado de cuenta con anonimización (T83, RF-AUTH-09).`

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

---

### T85 — App: mensajería (cliente)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mensajeria-cliente`
- **Depende de**: T38, T81
- **Requisitos**: RF-MSG-01, 03, 04

**Alcance**
- Sí: «Contactar» en el menú del cliente: lista de conversaciones, nueva (categoría, referencia opcional a ticket/canje desde su detalle), hilo, cerrar/reabrir.
**Verificación manual**: crear una reclamación desde el detalle de un canje.
**Changelog**: `Añadido — Mensajería para clientes (T85).`

---

### T86 — App: mensajería (organización)

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/mensajeria-organizacion`
- **Depende de**: T85
- **Requisitos**: RF-MSG-02, 04

**Alcance**
- Sí: bandeja del `org_admin` con filtros (abiertas, reclamaciones), hilo, responder, cerrar; acceso al ticket/canje referenciado.
**Verificación manual**: responder la reclamación de T85 y verla en el cliente.
**Changelog**: `Añadido — Bandeja de mensajes de la organización (T86).`

---

### T87 — App: perfil y borrado de cuenta

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/perfil-ui`
- **Depende de**: T82, T83
- **Requisitos**: RF-PRF-01, 02, RF-AUTH-09

**Alcance**
- Sí: `/account`: datos, idioma, cambio de email y contraseña, enlaces a sesiones (T22) y MFA (T21), «Eliminar mi cuenta» con explicación y confirmación (requisito de Apple: accesible desde la app).
**Verificación manual**: editar perfil y borrar una cuenta de prueba.
**Changelog**: `Añadido — Perfil y borrado de cuenta (T87).`

---

## Móvil

### T88 — App: proyectos Capacitor

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/capacitor`
- **Depende de**: T07
- **Requisitos**: RF-PLT-02 · **Leer**: `docs/shell-and-platform.md` · `valeQR-docs/docs/07-stack-tecnologico.md`, `12-diseno-y-marca.md` (iconos)

**Alcance**
- Sí: Capacitor (versión estable actual), `android/` e `ios/` versionados, id de app, nombre, iconos y splash desde `assets/` de `valeQR-docs`, `VITE_API_URL` para builds móviles, scripts `cap:sync`, `cap:android`, `cap:ios`. Documento `docs/mobile.md` con requisitos y pasos de compilación.
- No: plugins nativos (siguientes tareas).
**Verificación manual**: `pnpm build && pnpm cap:sync && pnpm cap:android` → la app abre en el emulador y conecta con la API local (IP de la máquina).
**Changelog**: `Añadido — Proyectos Android e iOS con Capacitor (T88).`

---

### T89 — App: almacenamiento seguro y Bearer en móvil

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/almacenamiento-seguro`
- **Depende de**: T88
- **Requisitos**: RNF-SEC-01 · **Leer**: `docs/api-client.md`, `docs/mobile.md`

**Alcance**
- Sí: `platform/secure-storage` (Keychain/Keystore con plugin justificado; web: no aplica, sigue la cookie). En nativo, login con `X-Client: mobile` y `Authorization: Bearer` desde el almacenamiento seguro; logout lo borra. Nunca en `localStorage`.
**Verificación manual**: login en el emulador, cerrar y abrir la app → sigue la sesión; logout → pide login.
**Changelog**: `Añadido — Sesión móvil con token en almacenamiento seguro (T89).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): la API ya admite Bearer (`X-Client: mobile`) y `lib/api.ts` de `app` ya envía `Authorization` si se le da un token. Falta todo lo nativo.

---

### T90 — App: escáner nativo

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/escaner-nativo`
- **Depende de**: T88, T62
- **Requisitos**: RF-RDM-01, RF-PLT-02 · **Leer**: `docs/shell-and-platform.md`, `docs/mobile.md`

**Alcance**
- Sí: implementación nativa de `platform/scanner` con plugin mantenido (ML Kit / AVFoundation) y permisos de cámara (textos de permiso en ambos proyectos); permiso denegado → explicación y enlace a ajustes. Mismo flujo que T62.
**Verificación manual**: en un dispositivo real, escanear el QR de un cliente y un PDF impreso.
**Changelog**: `Añadido — Escáner QR nativo (T90, RF-RDM-01).`

---

### T91 — App: forzar actualización

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/forzar-actualizacion`
- **Depende de**: T88
- **Requisitos**: RF-PLT-04 · **Leer**: `docs/api-client.md`

**Alcance**
- Sí: ante `APP_UPGRADE_REQUIRED` (426) o versión inferior a la de `/v1/app-config`, pantalla bloqueante con botón a la tienda (URLs por plataforma en configuración).
**Verificación manual**: subir `MIN_APP_VERSION` en la API por encima de la de la app y abrirla.
**Changelog**: `Añadido — Pantalla de actualización obligatoria (T91, RF-PLT-04).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): la API ya responde 426 y `GET /v1/app-config`; el cliente de API tiene `onUpgradeRequired`, pero `main.tsx` no lo conecta y no hay pantalla. Ojo: la web también envía `X-App-Version`.

---

### T92 — Infra: app links y universal links

- **Repo**: `valeQR-infra` · **Rama**: `v‹ver›/feat/app-links`
- **Depende de**: T70
- **Requisitos**: RF-PLT-03 · **Leer**: `docs/stack.md` (Caddy)

**Alcance**
- Sí: servir `/.well-known/assetlinks.json` y `/.well-known/apple-app-site-association` (JSON, sin redirecciones) desde Caddy, con valores (huella SHA-256, team id) parametrizados.
**Verificación manual**: `caddy validate` y `curl -i` a ambas rutas en local.
**Changelog**: `Añadido — Ficheros de verificación de app links (T92).`

> **Ya hay** (revisado el 2026-12-14, sigue ⬜): el Caddyfile ya fija el `Content-Type` del `apple-app-site-association`; los dos ficheros no existen (`infra/docs/stack.md` prevé que los aporte `public/.well-known/` de `app`: decidirlo al hacer la tarea).

---

### T93 — App: deep links de invitación

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/deep-links`
- **Depende de**: T37, T88, T92
- **Requisitos**: RF-PLT-03

**Alcance**
- Sí: intent filters (Android) y associated domains (iOS) para `/invitacion` y `/restablecer-password`; al abrir el enlace, la app navega a la ruta correspondiente.
**Verificación manual**: `adb shell am start -a android.intent.action.VIEW -d "https://‹dominio›/invitacion?token=‹token›"` abre la app en la pantalla de invitación.
**Changelog**: `Añadido — Enlaces profundos para invitaciones y recuperación (T93).`

---

### T94 — App: registro de push

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/push-nativo`
- **Depende de**: T79, T89
- **Requisitos**: RF-NTF-02

**Alcance**
- Sí: `platform/push`: pedir permiso en un momento con contexto (no al arrancar), registrar el token en `/v1/me/push-devices`, darlo de baja al cerrar sesión; al tocar una notificación, navegar a su enlace.
**Verificación manual**: emulador Android con Google Play Services: emitir un ticket → llega el push.
**Changelog**: `Añadido — Notificaciones push en móvil (T94).`

---

### T95 — App: PWA

- **Repo**: `valeQR-app` · **Rama**: `v‹ver›/feat/pwa`
- **Depende de**: T07
- **Requisitos**: RF-PLT-01

**Alcance**
- Sí: `manifest.webmanifest` con iconos de marca, service worker que solo cachea estáticos versionados (nunca respuestas de `/v1`), aviso de nueva versión disponible.
**Verificación manual**: Lighthouse (sección PWA) y comprobar en DevTools que `/v1/*` no se cachea.
**Changelog**: `Añadido — Instalación como PWA (T95).`
