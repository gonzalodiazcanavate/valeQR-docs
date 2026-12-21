# 16 — Decisiones de arquitectura (ADR)

Formato: contexto → decisión → consecuencias. Estado: `Propuesta` (a validar con el responsable), `Aceptada`, `Sustituida`.
Añade nuevas decisiones al final con ID incremental.

| ID | Decisión | Estado |
|---|---|---|
| ADR-001 | Producto genérico con vertical inicial autoescuela | Propuesta |
| ADR-002 | TypeScript de extremo a extremo | Propuesta |
| ADR-003 | Cliente único con React + Capacitor | Sustituida por ADR-018 |
| ADR-004 | Backend monolito modular con Fastify + PostgreSQL | Propuesta |
| ADR-005 | Multi-tenancy por columna + RLS | Propuesta |
| ADR-006 | Sesiones opacas en BD (no JWT) | Propuesta |
| ADR-007 | QR firmado (dinámico de corta vida + estático imprimible revocable) y canje atómico | Propuesta |
| ADR-008 | Libro de canjes append-only con reversión por admin de plataforma | Propuesta |
| ADR-009 | Multi-repo (`valeQR-*`); el contrato por tag de git fue sustituido por ADR-017 (posible monorepo futuro) | Aceptada (contrato: Sustituida por ADR-017) |
| ADR-010 | Cola de trabajos en PostgreSQL (pg-boss) | Propuesta |
| ADR-011 | VPS + Docker Compose + Caddy; sin Kubernetes | Propuesta |
| ADR-012 | SSE para tiempo real | Propuesta |
| ADR-013 | Registro solo por invitación; sin registro público | Propuesta |
| ADR-014 | Canje solo online en el MVP | Propuesta |
| ADR-015 | Planes por organización con límites; sin cobro en la aplicación | Propuesta |
| ADR-016 | Ramas por versión (release/snapshot) y changelog por repo | Aceptada |
| ADR-017 | Retirada del repo `valeQR-contract`: esquemas en cada repo (`src/contract/`) | Aceptada |
| ADR-018 | Solo web (PWA), sin app nativa; Web Push VAPID en vez de FCM/APNs | Aceptada |
| ADR-019 | Web pública estática en un repo propio (`valeQR-public`, Astro 7 + Tailwind) | Aceptada |

---

## ADR-001 — Producto genérico con vertical inicial
**Contexto**: la necesidad nace de una autoescuela, pero el concepto aplica a cualquier negocio con vales.
**Decisión**: entidades genéricas (`organization`, `client`, `employee`, `ticket`); terminología de vertical en i18n y `organizations.vertical`.
**Consecuencias**: coste mínimo extra hoy; permite nuevos clientes sin cambios de esquema. Riesgo: sobre-generalizar; se limita a nombres y textos.

## ADR-002 — TypeScript de extremo a extremo
**Contexto**: un solo operador y agentes de IA; contratos compartidos reducen errores.
**Decisión**: TypeScript en API, cliente y contratos.
**Consecuencias**: menor rendimiento bruto que Go/Rust, irrelevante a esta escala. Una sola cadena de herramientas.

## ADR-003 — Cliente único React + Capacitor (sustituida por ADR-018)
**Contexto**: web, Android e iOS con presupuesto de mantenimiento mínimo; el escáner exige cámara nativa.
**Decisión**: SPA React empaquetada con Capacitor para móviles, con plugins nativos.
**Consecuencias**: una UI y un set de pruebas; dependencia de Capacitor y plugins; revisión de tiendas con WebView (aceptable si aporta funcionalidad nativa real: cámara, push, deep links).

## ADR-004 — Monolito modular Fastify + PostgreSQL
**Contexto**: ligereza, simplicidad, posibilidad de escalar.
**Decisión**: un servicio API + un worker (misma imagen) + PostgreSQL.
**Consecuencias**: operación simple; los módulos tienen fronteras estrictas para poder extraerlos en el futuro.

