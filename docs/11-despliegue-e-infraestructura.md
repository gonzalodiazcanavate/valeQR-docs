# 11 — Despliegue e infraestructura

## Entornos

| Entorno | Dónde | Uso |
|---|---|---|
| `local` | Docker Compose del desarrollador | Desarrollo y agentes |
| `staging` | Mismo VPS: proyecto Compose separado, BD y claves propias (preparado en T70, sin desplegar) | Validación de lo fusionado en `snapshot`, pruebas de la web y la PWA en móviles reales |
| `prod` | VPS principal | Producción |

Dominios (`valeqr.es`, registrado en DonDominio el 2026-12-18 con DNS en Cloudflare Free, registros A «DNS only» hacia el VPS; D125):

| Host | Uso |
|---|---|
| `app.valeqr.es` | Web SPA, y la API bajo `/v1` (mismo origen) |
| `api.valeqr.es` | API para la app móvil y la monitorización |
| `staging.valeqr.es` / `api.staging.valeqr.es` | Staging: web (con `/v1`) y API |
| `valeqr.es` (y `www.valeqr.es` → 301 al apex) | **Web pública estática** (`valeQR-public`, [20](20-web-publica.md)): presentación, SEO, contacto y textos legales. Caddy la sirve desde `/srv/site/current` (symlink atómico), con 404 real y su propia CSP; despliegue por script desde un tag (T135). Variables `SITE_DOMAIN` (inactivo por defecto) y `SITE_ROOT`; `scripts/site-release.sh` y `site-deploy.sh` (hechos en T135). Los registros DNS del apex y `www` **aún no se crean** |
| `status.valeqr.es` | Página de estado (opcional) |

Variables de correo (en `compose/.env`, plantillas `*.env.example`): `SMTP_URL` (vacío = no se envía), `EMAIL_FROM` y `APP_PUBLIC_URL` (base de los enlaces de los emails). **Desarrollo**: `compose/dev.yml` incluye **Mailpit** (SMTP `smtp://127.0.0.1:1025`, bandeja web en `http://localhost:8025`), que no entrega nada fuera de la máquina. El proveedor real de email sigue sin decidir (N3).

DNS con registros A/AAAA y CAA; SPF, DKIM y DMARC para el correo saliente (esencial para la entregabilidad de invitaciones). Sin buzón en el dominio: los usuarios escriben con el formulario de contacto (D132), que la API envía por Brevo a `CONTACT_EMAIL_TO` (solo en el `.env` del servidor). Estado real (2026-12-18): certificados de Let's Encrypt en `app`, `api`, `staging` y `api.staging`; correo por Brevo con el dominio autenticado (SPF, DKIM, DMARC `p=none`) y remitente `no-reply@valeqr.es`.

## VPS recomendado

- Proveedor con centro de datos en la **UE** (preferible España) y bajo coste. **Presupuesto objetivo: ~10 €/mes** en total (VPS + almacenamiento de backups); se amplía si hace falta.
- Dimensionamiento inicial: 2 vCPU / 4 GB RAM / 40+ GB NVMe, suficiente para 1 organización piloto y hasta ~10 a medio plazo. Ubuntu LTS.
- Staging comparte VPS con límites de recursos (o se levanta bajo demanda); se separa si el presupuesto lo permite.
- Firewall del proveedor + `ufw`: solo 22 (restringido por IP si es posible), 80, 443.
- SSH con clave, sin contraseña ni root; `unattended-upgrades`; `fail2ban`.

## Topología Docker Compose (prod)

| Servicio | Imagen | Notas |
|---|---|---|
| `caddy` | `caddy:2` | Proyecto Compose propio (`compose/edge/`), común a producción y staging y único con puertos: TLS automático, HTTP/3, sirve las SPA y el sitio público, proxy de `/v1` y de los dominios de la API, cabeceras de seguridad. El límite de peticiones lo aplica la API |
| `api` | `ghcr.io/gonzalodiazcanavate/valeqr-api:<tag>` | Usuario no root, healthcheck `/readyz`, límite de memoria |
| `worker` | misma imagen que `api`, comando `node dist/worker.js` | Jobs (pg-boss): emails ya implementados; push, caducidad y limpieza, pendientes. Sin puertos ni healthcheck HTTP (`deploy.sh` comprueba que siga `running`); `stop_grace_period: 40s`; mismo endurecimiento que la API, 384 MB |
| `migrate` (perfil `tools`) | misma imagen, `node dist/db/migrate-cli.js` | Migraciones SQL y esquema `pgboss`; se ejecuta antes de levantar `api` y `worker` |
| `postgres` | `postgres:<LTS>` | Imagen propia `valeqr-postgres` (PostgreSQL 17 + pgBackRest). Volumen dedicado, no expuesto; archivado WAL si `PG_ARCHIVE_MODE=on` |
| `s3-relay`, `s3-egress` (perfil `pgbackrest`) | la de `postgres` (`socat`) | Única salida de PostgreSQL hacia el S3 de las copias; solo con el archivado activo. Las copias base se lanzan por cron (`scripts/pgbackrest.sh`) |

