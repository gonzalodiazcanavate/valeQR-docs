# 17 — Riesgos y preguntas abiertas

## Decisiones del responsable (preguntas resueltas)

| # | Pregunta | Respuesta del responsable | Impacto en la documentación |
|---|---|---|---|
| Q1 | Nombre y dominio | Producto **AutoQR**; dominio previsto `autoqr.com` (por confirmar) | Renombrado en todos los documentos, logo y dominios ([12](12-diseno-y-marca.md), [11](11-despliegue-e-infraestructura.md)) |
| Q2 | ¿Tickets impresos? | Sí: se pueden imprimir y escanear el QR desde el impreso | QR estático revocable, PDF imprimible: RF-TKT-10..12, RF-RDM-10, ADR-007 |
| Q3 | ¿Tipos de ticket? | Un ticket = una clase; la organización define nombre, utilidad y metadatos | Tipos y metadatos pasan a MVP: RF-TKT-07, `ticket_types.metadata` |
| Q4 | Caducidad | Solo si la organización fija una fecha | RF-TKT-13; `expires_at` nullable |
| Q5 | Cobro | La aplicación no cobra nada; lo gestiona el responsable por otra vía | RF-PLAT-10 [RETIRADO]; planes con límites sin cobro en la app (RF-PLAT-11, ADR-015) |
| Q6 | Menores de 14 años | No | Términos exigen ≥ 14 años; riesgo R7 reducido |
| Q7 | `org_admin` que canjea; varios admins | Sí a ambos | Regla 8 de [02](02-usuarios-y-roles.md) |
| Q8 | Reclamaciones sobre un canje | El cliente reclama al `org_admin`, que decide | RF-MSG-04; la reversión sigue siendo solo del admin de plataforma |
| Q9 | Soporte | `soporte@autoqr.com` (puede cambiar) | [11](11-despliegue-e-infraestructura.md) |
| Q10 | Escala esperada | 1 organización piloto; hasta ~10 a medio plazo | RNF-CAP-01, RNF-COST-01, escalado nivel 0 |
| Q11 | Proveedores y presupuesto | UE (a ser posible España), bajo coste, ~10 €/mes en total | VPS 2 vCPU/4 GB; Sentry SaaS en lugar de GlitchTip; staging ligero |
| Q12 | Multi-repo o monorepo | Indiferente; criterio del agente | Multi-repo (ya creado); contrato por tag sustituido por esquemas en cada repo (ADR-009, ADR-017) |
| Q13 | Datos de clientes visibles para empleados | Nombre, email y teléfono (opcional) | Matriz de permisos [02](02-usuarios-y-roles.md) |
| Q14 | Geolocalización | No | Sin cambios |
| Q15 | Términos al registrarse | Sí, aceptar términos y condiciones | RF-AUTH-10, `terms_acceptances` |
| Q16 | Multi-sede | Sí | `locations`, RF-ORG-09/10, RF-RDM-11 |
| Q17 | Documentos legales | Los redacta el agente; después los revisa un asesor | Borradores en [legal/](../legal/) |

## Preguntas abiertas

| # | Pregunta | Decisión por defecto | Bloqueante |
|---|---|---|---|
| N1 | Datos del titular para los documentos legales (nombre o razón social, NIF/CIF, domicilio, email de contacto) | Marcadores `[TITULAR]`, `[NIF]`, `[DOMICILIO]` en los borradores | **Sí, antes del piloto** |
| N2 | Registrar `autoqr.com` y confirmar `soporte@autoqr.com` | Se asumen esos valores | Antes de publicar |
| N3 | Proveedor concreto de VPS, email transaccional y almacenamiento de backups | Se evaluarán opciones UE de bajo coste al empezar el despliegue. **Estado tras la fase 1**: el código envía por SMTP genérico (`SMTP_URL`, `nodemailer`; Mailpit en desarrollo) y cambiar de proveedor solo exige configurar la URL o implementar `EmailSender`; sigue **abierta** (sin proveedor real no se envía ningún email en staging/producción) | Antes de staging |
| N4 | ¿Cuenta de desarrollador de Apple/Google a nombre de persona física o de empresa? Afecta al nombre que ve el usuario y a la revisión | Se decide al abrir las cuentas | Antes de Fase 3 |
| N5 | ¿QR estático permitido por defecto en todas las organizaciones? | Sí, con opción de desactivarlo por organización | No |
| N6 | ¿Los empleados pueden regenerar el QR estático de un cliente? | No: solo el titular y el `org_admin` | No |