## ADR-005 — Multi-tenancy por columna + RLS
**Contexto**: roles por organización y riesgo de fuga entre organizaciones.
**Decisión**: esquema compartido, `organization_id` en cada tabla y RLS con rol de aplicación sin `BYPASSRLS`.
**Consecuencias**: defensa en profundidad; ligera complejidad en transacciones (fijar `app.org_id`) y en migraciones. Escala bien a cientos de organizaciones; esquemas por tenant se descartan por coste operativo.
**Implementación**: RLS forzada en las 15 tablas; el login de la app es `NOINHERIT` y la aplicación hace `SET LOCAL ROLE autoqr_app` en cada transacción. Consecuencia operativa: `pg_dump` exige superusuario.

## ADR-006 — Sesiones opacas en BD
**Contexto**: necesidad de revocar accesos de inmediato (bajas, robo de móvil, platform admin).
**Decisión**: token aleatorio, hash en BD, cookie `HttpOnly` en web y bearer en móvil.
**Consecuencias**: lectura de BD por petición (índice); sin complejidad de JWT/refresh.

## ADR-007 — QR firmado (dinámico y estático) y canje atómico
**Contexto**: los QR fijos se pueden copiar y reenviar, pero los tickets también deben poder imprimirse y escanearse desde el papel (decisión del responsable).
**Decisión**: dos tipos de token HMAC con `kid`: dinámico (`exp` 90 s, para pantalla) y estático (sin caducidad propia, con `static_qr_version` regenerable, para impresión). Ambos de un solo uso en BD (`UPDATE ... WHERE status='active'`), con idempotencia.
**Consecuencias**: el QR dinámico exige conexión del cliente; el estático mantiene el riesgo de copia del papel, mitigado por un solo uso, regeneración, auditoría del tipo de QR y desactivación opcional por organización.

## ADR-008 — Libro append-only con reversión
**Contexto**: "los canjes solo los puede modificar el administrador".
**Decisión**: los canjes no se editan; el administrador de plataforma crea una **reversión** con motivo. Permisos de BD y triggers impiden `UPDATE`/`DELETE`.
**Consecuencias**: trazabilidad total; estadísticas deben restar canjes revertidos.

