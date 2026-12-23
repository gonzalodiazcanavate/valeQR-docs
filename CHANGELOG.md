# Changelog

Todos los cambios relevantes de este repositorio. Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [Unreleased]

### Documentación
- El versionado es independiente por repositorio: regla explícita y sin versiones «en curso» escritas a mano.

### Añadido
- D134: contrato de encargo del tratamiento (`legal/03`) como plantilla para firmar, con valeQR S.L. y medidas ajustadas a lo que existe.
- D133: textos legales 01, 02 y 05 definitivos (valeQR S.L.), iguales a los de la web.
- D133: web pública con «Casos de uso», legales definitivas (titular valeQR S.L.), teléfono y WhatsApp; 17, 20 y ficha T137 actualizados.
- D132: formulario de contacto en la web pública y la app (resuelve N8); 08, 11, 19, 20 y política de privacidad actualizados.
- Estrategia de la web pública `valeqr.es` ([20](docs/20-web-publica.md), ADR-019, D131, N7–N11): palabras clave como hipótesis, mapa de URLs, SEO técnico, arquitectura y puesta en producción; tareas T129–T137 en `implementacion/fase-web-publica.md` y nuevo repo `valeQR-public` en `docs/10-repositorios.md`.

### Cambiado
- Estado de `valeQR-public` en [19](docs/19-estado-de-implementacion.md) y [20](docs/20-web-publica.md): T129–T136 hechas (verificación de calidad con el Caddy real, Lighthouse 100 en las indexables); falta T137 (manual).
- Versión en curso `v1.1.1` en app y docs: `v1.1.0` (pantalla «Inicio», D130) cerrada y etiquetada el 2026-12-21.

## [1.1.0] - 2026-12-21

### Añadido
- D130: pantalla «Inicio» como entrada de los tres roles en la organización (sustituye las entradas de D29).

### Cambiado
- Versión en curso `v1.1.0`: `v1.0.2` cerrada y etiquetada en los cuatro repos (2026-12-21).

## [1.0.2] - 2026-12-21

### Añadido
- «Recuérdame» en el login: duración de sesión de 1 o 30 días (D129); actualizados API, seguridad, cookies y la guía de cliente.

### Cambiado
- Versión en curso `v1.0.2`: `v1.0.1` cerrada y etiquetada en los cuatro repos (2026-12-19).

## [1.0.1] - 2026-12-19

### Añadido
- Guías de usuario en PDF (cliente, empleado, administrador) generadas con capturas reales: generador y contenido en `guias/` (RF-PLT-06). La guía del administrador de plataforma es privada y vive fuera de los repos.

### Cambiado
- Versión en curso `v1.0.1`: `v1.0.0` cerrada y etiquetada en los cuatro repos y desplegada en producción (2026-12-19).

## [1.0.0] - 2026-12-19

### Añadido
- T127 (instalación guiada de la PWA) y D127; nombre del producto «valeQR» en `docs/12` y en el logo.

### Cambiado
- Versión en curso `v1.0.0`: `v0.1.0` cerrada y etiquetada en los cuatro repos (2026-12-19); el VPS clona `v1.0.0/release` de `valeQR-infra`.

## [0.1.0] - 2026-12-19

### Cambiado
- Decisión «solo web» ([ADR-018](docs/16-decisiones-adr.md)): sin app nativa ni FCM/APNs. T88–T94 aplazadas; T95 (PWA) prioritaria; nuevas T123 (Web Push VAPID en `api`/`infra`) y T124 (suscripción Web Push en `app`); T79 queda como base hecha; T122 pasa a navegadores móviles reales. Reflejado en el tablero, fichas de fases 2 y 3, 00, 01, 02..08, 09, 10, 11, 12, 13, 14, 15, 16, 17 (D103, N4, R1, R11, R12, D77 obsoletas; D105 nueva), 19, `legal/` (subencargados: servicios push del navegador) y plantillas de agentes (propagar a los repos). RF-PLT-02 y RF-PLT-03 retirados.

