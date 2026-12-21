# 15 — Roadmap

Por fases y con criterios de salida (sin estimaciones temporales). El desglose en tareas para agentes de las fases 1–3 está en la [guía de implementación](../implementacion/README.md); lo pendiente de la fase 2 son las tareas T96–T122 (incluyen adelantar RF-STAT-07, T116 y T117). **Solo web** ([ADR-018](16-decisiones-adr.md)): T88–T94 (app nativa) están aplazadas; se añaden T123 y T124 (Web Push).

## Fase 0 — Documentación y fundamentos (completada)

- Documentación completa, plantillas de agentes y skills, marca, borradores legales.
- Preguntas abiertas de [17](17-riesgos-y-preguntas-abiertas.md) respondidas por el responsable.
- Salida: documentación aprobada por el responsable.

## Fase 1 — Cimientos técnicos (✅ completa — 2026-12-12; ver [19](19-estado-de-implementacion.md))

Las tareas T00–T23 de la [guía](../implementacion/README.md#7-tablero-de-estado) están fusionadas en `v0.1.0/release` y `v0.1.0/snapshot` de los cuatro repos.

- **Hecho**: repos `valeQR-*` con `AGENTS.md`, `docs/index.md`, changelog y plantillas de PR; flujo de ramas por versión (ADR-016); esquemas de la API en `src/contract/` de `valeQR-api` y `valeQR-app` (el repo `valeQR-contract` se retiró, ADR-017); CORS por configuración; router con rutas protegidas en la app; paginación por cursor en `/v1/platform/orgs`.
- **Hecho**: worker pg-boss con encolado transaccional, servicio `worker` y Mailpit en Compose, módulo de email por cola (ADR-010).
- **Hecho**: autenticación sin invitaciones — login/logout, recuperación de contraseña (RF-AUTH-04), verificación de email (RF-AUTH-03), MFA TOTP con login en dos pasos (RF-AUTH-06), sesiones remotas y bloqueo progresivo (RF-AUTH-05), aceptación de términos (RF-AUTH-10) y MFA reciente obligatorio en plataforma (R10), con sus pantallas en la web.
- **Cambió de fase** respecto al plan inicial: invitaciones y alta por invitación (RF-AUTH-01, 08) → fase 2 (T27, T28, T33, T37); despliegue automático a staging → T70; monitorización → T74; WAL continuo → T73. Los tests de aislamiento RLS existen (`tenancy.test.ts`); la matriz automática rol × endpoint llega con T36.
- Salida cumplida: tests de aislamiento sobre la base de datos real y flujo de auth completo en local. La CI de GitHub Actions se eliminó hasta que el proyecto esté más avanzado.

## Fase 2 — Núcleo del producto (web)

- Organizaciones, sedes y memberships (RF-PLAT-01..05, RF-ORG-01..04, 06, 07, 09, 10).
- Tickets, tipos y emisión (RF-TKT-01..08, 13).
- QR dinámico y estático, PDF imprimible (RF-TKT-06, 10..12).
- Canje con atomicidad e idempotencia (RF-RDM-01..06, 09..11) — escaneo probado con cliente web de prueba.
- Libro inmutable y reversión (RF-PLAT-06, RF-AUD-01).
- Estadísticas básicas por rol (RF-STAT-01..06).
- Salida: criterios 1–5 del [BRD](01-brd.md) cumplidos en staging.

## Fase 3 — Comunicación y web móvil

- **PWA instalable (T95, prioritaria)**; sin app nativa, escáner nativo ni deep links ([ADR-018](16-decisiones-adr.md); T88–T94 ⏸️).
- Web Push VAPID (T123, T124), SSE, notificaciones in-app y email (RF-NTF-01..03).
- Mensajería cliente ⇄ organización (RF-MSG-01..05).
- Perfil y borrado de cuenta (RF-PRF, RF-AUTH-09).
- Salida: flujo completo en navegadores móviles reales (Chrome/Android, Safari/iOS) y como PWA instalada (T122).

## Fase 4 — Endurecimiento y piloto

- Revisión de seguridad completa, pruebas de carga, accesibilidad, restauración de backup.
- Documentos legales: borradores en [legal/](../legal/) (redactados por el agente); revisión por asesor legal antes de operar con datos reales.
- Piloto con la autoescuela: migración de vales existentes, formación, soporte.
- Salida: objetivos OB-01..OB-04 medidos durante el piloto.

## Web pública (transversal a las fases)

- Sitio estático `valeqr.es` (`valeQR-public`): presentación, SEO y contacto. Estrategia en [20](20-web-publica.md); tareas T129–T137 en [fase-web-publica](../implementacion/fase-web-publica.md). Debe estar publicada **antes del piloto** (Fase 4) si se quiere captar más organizaciones; los textos legales dependen de N1.

## Fase 5 — Evolución (backlog priorizable)

| Elemento | Requisito |
|---|---|
| Caducidades avanzadas (reglas, renovaciones) | RF-TKT-13 |
| Importación CSV, exportaciones | RF-ORG-05, 08; RF-STAT-07 |
| Passkeys | RF-AUTH-07 |
| Suplantación auditada, panel de plataforma | RF-PLAT-08, 09 |
| Canje manual por código | RF-RDM-07 |
| Preferencias de notificación, descarga de datos | RF-NTF-04, RF-PRF-03 |
| Canje offline | RF-RDM-08 |
| Adjuntos y asignación en mensajería | RF-MSG-06, 07 |
| Informes periódicos por email | RF-STAT-08 |
| Wallets (Apple/Google) | — |
| Más idiomas y verticales | RNF-I18N-01 |
| Posible migración a monorepo | ADR-009 |