## ADR-009 — Multi-repo con paquete de contratos (parcialmente sustituida por ADR-017)
**Contexto**: la descripción plantea varios repositorios con su propio `AGENTS.md`; el responsable es indiferente y ha creado ya los repos.
**Decisión**: `valeQR-docs`, `valeQR-contract`, `valeQR-api`, `valeQR-app`, `valeQR-infra`. El contrato se consume como dependencia git fijada por tag. *(El repo de contrato se retiró en [ADR-017](#adr-017--retirada-del-repo-valeqr-contract-esquemas-en-cada-repo).)*
**Consecuencias**: aislamiento de contexto por agente; fricción al cambiar contratos. **Plan B**: monorepo `api + app + contract` si el coste de sincronización se vuelve alto.

## ADR-010 — Cola en PostgreSQL (pg-boss)
**Decisión**: jobs de email/push/caducidad en la misma BD.
**Consecuencias**: un servicio menos; si el volumen crece mucho, migrar a Redis/BullMQ sin cambiar la interfaz de jobs.
**Implementación (T11, T13, T12)**: mismo build y dos procesos (`dist/main.js`, `dist/worker.js`); tablas en el esquema `pgboss` (instalado al migrar con el rol propietario, con permisos para `autoqr_app`; sin RLS, el payload lleva ids); `enqueue(boss, client, …)` transaccional; jobs definidos con `defineJob` (Zod) y registrados en `src/jobs/registry.ts`; apagado ordenado de 25 s (`stop_grace_period` 40 s en Compose). Email por cola (`email.send`, 5 reintentos con backoff exponencial, entrega «al menos una vez»), con interfaz `EmailSender` (SMTP con `nodemailer`, sin proveedor concreto: pregunta N3).

## ADR-011 — VPS + Docker Compose + Caddy
**Decisión**: sin orquestadores. Despliegue por SSH desde el workflow `deploy.yml` de `valeQR-infra` (manual, con aprobación). La CI de validación (`ci.yml`) de los repos se eliminó hasta que el proyecto esté más avanzado.
**Consecuencias**: simple y barato; disponibilidad limitada a un host (RNF-DISP-01 de 99,5 %). Ruta de escalado en [arquitectura](06-arquitectura.md).

## ADR-012 — SSE
**Decisión**: SSE para notificaciones y actualización de QR; fallback polling.
**Consecuencias**: más sencillo que WebSocket; unidireccional (suficiente).

## ADR-013 — Registro solo por invitación
**Decisión**: sin registro público; invitaciones de un solo uso o alta manual.
**Consecuencias**: reduce abuso y spam; exige explicar a Apple el modelo B2B.

## ADR-014 — Canje solo online
**Decisión**: el MVP no soporta canje offline.
**Consecuencias**: evita conflictos y fraude; zonas sin cobertura quedan sin servicio. Revisitar en fase 5 (RF-RDM-08).

## ADR-015 — Planes por organización
**Decisión**: cada organización tiene un plan (`basic`, `advanced`, `professional`) que limita sedes, empleados y clientes. Catálogo en `src/contract/plans.ts` (antes `valeQR-contract`); la columna `organizations.plan` guarda solo el id. El plan lo asigna la plataforma; la aplicación sigue sin cobrar. Sustituye al criterio previo "sin campo de plan" (RF-PLAT-10 retirado).
**Consecuencias**: los límites se aplican en servidor con bloqueo de la organización (sin carreras). Cambiar precios o límites exige cambiar `src/contract/plans.ts` en `api` y `app`. Una bajada de plan se rechaza si el uso actual no cabe.

## ADR-016 — Ramas por versión (release/snapshot) y changelog
**Decisión**: sustituye al flujo trunk-based. Cada repo tiene `v‹ver›/release` (base de las tareas) y `v‹ver›/snapshot` (integración/staging); cada tarea va en `v‹ver›/{feat|fix|refactor}/‹titulo›` creada desde `release`, la verifica el responsable en local y, con su OK, el agente la fusiona en ambas en local y hace `git push` (cambio del 2026-12-11; antes fusionaba el responsable). Cada repo mantiene `CHANGELOG.md` (Keep a Changelog). Las ramas `v0.1.0/*` se crearon desde `main` el 2026-12-11.
**Consecuencias**: el responsable controla todo lo que entra en cada versión; los agentes trabajan en tareas pequeñas con contexto nuevo ([guía](../implementacion/README.md)). La CI y el despliegue debían dispararse en ramas de versión (tareas T01–T04, T70); la CI de GitHub Actions se eliminó después de los cuatro repos (solo queda `deploy.yml` en `valeQR-infra`) y las comprobaciones se ejecutan en local (ver la definición de hecho de la [guía](../implementacion/README.md#4-definición-de-hecho-todas-las-tareas)). `main` solo guarda versiones cerradas.

## ADR-017 — Retirada del repo `valeQR-contract`: esquemas en cada repo
**Contexto**: el contrato (esquemas Zod, errores, roles, planes) vivía en `valeQR-contract` y se consumía desde `api` y `app` como dependencia git fijada por tag (ADR-009). En la práctica añadió fricción: `dist/` versionado, `zod` como peerDependency, deploy key `CONTRACT_DEPLOY_KEY` en la CI, tags manuales, instalaciones limpias rotas por tags desfasados y tareas de repo propias que encadenaban `contrato → tag → api → app`.
**Decisión**: se retira `valeQR-contract` (sin borrar el repo; queda con aviso de retirado). `api` y `app` llevan sus propios esquemas en `src/contract/` (copia del contrato 0.4.0, commit `564e42f`) sin dependencia `@autoqr/contract`. No hay tags de contrato ni «contrato por SHA». Un cambio de API se implementa en `api` y se replica en `app` en la misma tarea o en la tarea de `app` que lo consume. Las tareas de contrato pendientes del plan (T24, T45, T64, T75) quedan absorbidas por la primera tarea de `api` que necesita cada esquema.
**Consecuencias**: menos piezas (4 repos, sin deploy key ni tags, CI sin acceso cruzado entre repos) y tareas más pequeñas. **Riesgo**: deriva entre las copias de `api` y `app`. Mitigación: ficheros idénticos (`diff -r valeQR-api/src/contract valeQR-app/src/contract`), tests de contrato en `api` (respuestas vs esquemas), regla de no definir esquemas de la API fuera de `src/contract/` y documentación del procedimiento en [08-api](08-api.md#esquemas-de-la-api). Si la deriva resulta costosa, el plan B es un monorepo `api + app` (o un paquete compartido en un registro).

## ADR-018 — Solo web (PWA), sin app nativa; Web Push VAPID en vez de FCM/APNs
**Contexto**: el plan original (ADR-003) empaquetaba la SPA con Capacitor para Android e iOS, con escáner nativo, deep links, almacenamiento seguro y push por FCM/APNs (T79, T88–T94). Eso exige cuentas de Google Play y Apple Developer, revisión de tiendas, compilación iOS en macOS, un proyecto de Firebase y credenciales de terceros fuera del VPS. El escáner web ya funciona con la cámara del navegador (T62) y el responsable considera suficiente que «la página esté embebida» (PWA / web móvil).
**Decisión** (2026-12-15, responsable): valeQR es **solo web**. No habrá Capacitor, Android/iOS nativos, tiendas ni Firebase/FCM/APNs. La web es responsive e instalable como **PWA** (T95, prioritaria; service worker solo para caché estática y push). Las notificaciones push usan **Web Push con VAPID**, enviado desde el worker del VPS con la librería estándar `web-push` y sin cuentas de terceros (T123 en `api`, T124 en `app`). Todo se despliega en el VPS propio. Las tareas T88–T94 quedan ⏸️ aplazadas (fichas conservadas) y RF-PLT-02 y RF-PLT-03 se retiran. T122 pasa a verificar en navegadores móviles reales. **Sustituye a ADR-003**.
**Consecuencias**: menos coste (sin cuentas de tienda), un único despliegue y sin revisión externa; el escáner depende de la cámara del navegador (HTTPS obligatorio, sin plugins nativos); Web Push en iOS solo funciona con la PWA instalada en la pantalla de inicio (iOS/iPadOS 16.4+) y sin garantías de entrega del sistema; las suscripciones push pasan por los servicios push del navegador (Google, Mozilla, Apple), que se anotan como subencargados en `legal/`. Rotar las claves VAPID invalida todas las suscripciones. Si más adelante hiciera falta una app nativa, se reabre con un ADR nuevo (las fichas T88–T94 siguen ahí). Obsoletas por este ADR: D103, N4, R1, R11, R12 y D77 de [17](17-riesgos-y-preguntas-abiertas.md).

## ADR-019 — Web pública estática en un repo propio (`valeQR-public`)
**Contexto**: `valeqr.es` debía ofrecer algo más que una «landing mínima»: explicar el producto a negocios y posicionarse en buscadores. La SPA de `app.valeqr.es` es autenticada, se renderiza en cliente y está pensada para usuarios, no para el rastreo.
**Decisión** (2026-12-21, responsable): sitio **estático** con **Astro 7** y **Tailwind CSS 4** en un repositorio nuevo, `valeQR-public`, servido por el Caddy del VPS en el apex `valeqr.es`. Cero JavaScript por defecto, fuentes y recursos propios (coherente con [legal/05](../legal/05-aviso-legal-y-cookies.md): solo cookies técnicas, sin analítica de terceros), contacto por correo (sin registro público, ADR-013) y medición solo con Search Console verificado por DNS. Versiona por separado (`v0.1.0`, tag al lanzar). Estrategia completa en [20](20-web-publica.md).
**Consecuencias**: un quinto repo y un sitio más en Caddy (con su CSP y su 404 propios, no el *fallback* de la SPA); los precios, los límites y la marca duplican datos de la app (`plans.ts`, tokens) y deben mantenerse al día; sin analítica en cliente, el aprendizaje de SEO depende de Search Console. Alternativas descartadas: páginas públicas dentro de la SPA (mal SEO, mezcla de CSP y de ciclo de versiones), WordPress/CMS (superficie de ataque y mantenimiento), SSR con Next.js (servidor innecesario).