## Registro de riesgos

| ID | Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|---|
| R1 | Apple rechaza la app por requerir cuenta sin registro propio | Media | Alto | Cuenta demo, descripción B2B, funcionalidad nativa real (cámara, push), borrado de cuenta in-app; alternativa: distribución como app personalizada/B2B |
| R2 | Fuga de datos entre organizaciones | Baja | Crítico | RLS + tests automáticos de aislamiento + revisión de seguridad |
| R3 | Fraude con QR copiado (captura o fotocopia del impreso) | Media | Medio | QR dinámico de 90 s, un solo uso, regeneración del estático, auditoría de `qr_kind`, estadísticas por empleado, opción de desactivar el estático |
| R4 | Pérdida de datos por fallo del VPS | Baja | Crítico | WAL continuo, backups cifrados fuera del VPS, pruebas de restauración |
| R5 | Indisponibilidad con un único VPS | Media | Medio | Monitorización, runbooks, RTO ≤ 4 h; ruta de escalado documentada |
| R6 | Bus factor 1 (un único operador) | Alta | Alto | Documentación exhaustiva, runbooks, infra como código, custodia de claves/credenciales documentada fuera del equipo |
| R7 | Menores de 14 años con cuenta pese a los términos | Baja | Medio | Términos explícitos, responsabilidad de la organización al dar el alta |
| R8 | Deriva entre documentación y código | Alta | Medio | Protocolo de contexto, agente Docs Keeper, `docs-check` en CI |
| R9 | Entregabilidad del email (invitaciones en spam) | Media | Medio | SPF/DKIM/DMARC, proveedor reputado, enlaces compartibles manualmente por el admin |
| R10 | Cuenta de admin de plataforma comprometida | Baja | Crítico | **Mitigado en la fase 1 (T23)**: MFA TOTP obligatorio y reciente (`PLATFORM_MFA_MAX_AGE_MIN`, 720 min) en todo `/v1/platform/*`, secreto TOTP cifrado, anti-repetición de códigos, bloqueo progresivo y auditoría. Pendiente: códigos de recuperación, passkeys (fase S), alertas, acceso mínimo |
| R11 | Dependencias de plugins Capacitor sin mantenimiento | Media | Medio | Usar plugins oficiales/activos, aislar tras `platform/`, revisión en Renovate |
| R12 | Coste de cuentas de tienda y compilación iOS dentro de un presupuesto de ~10 €/mes | Cierta | Bajo | Las cuentas de tienda son costes aparte del VPS; CI con macOS gratuito mientras sea viable |
| R13 | Sobre-ingeniería por parte de agentes | Media | Medio | Reglas en `AGENTS.md`, revisión humana, alcance por fases |
| R14 | Cambio de esquemas de la API rompe apps ya publicadas, o deriva entre `src/contract/` de api y app | Media | Alto | Compatibilidad hacia atrás, versión mínima soportada, `/v1` estable |
| R15 | Documentos legales redactados sin revisión profesional | Media | Alto | Marcados como borrador; revisión por asesor antes de tratar datos reales |
| R16 | Recursos justos en un VPS de 4 GB (API + worker + PostgreSQL + staging) | Media | Medio | Límites de memoria por contenedor, staging bajo demanda, monitorización de RAM, subir de plan es barato |