### Añadido
- Dominio `valeqr.es` con TLS y correo autenticado en Brevo (D125): 11, 17, 19 y ficha de T70; T70 y T71 siguen 🔄 (falta automatización).
- Decisión D124: sin bucket S3 ni pgBackRest, copias solo en el VPS (RPO ≤ 24 h); T73 ✅ con alcance reducido; reflejada en 07, 11, 17 (D94 reemplazada), 19, ficha y tablero. SMTP de Brevo activo en el VPS (19).
- Primer despliegue en el VPS sin dominio (T70, T71, T73, T74 siguen 🔄): decisión D123 en 17, fichas y 19.
- T122 parcialmente hecha: verificación en Chrome de escritorio de T104, T105, T107, T115, T126, emisión y canje; pasos para móviles reales en su ficha y en 19 (🔄).
- T126 (`app`, con `closed_at` en `api`): exportar datos de una organización y fecha de purga en plataforma; reflejada en 19 y tablero; T126 ✅.
- T125 (`api`): purga de cuentas inactivas 5 años con aviso previo; decisión D122 (completa D119); reflejada en 17, 19, ficha y tablero; T125 ✅.
- T104 (`app`): textos del alta de miembros adaptados a D115 (cuenta existente entra directamente y recibe aviso; sin invitación pendiente); reflejada en 19, ficha y tablero; T104 ✅.
- Decisión D115 (T103): el alta manual de una cuenta existente da la membership directamente y avisa por notificación y email; reflejada en 08, 09, 17 (D23 resuelto), 19, ficha y tablero; T103 ✅.
- Suscripción Web Push desde la PWA (T124) reflejada en 09, 17 (D114), 19, ficha y tablero; T124 ✅.
- Web Push con VAPID en `api` e `infra` (T123) reflejado en 05, 08, 09, 11, 17 (D105, D113), 19, ficha, notas para T124 y tablero; T123 ✅.
- PWA de la web (T95) reflejada en 12, 19 y tablero; T95 ✅.
- Perfil y borrado de cuenta en la web (T87) reflejados en 17 (D112), 19, ficha y tablero; T87 ✅.
- Bandeja de mensajes del `org_admin` en la web (T86) reflejada en 17 (D111), 19, ficha y tablero; T86 ✅.
- Mensajería del cliente en la web (T85) reflejada en 17 (D110), 19, ficha y tablero; T85 ✅.
- Perfil (T82) reflejado en 05, 08, 09, 17 (D107) y 19: `PATCH /v1/me`, `POST /v1/me/password`, `POST /v1/me/email/change` y `POST /v1/auth/email/change/confirm`, `auth_tokens.new_email`; T82 ✅ en el tablero.
- Mensajes (T81) reflejados en 05, 08, 17 (D106) y 19: `GET/POST .../conversations/{id}/messages`, notificación `message.received`, evento SSE `message.created`, código `CONVERSATION_CLOSED` y anti-spam; T81 ✅ en el tablero.
- Push (T79) reflejado en 05, 08, 09, 17 (D103) y 19: tabla `push_devices`, rutas `/v1/me/push-devices`, envío FCM tras `notify()` y paso manual pendiente de credenciales de Firebase.
- SSE `GET /v1/events` (T77) reflejado en 06, 08, 11 y 19: eventos, `Last-Event-ID`, límites y configuración de Caddy sin búfer.

### Seguridad
- Correcciones D97–D101 en `api` reflejadas en 08, 09 §7, 17 y 19: invitaciones revocadas en el alta manual y la baja, límite y tope de correos en el alta, códigos MFA en el bloqueo por cuenta, rol revisado tras el bloqueo y filtro `employee_id` rechazado para `client`.
- Revisión de seguridad de la fase 2 de `api` (09 §7, D97–D101 y D23 en 17): sin hallazgos críticos ni altos; retirado de 19 el aviso ya corregido sobre la documentación de los repos de código.

### Eliminado
- Retirada del repo `valeQR-contract`: ADR-017, esquemas en `src/contract/` de api y app; guía de implementación sin tags ni tareas de contrato (T24, T45, T64, T75 absorbidas en T25, T46, T65, T76), docs y plantillas actualizadas (requiere propagar `templates/` a los repos).