Errores: Sentry SaaS (región UE, plan gratuito); GlitchTip autoalojado necesita BD y recursos propios y no cabe en el presupuesto inicial.

Redes por entorno: `db` (interna, sin salida), `edge` (salida de `api` y `worker`), `relay` y `backup` (relés de copias) y `autoqr-proxy-prod` / `autoqr-proxy-staging` (Caddy con la API de cada entorno). Solo `caddy` publica puertos. Detalle en `valeQR-infra/docs/stack.md` y `staging.md`.

## CI/CD

**Estado real (fin de la fase 1)**: la CI de GitHub Actions (`ci.yml`) se eliminó de `api`, `app` e `infra`; las comprobaciones (lint, tipos, tests, build, `docs-check`) se ejecutan en local antes de fusionar. Solo quedan en `valeQR-infra` los despliegues manuales `deploy-web.yml` (web: construye `app` desde `v‹ver›/snapshot` para staging o desde un tag `v‹ver›` para producción), `deploy.yml` (*environment* `production` con reviewers) y `deploy-staging.yml` (*environment* `staging`, imagen `sha-<commit>` construida a mano desde `snapshot`): estos dos, `workflow_dispatch` con el tag de la imagen de la API; ejecutan por SSH `git pull` + `scripts/deploy.sh <tag> [staging]`. El secreto `CONTRACT_DEPLOY_KEY` ya no hace falta (ADR-017). El flujo objetivo, cuando se restablezca la CI, es:

```mermaid
flowchart LR
    PR[Pull Request] --> CI[CI: lint, tipos, tests, audit]
    CI --> M[Merge a main]
    M --> IMG[Build imagen API / build SPA]
    IMG --> STG[Deploy staging]
    STG --> TAG[Tag vX.Y.Z]
    TAG --> APR[Aprobación manual]
    APR --> PRD[Deploy prod por SSH: compose pull + up -d]
    PRD --> SMK[Smoke test /readyz]
```