## Decisiones de implementación a revisar (fases 1 y 2)

Decisiones tomadas por los agentes al implementar las tareas de la guía (T00 en adelante) que no estaban fijadas en los requisitos. Están en el código y en los CHANGELOG de los repos; el responsable debe confirmarlas o cambiarlas.

| # | Decisión tomada | Dónde | A revisar |
|---|---|---|---|
| D1 | **Rutas web de los emails**: `/restablecer-password?token=`, `/verificar-email?token=` y `/invitacion` (el enlace es `APP_PUBLIC_URL` + ruta). Las pantallas de la app usan además `/recuperar-password`, `/mfa/alta`, `/terminos` y `/account/sessions` (las fichas decían `/forgot-password`, `/reset-password`, `/verify-email`) | `api/docs/email.md`, `app/docs/routing.md` | Si se quieren URL en inglés o con otro prefijo; cambiar plantillas y rutas a la vez |
| D2 | **Nombres de campo de auth** del contrato: `mfa_required`/`mfa_token`, `mfa_enabled`, `mfa_enrollment_required`, `email_verified`, `terms_accepted` (solo en `GET /v1/me`), códigos `AUTH_TOKEN_INVALID` (410) y `AUTH_MFA_INVALID` (401). El `mfa_code` opcional de `loginRequestSchema` se ignora (siempre dos pasos) | `api/src/contract/auth.ts` | Consolidar antes de publicar apps móviles (R14) |
| D3 | **Bloqueo progresivo por cuenta**: desde el 5.º fallo, 1 min duplicándose hasta 1 h, con el mismo `AUTH_INVALID_CREDENTIALS` y sin `Retry-After`. Un atacante puede bloquear a otro usuario hasta 1 h (el rate limit por IP lo frena); el contador no baja al expirar el bloqueo; no hay desbloqueo manual (previsto en T34) | `api/docs/auth.md` | Si se acepta el riesgo de denegación de servicio o se añade bloqueo por IP+cuenta o CAPTCHA |
| D4 | **MFA sin códigos de recuperación ni desactivación**: perder el dispositivo TOTP exige intervención del operador (reset en plataforma, T34). `mfa/enroll` con MFA ya activo responde 422 | `api/docs/auth.md`, `app/docs/auth.md` | Antes del piloto: códigos de recuperación (hash) y desactivación con contraseña y código |
| D5 | **Sesión con duración fija** (`SESSION_TTL_DAYS`, 30 por defecto, renovada solo en `last_used_at`), no la caducidad deslizante de 14 días/12 h de inactividad ni la absoluta de 90 días de [09](09-seguridad-y-privacidad.md); sin rotación del token al elevar privilegios | `api/src/config.ts` | Si se implementa la política de [09](09-seguridad-y-privacidad.md) o se actualiza ese documento |
| D6 | **MFA reciente**: 720 min por defecto; `0` rechaza siempre; `mfa/confirm` marca la sesión como verificada; la UI de re-verificación no existe (la web debe llevar a iniciar sesión de nuevo hasta T44) | `api/docs/auth.md` | Plazo adecuado y cuándo añadir la UI |
| D7 | **Términos**: aceptación por documento (dos `POST`), `terms_accepted` exige ambos; la guardia `requireTermsAccepted` se aplica a plataforma y, desde T25, a las rutas de organización | `api/docs/auth.md`, `api/docs/org-context.md` | Resuelto en T25 |
| D8 | **Email**: entrega «al menos una vez» (un reintento tras fallo posterior al envío puede duplicar); el payload del job lleva el token en `pgboss.job` hasta su retención; la API encola con un cliente `pg-boss` propio; el tiempo de respuesta de `password/forgot` difiere ligeramente si la cuenta existe | `api/docs/email.md`, `api/docs/auth.md` | Retención de `pgboss.job` y si el hallazgo de temporización importa |
| D9 | **Contraseña** 12–128 caracteres, sin comprobación de contraseñas filtradas | `api/src/contract/schemas.ts` | HIBP (opcional en [09](09-seguridad-y-privacidad.md)) |
| D10 | **Sin CI**: la CI de GitHub Actions se eliminó de los repos «hasta que el proyecto esté más avanzado»; no hay publicación automática de imágenes ni comprobación remota (afecta a R8 y a la checklist de [09](09-seguridad-y-privacidad.md)) | CHANGELOG de `api`, `app`, `infra` | Cuándo reintroducirla (al menos `lint`/`test`/`gitleaks`, antes de staging) |
| D11 | **`platform_admin` en rutas de organización**: sin membership recibe 404, pese a que la matriz de [02](02-usuarios-y-roles.md) le concede esas acciones; no hay acceso implícito hasta definir la suplantación (regla 6 de 02, fase S) o rutas de plataforma específicas | `api/docs/org-context.md` | Cómo da soporte la plataforma sobre datos de una organización |
| D12 | **Estados en el contexto de organización**: membership `removed` → 404; `suspended` → 403 `FORBIDDEN_ROLE` (no hay código propio); organización `closed` → 404; `suspended` → `ORG_SUSPENDED` solo para miembros; `orgId` mal formado → 404. `GET /v1/me` y `/v1/me/memberships` **omiten** las organizaciones suspendidas, así que la app no puede mostrarlas como tales | `api/docs/org-context.md` | Si T38 debe listar las suspendidas (añadiría el estado al esquema) y si hace falta un código para membership suspendida |
| D13 | **Vista de la organización para miembros**: cualquier miembro ve `name`, `slug`, `legal_name`, `vertical`, `timezone` y `status`; no ve plan, `tax_id` ni ajustes (estos solo el `org_admin`). El ajuste `require_mfa` se guarda (T26) pero **no se exige**: [02](02-usuarios-y-roles.md) lo prevé para `org_admin`, pero no está decidido el punto ni las condiciones de aplicación | `api/src/contract/orgs.ts`, `api/docs/org-context.md` | **Pendiente**: exigir `require_mfa` (a qué roles, si basta MFA activo o verificación reciente, qué código de error y cómo se da de alta quien no lo tiene, incluido el admin que lo activa). Campos visibles para clientes (p. ej. NIF como responsable del tratamiento) |
| D14 | **Lectura y alcance de los ajustes**: `GET /v1/orgs/{orgId}` incluye `settings` solo para `org_admin` (no hay ruta aparte). `legal_name`, `tax_id`, `slug` y `vertical` no son editables por la organización, y la plataforma tampoco tiene aún ruta para editarlos; sin logo | `api/docs/org-context.md` | Quién corrige los datos fiscales y cuándo se añade el logo |
| D15 | **Caducidad por defecto**: el ajuste `default_expiry_days` se guarda (RF-TKT-03, «por defecto de la organización») pero RF-TKT-13 habla de la del tipo de ticket (`default_validity_days`); nada la aplica todavía | `api/docs/org-context.md` | **Antes de T47**: precedencia (propuesta: fecha al emitir → tipo → organización → sin caducidad) y si el `null` del tipo significa «heredar» o «no caduca» |
| D16 | **Email verificado al aceptar**: se da por hecho que el enlace llegó al buzón del invitado. Quien reciba el enlace puede crear la cuenta con ese email, marcada como verificada. **En plataforma (T28) el enlace se devuelve al crear la invitación**, como pide la ficha (R9, compartirlo a mano): el llamante es un `platform_admin` de confianza con MFA reciente; no se registra en logs ni auditoría | `api/docs/invitations.md`, `api/docs/platform-orgs.md` | **Antes de T33, pendiente de confirmación del responsable**: recomendación para las invitaciones de organización, **no devolver el enlace** a quien invita (solo por email). T42 prevé «copiar enlace»: habría que quitarlo, o aceptar el riesgo dejando sin verificar el email de quien acepte por enlace manual |
| D17 | **Respuestas al aceptar**: cuenta existente sin sesión → 401 `AUTH_INVALID_CREDENTIALS` (igual que sin `name`/`password`); otro email → 403 `FORBIDDEN_ROLE` (no hay código propio); membership activa → 422 sin cambiar el rol; `suspended` → 403; organización suspendida → `ORG_SUSPENDED` sin consumir; cerrada → 410. No se abre sesión al aceptar | `api/docs/invitations.md` | Si conviene un código específico o el inicio de sesión automático (decidir antes de T37) |
| D18 | **Alcance y contrato de la aceptación**: una membership `removed` se reactiva con el rol invitado y sin sus sedes; las invitaciones pendientes no reservan plaza. `GET` no expone `account_exists` (la pantalla debe ofrecer «ya tengo cuenta» y «crear cuenta»), el email va como `email_masked` y `accept` exige `accept_terms_version` y `accept_privacy_version` | `api/src/contract/`, `api/docs/invitations.md` | Si la pantalla necesita saber si hay cuenta (revelaría su existencia a quien tenga el enlace) |
| D19 | **Enlace de plataforma solo al crear**: las respuestas de `POST /v1/platform/org-invitations` y `POST /v1/platform/orgs` lo incluyen; `GET /v1/platform/org-invitations` no, porque la BD solo guarda el hash (no se almacena el token de forma reversible). Si se pierde: revocar y crear otra. Tampoco hay «reenviar» en plataforma | `api/docs/platform-orgs.md` | T43 debe mostrar y permitir copiar el enlace al crearla (la ficha habla de una «lista con enlace copiable», que así no es posible) |
| D20 | **Invitación del primer `org_admin` (alta manual)**: aparece y se revoca en `/v1/platform/org-invitations`. Si caduca o se revoca, la organización queda sin admin y **no hay ruta para reinvitar** (T33 exige ser `org_admin`; D11). Tampoco al crearla sin `admin_email` | `api/docs/platform-orgs.md` | **Antes del piloto**: añadir una ruta de plataforma para invitar al admin de una organización existente |
| D21 | **Datos del alta por invitación**: el invitado elige `name`, `slug`, `legal_name` y `tax_id`, los cuatro obligatorios (en el alta manual, razón social y NIF siguen opcionales), sin validar el formato del NIF; puede cambiar el nombre sugerido; el plan no lo elige. No se limita el número de invitaciones pendientes para un mismo email | `api/src/contract/`, `api/docs/platform-orgs.md` | Si el NIF debe validarse (España) y si razón social y NIF son obligatorios |
| D22 | **Organizaciones sin sede**: [05](05-modelo-de-dominio.md) dice que toda organización tiene al menos una y que se crea una por defecto, pero ni el alta manual ni la de invitación la crean. T29 impide desactivar la última activa; la primera la crea el `org_admin` | `api/docs/locations.md` | **Antes de T47/T52**: crear la sede por defecto al dar de alta la organización (y en las existentes) o cambiar el requisito |
| D23 | **Alta manual**: `name` es obligatorio aunque la cuenta exista (se ignora). Añadir un email con cuenta no pide consentimiento y muestra al admin su nombre y teléfono. El empleado solo ve clientes `active`; los dados de baja no aparecen en ningún listado | `api/docs/members.md` | Si el alta de una cuenta existente debe pasar por invitación (consentimiento) |
| D24 | **Invitaciones de organización** (aplica la recomendación de D16): la API **no devuelve el enlace** a quien invita, así que T42 no puede ofrecer «copiar enlace». Las vigentes reservan plaza al invitar o reenviar, pero el alta manual no las cuenta | `api/docs/invitations.md` | Confirmar; si el alta manual debe respetar las plazas reservadas |