### Añadido
- Estado (19) y tablero: T101 hecha, reversión de canjes en el dashboard de plataforma de `app` (RF-PLAT-06).
- Búsqueda de canjes para la plataforma documentada en `08-api`, `17` (D63) y `19-estado` (T100, RF-PLAT-06).
- Estado (19) y tablero: T99 hecha, búsqueda y paginación de organizaciones en el dashboard de plataforma de `app`.
- Estado (19), D20 (17) y tablero: T98 hecha, «Invitar administrador» en el dashboard de plataforma de `app`.
- Estado de T96 (PDF y QR impreso para el `org_admin` en `app`) en 19 y tablero en ✅.
- Guía: tareas T96–T122 con sus fichas para lo pendiente de la fase 2, estado «hecho / falta» de T70, T71, T73 y T74, notas en T89, T91 y T92, y estado y decisiones actualizados (19, 17, 09).
- Estado de la monitorización y la gestión de errores (preparada, sin activar) y decisiones asociadas (T74).
- WAL continuo y PITR preparados (sin activar): despliegue, estado, decisiones y ficha (T73).
- E2E web con Playwright en `app`: estado, estrategia de pruebas, decisiones y ficha (T72).
- Despliegue de la web preparado (manual): arquitectura, estado, decisiones y ficha (T71).
- Staging preparado y D68 resuelto (web y API en el mismo dominio): estado, despliegue, arquitectura, API, decisiones y ficha (T70).
- Estado y ficha de T69 (panel de estadísticas de la organización), D89.
- Estado, riesgos y guía: estadísticas de cliente y empleado en la web (T68, RF-STAT-01, RF-STAT-02).
- Rankings por cliente y empleado documentados en API, estado, decisiones y ficha (T67).
- Resumen temporal de la organización documentado en API, estado, decisiones y ficha (T66).
- Estadísticas de cliente y empleado documentadas en API, estado, decisiones y ficha (T65).
- Estado, decisiones y ficha al día con el historial de canjes en `app` (T63).
- Escáner web del empleado (T62, RF-RDM-01): estado, menú en `12`, decisiones en `17` y notas en la ficha.
- Estado, riesgos y guía al día con el QR del cliente y el PDF en la web (T61).
- Estado de «Mis tickets» en `19`, navegación en `12`, decisiones en `17` y notas para T61 (T60).
- Historial de eventos del ticket documentado (API, estado y D73) y T59 completada.
- Tickets de la organización en la web (T59, parcial): estado, decisiones (historial de eventos pendiente de API) y tablero.
- Estado, decisiones y tablero de la emisión de tickets en `app` (T58).
- Tipos de ticket en la web (T57, RF-TKT-07): estado, menú en `12`, decisión en `17` y nota en la ficha.
- Claves de firma de QR en infraestructura: estado, decisiones D y nota en la ficha T56 (T56).
- PDF imprimible del ticket en `api` (T55, RF-TKT-10): estado, API, stack, decisiones y relevo para T61.
- Reversión de canjes por la plataforma documentada en `08-api`, `19-estado` y `17` (D60–D63) (T54, RF-PLAT-06).
- Historial de canjes en `api` (T53): 08, 17 (decisiones nuevas), 19 y guía.
- Canje implementado en `api` (T52): 05, 08, 17 (D22, D33 y decisiones nuevas), 19 y guía.
- QR estático y regeneración documentados: API, códigos de error, estado, decisiones y notas para T52, T55 y T61 (T51).
- Firma de QR y QR dinámico en `api`: estado de implementación, API, arquitectura, decisiones D y notas en las fichas T50 y T56 (T50).
- Caducidad automática de tickets: estado de implementación, índice en el modelo de dominio y decisión D sobre el job (T49).
- Consulta y anulación de tickets en `api`: estado de implementación, API, decisiones D y nota en la ficha (T48).
- Emisión de tickets: estado, API (`POST …/tickets`), idempotencia en el modelo y decisiones D15 y siguientes (T47, RF-TKT-01).
- Tipos de ticket en `08-api`, `05` y `19`, significado de `default_validity_days = null` (D15) y decisiones en `17` (D39, D40) (T46, RF-TKT-07).
- Estado, decisiones (D37, D38) y notas de la ficha tras las pantallas de usuarios y auditoría de plataforma (T44).
- Estado de implementación, decisiones y ficha al día con la invitación de organizaciones desde la web (T43).
- Estado y decisiones de las invitaciones de organización en la web (D35), y nota en la ficha de T42 (T42, RF-ORG-02, RF-ORG-07).
- Estado y decisiones de la gestión de miembros en la web (T41).
- Estado y decisiones tras la pantalla de sedes de la web (T40).
- Estado y requisitos tras los ajustes de organización en la web (T39).
- Estado del selector de organización y la navegación por rol en `19` y `12`, y decisión en `17` (T38).
- Estado de la pantalla de invitación (T37), decisión en `17` y rutas reales en las fichas T37 y T93.
- Tests de aislamiento y matriz de autorización en 19 y 14 (T36).
- Auditoría de plataforma en `08-api`, índice en `05`, estado en `19` y decisión en `17` (T35).
- Usuarios de plataforma en `08-api`, estado en `19` y decisiones en `17` (T34).
- Invitaciones de organización en la documentación de la API, estado y decisión sobre el enlace (T33).
- Asignación de empleados a sedes en la documentación de la API y estado (T32).
- Cambio de rol y baja de miembros en la documentación de la API y estado (T31).
- Miembros (listado y alta manual) en la documentación de la API, estado y decisión D23 (T30).
- Sedes en la documentación de la API, estado de implementación y decisión D22 (organizaciones sin sede por defecto) (T29).
- Guía de implementación paso a paso con tareas T00–T95 para agentes (`implementacion/`).
- ADR-016: ramas por versión (`release`/`snapshot`) y changelog por repositorio.
- Documentación inicial de AutoQR: producto, requisitos, arquitectura, legal (borradores), plantillas de agentes y skills, marca.
- Estado de implementación y endpoints de planes y autenticación.