- **API**: imagen a GHCR con tag inmutable (SHA y semver). `deploy.sh` descarga `api`, `worker`, `migrate` y `caddy`, ejecuta las migraciones **antes** de levantar la nueva versión (job `migrate` una sola vez), arranca después `api` y `worker` (nunca antes de migrar) y comprueba que la API esté `healthy` y el worker `running`; las migraciones deben ser compatibles hacia atrás (patrón expand/contract) para permitir rollback.
- **Sitio público** (`valeQR-public`): build estático desde un tag `v‹ver›` con `scripts/site-release.sh` (`npm ci`, `check-dist`) y `site-deploy.sh` (symlink atómico, 5 versiones); solo producción y a mano (T135; ver `valeQR-infra/docs/deploy.md#sitio-público`). La SPA de `app.valeqr.es` lleva `X-Robots-Tag: noindex, nofollow` (N9), no en `/v1/*`.
- **Web**: build estático servido por Caddy desde un volumen; despliegue atómico (carpeta versionada + symlink). Hoy se lanza a mano con `scripts/web-release.sh` o `deploy-web.yml` (T71; ver `valeQR-infra/docs/deploy.md`).
- **Rollback**: re-desplegar el tag anterior; si hubo migración, solo con migraciones expand/contract. Procedimiento en runbook.
- **Móvil**: no hay app nativa ([ADR-018](16-decisiones-adr.md)); la PWA se despliega con la web. Web Push: claves VAPID (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`) en el `.env` de cada entorno (la privada es secreto sops y solo la recibe el worker; la pública, también la API); rotarlas invalida las suscripciones.
- **Tiempo real (SSE)**: `GET /v1/events` es una respuesta que no acaba. Caddy la reenvía con `flush_interval -1` (sin búfer) y la API marca `Cache-Control: no-transform` para que `encode` no la comprima; Caddy no impone tiempo máximo y la API cierra cada stream a los 15 min (el cliente reconecta). Con un proxy o CDN delante habría que repetir esa excepción.
- Despliegue sin downtime visible: reinicio rápido de la API (<10 s) y reintentos del cliente con idempotencia; evolucionar a blue/green con Caddy si hace falta.

## Backups y recuperación

| Elemento | Frecuencia | Destino | Retención |
|---|---|---|---|
| WAL continuo | Continuo | Object Storage UE (cifrado) | 14 días |
| Backup base completo | Semanal (+ diferencial diario) | Object Storage UE (cifrado) | 14 días (las que hagan falta para volver a cualquier instante del periodo) |
| `pg_dump` lógico cifrado (age) | Diario | Otro proveedor/región | 30 días |
| Configuración e infra | Cada commit | Repositorio `valeQR-infra` (secretos con sops) | — |

- RPO ≤ 15 min, RTO ≤ 4 h (objetivo). **Estado real (D124)**: copia lógica diaria cifrada con `age` (`valeQR-infra/scripts/backup.sh`), guardada **solo en el VPS** con retención de 30 días; sin bucket S3 ni WAL continuo (pgBackRest descartado): **RPO real ≤ 24 h** y, si se pierde el VPS, se pierden también las copias (mejora opcional: rsync nocturno externo). Runbook en `valeQR-infra/docs/backups.md`. `pg_dump` se ejecuta como superusuario porque la RLS forzada impide volcar con el propietario.
- **Prueba de restauración trimestral** automatizada en staging (`scripts/restore-test`) con verificación de integridad (conteos e invariantes del [modelo](05-modelo-de-dominio.md)).
- Claves de cifrado de backups guardadas fuera del VPS.

## Observabilidad

| Señal | Herramienta | Alertas |
|---|---|---|
| Disponibilidad | Uptime Kuma (externo) sobre `/healthz`, `/readyz`, la web y `/v1` a través de ella | Caída > 2 min, certificado a punto de caducar |
| Host | `scripts/host-check.sh` (cron) + latido: disco, `postgres`, `api` y `worker` | Disco > 80 %, servicio parado |
| Logs | Pino JSON → Docker → rotación local (+ Loki opcional) | — |
| Errores | Sentry SaaS UE (plan gratuito); variables preparadas, sin integrar en `api` ni `app` | Nuevos errores, picos |
| Métricas | `/metrics` (Prometheus) + Grafana (fase S) | CPU, RAM, disco > 80 %, latencia p95, tasa 5xx, cola de jobs |
| Auditoría de negocio | `audit_log` | Reversiones de canje, logins de admin, picos de canjes por empleado |
| Backups | Latido de `backup.sh` y `pgbackrest.sh check` (monitor *push* de Uptime Kuma u otro) | Backup no completado, WAL sin archivar |

Estado: disponibilidad, host y latidos **preparados y ensayados en local, sin activar** (T74); métricas, pendientes. Alertas por email. Runbook en `valeQR-infra/docs/monitoring.md`.

## Configuración y secretos

- Config por variables de entorno validadas con Zod al arrancar (fallar rápido).
- Secretos en `valeQR-infra/secrets/*.enc` (sops + age); la clave `age` privada solo en el VPS y en custodia segura del operador.
- Claves de firma de QR con `kid` y rotación programada (solapamiento de claves para tokens vivos).

## Móvil: PWA y Web Push (sin tiendas)

| Tema | Detalle |
|---|---|
| Cuentas | Ninguna de tienda ni de Firebase/Apple/Google para push |
| Instalación | PWA (T95): manifest + service worker; HTTPS obligatorio (Caddy) |
| Push | Web Push con claves VAPID propias, enviado por el worker (T123); en iOS solo con la PWA instalada (16.4+) |
| Enlaces | Los enlaces (invitación, restablecer contraseña) se abren en el navegador; sin `.well-known` de app links (T92 aplazada) |

## Runbooks a escribir en `valeQR-infra`

Despliegue, rollback, restauración de BD, rotación de claves (QR, sesiones, backups), respuesta a incidentes, alta/baja de VPS, renovación de certificados (Caddy automático), actualización de PostgreSQL mayor.