### Cambiado
- Documentación al día con el alta de organizaciones por invitación: API, modelo, seguridad, estado de implementación, decisiones D16 (actualizada) y D19–D21, y notas para T33, T37 y T43 (T28).
- Documentación al día con la aceptación de invitaciones: API, seguridad, estado de implementación, decisiones D16–D18 y nota para T28 y T37 (T27).
- Documentación al día con los ajustes de organización y el plan con uso: API, modelo, seguridad, estado de implementación y decisiones D13–D15; notas en las fichas T39 y T47 (T26).
- Documentación al día con el contexto de organización: API (guardias y endpoints), seguridad, roles, estado de implementación y decisiones D11–D13 (T25).
- Documentación al día tras la fase 1 (T00–T23 completas, 2026-12-12): `08-api` (endpoints reales de auth y plataforma, paginación por cursor, nuevos códigos de error, CORS, guardia de MFA reciente), `05-modelo` (`auth_tokens`, columnas de MFA y bloqueo, `sessions`, esquema `pgboss`), `09-seguridad` (AES-256-GCM del secreto TOTP, bloqueo progresivo, política de contraseña, tokens hasheados), `06`/ADR-010 (worker y email por cola), `07`/`10`/`11`/ADR-011/ADR-016 (CI de GitHub Actions eliminada, solo `deploy.yml`; worker, Mailpit y variables SMTP; `deploy.sh` migra antes del worker), `15-roadmap`, `19-estado` y `17` (R10 mitigado, N3 abierta, decisiones de implementación D1–D10 a revisar).
- Fase 1 marcada como completa en `implementacion/README.md` y notas de las fichas T01, T16, T19–T23; T25 debe llamar a `requireTermsAccepted` y T44 incluir la UI de re-verificación MFA.
- Plantillas con flujo de ramas por versión y changelog: `AGENTS.md`, plantilla de PR, nueva `templates/repo/CHANGELOG.md` y skill `release` (T05). Propagar a los repos de código al tocarlos.
- El agente fusiona en local la rama de tarea en `release` y `snapshot` y hace push tras el OK del responsable (guía §2.1, ADR-016).
- Flujo de ramas en `docs/10-repositorios.md` y loop de trabajo en `docs/13-desarrollo-agentico.md`.
- Estado de implementación con las ramas `v0.1.0` y el problema de la dependencia del contrato.
