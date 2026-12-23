# 09 — Seguridad y privacidad

## 1. Incongruencias y mejoras detectadas respecto a la descripción original

| # | Observación | Decisión tomada |
|---|---|---|
| 1 | "Control total" del administrador sin límites es un riesgo (cuenta única con poder sobre todos los datos) | MFA obligatorio, auditoría inmutable de sus acciones, suplantación con motivo y caducidad, acceso solo desde panel dedicado |
| 2 | Un QR con identificador permite copia/reenvío y canje por terceros; además se quieren **tickets impresos** (QR fijo) | QR dinámico firmado de 90 s para pantalla; QR estático firmado e imprimible con `static_qr_version` revocable; ambos de un solo uso y con estado validado en BD. El riesgo residual del impreso es el mismo que el de un vale en papel |
| 3 | "Lo único que no se puede modificar es lo canjeado" no define cómo corregir errores | Libro append-only; el admin de plataforma **revierte** mediante un registro nuevo, nunca borra |
| 4 | Un empleado podría canjear sus propios tickets (es también cliente de otra org o lo es en la misma) | Auto-canje prohibido por regla de dominio y por constraint |
| 5 | Roles por organización: riesgo de fuga entre organizaciones | `organization_id` en toda tabla + RLS + tests de aislamiento obligatorios |
| 6 | Enlaces de registro por correo | Token aleatorio de 256 bit, hash en BD, un solo uso, caducidad (7 días por defecto), revocable, sin revelar existencia de cuentas |
| 7 | Posible menores como clientes | Se descartan menores de 14 años (términos de uso); no se recoge fecha de nacimiento |
| 8 | El "derecho al olvido" choca con un libro inmutable | Anonimización del usuario conservando el libro (base legal: interés legítimo/obligación de auditoría) |
| 9 | No se menciona alta de cuenta para stores | Apple exige poder borrar la cuenta desde la app; se incluye (RF-AUTH-09) |
| 10 | No se especifica facturación (sólo planes con límites) | Fuera de la aplicación por decisión del responsable |
| 11 | Baja de un cliente con tickets activos | Los tickets se conservan; quedan bloqueados mientras no haya membership activa; reactivables |
| 12 | Falta canal de soporte/contacto con el desarrollador | Se añade email de soporte y política de incidencias (ver preguntas abiertas) |

## 2. Modelo de amenazas (STRIDE resumido)

| Amenaza | Ejemplo | Control |
|---|---|---|
| Suplantación | Robo de credenciales | argon2id, rate limit, bloqueo progresivo, MFA, sesiones revocables, alertas de login nuevo |
| Manipulación | Alterar un canje | Tablas append-only, permisos mínimos de BD, auditoría |
| Repudio | "Yo no canjé eso" | Registro con actor, dispositivo, IP y hora; auditoría |
| Revelación de información | Un cliente ve datos de otra org | RLS + policies + tests de aislamiento; IDs UUID v7 no enumerables (no es control de acceso, solo reduce ruido) |
| Denegación de servicio | Floods al canje o login | Rate limiting por IP en la API (Caddy le pasa la IP real), límites de cuerpo, timeouts |
| Elevación de privilegios | Cliente que se cambia de rol | El rol solo se modifica en endpoints de `org_admin`; nunca se acepta del cliente; tests de autorización por rol/endpoint |
| Fraude de canje | QR compartido, fotocopia del impreso, doble canje | QR dinámico corto, un solo uso, `UPDATE ... WHERE status='active'`, regeneración del QR estático, `qr_kind` auditado, opción por organización de desactivar el QR estático |
| Fraude interno | Empleado canjea sin clase | Registro por empleado, estadísticas y detección de anomalías (picos), reversión posible por admin |

## 3. Controles técnicos

### Autenticación y sesiones
- Contraseñas con **argon2id**; longitud **12–128** (`passwordSchema`); comprobación contra contraseñas filtradas (k-anonymity HIBP) opcional, aún no implementada.
- Sesión opaca de 256 bit; en BD solo su hash. **Duración fija desde el login** (D129): 30 días con «Recuérdame» (`SESSION_TTL_DAYS`) y 1 día sin él (`SESSION_SHORT_TTL_DAYS`); las cookies caducan a la vez. Sin refresh token: la sesión se comprueba en BD en cada petición y se puede revocar al instante. No hay caducidad por inactividad (D5).
- Cierre de las sesiones al cambiar o restablecer la contraseña (al cambiarla se conserva la actual). La rotación del token al elevar privilegios no está implementada (D5).
- **TOTP** (RFC 6238, SHA-1, 6 dígitos, ±1 paso) con anti-repetición del código (`users.mfa_last_step`). Login en dos pasos con `mfa_token` de 5 min, un solo uso y máx. 5 intentos. **Códigos de recuperación** (T110): 10 por conjunto, 60 bits cada uno, solo el SHA-256 en `mfa_recovery_codes`, un solo uso garantizado por un `UPDATE … WHERE used_at IS NULL` (también con peticiones simultáneas); se muestran solo al confirmar MFA o regenerar, y sirven en `mfa/verify` y `mfa/disable`. **Desactivar MFA** exige contraseña y código, se rechaza para `platform_admin` y para quien pertenezca a una organización con `require_mfa`, y los fallos (también los de `mfa/recovery-codes`) cuentan para el bloqueo por cuenta (D99). El reset de plataforma borra los códigos. Passkeys en fase S.
- **MFA reciente en plataforma** (R10): todo `/v1/platform/*` exige MFA activo y una verificación de la sesión de menos de `PLATFORM_MFA_MAX_AGE_MIN` minutos (720 por defecto; `0` = siempre rechaza); se renueva con `POST /v1/auth/mfa/reverify`. El primer `platform_admin` debe dar de alta MFA antes de usar la plataforma.
- **MFA recomendada al personal** (T106, D117 en [17](17-riesgos-y-preguntas-abiertas.md)): no es obligatoria salvo para `platform_admin`. La API marca `mfa_recommended` en login, `GET /v1/me` y `GET /v1/me/memberships` para `org_admin` y `employee` sin MFA; ninguna ruta se bloquea. El ajuste `require_mfa` (RF-ORG-06) queda sin efecto.
- **Ajustes de organización**: solo el `org_admin`; en BD, fuera del contexto de plataforma la aplicación solo puede cambiar `name`, `timezone` y `settings` (nunca plan, estado, slug ni datos fiscales). Cada cambio queda en `audit_log`.
- **Bloqueo progresivo por cuenta** (desde el 5.º fallo consecutivo: 1 min, duplicándose, tope 1 h) más rate limit por IP; todo rechazo, también durante el bloqueo, responde el mismo `AUTH_INVALID_CREDENTIALS`. Límite conocido: el bloqueo por cuenta permite a un atacante bloquear a otro usuario hasta 1 h (acotado por el rate limit de IP); la plataforma puede desbloquear a mano (T34). Los códigos MFA erróneos del login cuentan igual (D99); con la cuenta bloqueada, `mfa/verify` responde `AUTH_TOKEN_INVALID`.
- **Tokens de un solo uso** (recuperación, verificación de email, `mfa_token`): 32 bytes aleatorios, solo se guarda el SHA-256 en `auth_tokens`, caducan y se consumen al usarse. La recuperación de contraseña revoca todas las sesiones.
- **Perfil y cambio de credenciales** (T82): cambiar la contraseña o el email exige la contraseña actual (no basta la sesión); un fallo se audita y cuenta para el bloqueo progresivo por cuenta. El cambio de contraseña revoca las demás sesiones e invalida los enlaces de recuperación; el de email no se aplica hasta confirmar un enlace de un solo uso (48 h, solo hash) enviado a la dirección **nueva**, avisa a la antigua al pedirlo y al completarlo, revoca todas las sesiones y no revela si la dirección nueva ya tiene cuenta. Límite por IP y 5 solicitudes de cambio de email por usuario y hora.
- **Invitaciones** (T27): token de 256 bit, solo su SHA-256 en `invitations.token_hash`, 7 días por defecto, un solo uso (bloqueo de fila, sin carreras) y límite por IP. La consulta enmascara el email y no indica si hay cuenta. El token va en la ruta y la API lo sustituye por `[redacted]` en sus logs; **pendiente** hacer lo mismo en los logs de acceso de Caddy u otro proxy (también `/invitacion?token=` de la web).
- **Invitaciones de plataforma** (T28): solo `platform_admin` con MFA reciente. El enlace se devuelve únicamente al crear la invitación (`cache-control: no-store`), no se registra en logs ni en auditoría y no se puede reconstruir desde la BD. Se puede revocar. El email en cola (`pgboss.job`) sí contiene el token hasta su retención ([17](17-riesgos-y-preguntas-abiertas.md), D8).

### Autorización
- Una única capa de `policies` por acción, probada de forma exhaustiva (tabla rol × endpoint).
- Denegado por defecto. Verificación de membership y estado de la organización por petición: en `/v1/orgs/{orgId}/...` la hace la guardia `orgContext` (T25), que exige además los términos aceptados y ejecuta el handler con el contexto RLS de la organización. Una organización ajena, cerrada o inexistente responde el mismo 404.
- RLS como segunda barrera.

### Datos
- TLS en todo el tránsito; HSTS. Cifrado de disco del VPS y de los backups.
- Secretos fuera del repo (variables de entorno en el servidor, `sops`/`age` para ficheros cifrados en el repo de infra).
- `users.mfa_secret_enc` cifrado a nivel de columna con **AES-256-GCM** (IV aleatorio de 12 bytes, formato versionado `v1.…`, id de usuario como dato autenticado) y la clave `MFA_ENCRYPTION_KEY` (32 bytes en base64 o 64 hex), obligatoria en producción y guardada como secreto de despliegue. Rotarla invalida los secretos existentes (los usuarios repiten el alta); el formato `v1` permite introducir rotación con varias claves.
- Logs sin contraseñas, tokens ni cuerpos de mensajes; email enmascarado.

### Aplicación web
- CSP estricta, sin `eval`; `HttpOnly`/`Secure`/`SameSite` en cookie; protección CSRF; sanitización y escape de mensajes (texto plano, sin HTML).
- Dependencias fijadas y vigiladas (Renovate, `pnpm audit`, Trivy sobre imágenes) y `gitleaks`. Sin CI (D10 en [17](17-riesgos-y-preguntas-abiertas.md)) no hay escaneo automático: se ejecutan a mano antes de cada release.

### Web móvil y PWA ([ADR-018](16-decisiones-adr.md))
- Sesión solo en cookie `HttpOnly`; nunca tokens en `localStorage` ni en cachés.
- El service worker (T95) solo cachea estáticos versionados: nunca `/v1` ni HTML con datos de sesión; al cerrar sesión no queda nada de usuario en cachés.
- Web Push: las suscripciones (`endpoint`, `p256dh`, `auth`) son secretos del dispositivo: no se devuelven por la API ni se registran en logs; se borran al borrar la cuenta y cuando el servicio push responde 404/410, y la web las da de baja al cerrar sesión y, en el navegador, cuando ve que no hay sesión o que es de otra cuenta (T124). La API no liga la suscripción a una sesión: revocar una sesión o cambiar la contraseña no la borra (D113). El endpoint es entrada no confiable: solo HTTPS público, con comprobación de la IP al conectar y sin seguir redirecciones (SSRF). Clave privada VAPID solo en el worker (sops).
- Deshabilitar captura de pantalla en pantallas sensibles **no** se aplica a la pantalla de QR (la mitigación es el QR de corta vida).

### Infraestructura
- VPS: acceso SSH solo con clave, sin root, `fail2ban`/`sshguard`, firewall (80/443/22 limitado), actualizaciones automáticas de seguridad.
- PostgreSQL no expuesto a internet; red interna de Docker.
- Contenedores con usuario no root, sistema de ficheros de solo lectura donde sea posible.
- Backups cifrados con claves separadas de las del VPS.

## 4. Privacidad (RGPD / LOPDGDD)

| Aspecto | Decisión |
|---|---|
| Roles RGPD | La **organización** es responsable del tratamiento de los datos de sus clientes y empleados; el **desarrollador** es **encargado del tratamiento** → contrato de encargo (art. 28) con cada organización. Para los datos de cuentas del propio administrador, es responsable |
| Base legal | Ejecución del contrato/relación entre organización y cliente; interés legítimo para auditoría |
| Datos tratados | Nombre, email, teléfono (opcional), actividad de tickets, mensajes, sede de cada canje. Sin categorías especiales ni geolocalización. Empleados y `org_admin` ven nombre, email y teléfono de los clientes de su organización |
| Menores | Los términos exigen tener al menos 14 años (edad del consentimiento propio en España); no se contemplan menores de esa edad y no se recoge fecha de nacimiento |
| Derechos | Acceso/portabilidad (RF-PRF-03), rectificación (perfil), supresión (anonimización inmediata con `DELETE /v1/me`, RF-AUTH-09, T83: contraseña y MFA; conserva el libro y la auditoría sin datos personales; ver [modelo](05-modelo-de-dominio.md#borrado-y-retención-rgpd)), limitación (bloqueo). Proceso documentado de atención en 1 mes |
| Registro de actividades | Se mantiene un RAT con la plantilla en el repo de documentación operativa |
| Subencargados | Hosting VPS (UE), proveedor de email, servicios push de los navegadores (Web Push: Google, Mozilla, Apple u otro según el navegador del usuario; solo reciben la carga cifrada de extremo a extremo con las claves de la suscripción, y pueden estar fuera del EEE). Lista pública y actualizada. El push (T79, T123) solo lleva el título y cuerpo de la notificación in-app (organización y tipo de ticket, sin texto libre ni datos de terceros) y ids/ruta en `data`; la suscripción push no se devuelve por la API ni se registra en logs |
| Brechas | Procedimiento de notificación a la AEPD en 72 h y a organizaciones sin demora |
| Retención | Ver [modelo](05-modelo-de-dominio.md#borrado-y-retención-rgpd). Purga diaria en el worker de sesiones, claves de idempotencia, tokens e invitaciones vencidos (T112); `audit_log` sin purgar hasta fijar su plazo (D102); organizaciones cerradas: exportación por la plataforma y purga a los 5 años (T113, D119) |
| Cookies | Solo cookies técnicas estrictamente necesarias; sin analítica de terceros ni seguimiento. Sin banner de consentimiento necesario; sí aviso informativo |
| Documentos legales | Términos, privacidad y aviso legal/cookies en [legal/](../legal/) definitivos desde D133, sin revisión de asesor; contrato de encargo listo para firmar (D134); RAT en borrador. Aceptación versionada en el primer acceso (RF-AUTH-10). La app los publica sin sesión en `/legal/*` y la web en sus rutas |

## 5. Respuesta a incidentes (resumen)

1. Detectar (alertas/logs) → 2. Contener (revocar sesiones/claves, suspender organización) → 3. Erradicar → 4. Recuperar (backups) → 5. Notificar (AEPD/organizaciones) → 6. Post-mortem y actualización de documentación.

## 6. Checklist de seguridad por release

- [ ] Tests de aislamiento entre organizaciones en verde.
- [ ] Tests de autorización rol × endpoint en verde.
- [ ] `pnpm audit`/Trivy sin vulnerabilidades altas/críticas abiertas.
- [ ] `gitleaks` limpio.
- [ ] Migraciones revisadas (RLS en tablas nuevas, permisos del rol de aplicación).
- [ ] Revisión del agente de seguridad (ver [desarrollo agéntico](13-desarrollo-agentico.md)).

## 7. Revisión de seguridad de la fase 2 (2026-12-14)

Alcance: cambios de `valeQR-api` entre `24e82e6` y `v0.1.0/release` (`0b51f35`, tareas T25–T70), según la plantilla del [agente de seguridad](../templates/agents/security-reviewer.agent.md). **Veredicto: aprobado con cambios menores.** Sin hallazgos críticos ni altos; no se ha cambiado código.

| Gravedad | Hallazgo | Ubicación (`api/src/`) | Recomendación | Seguimiento |
|---|---|---|---|---|
| Media (**resuelto con D115, T103**: sin datos de la cuenta en la respuesta y aviso a la persona; sin consentimiento previo, por decisión del usuario) | El alta manual de un email con cuenta la añade sin consentimiento y devuelve al `org_admin` su nombre y teléfono reales (también confirma que la cuenta existe). Comprobado | `modules/members/service.ts:111-160` | Antes de una segunda organización: añadir cuentas existentes solo por invitación, o no devolver sus datos hasta que acepten | D23 |
| Media | Quien tiene una invitación pendiente y además se da de alta a mano conserva el enlace: tras darle de baja, lo acepta y vuelve con el rol invitado (también `org_admin`). Comprobado | `modules/members/service.ts:111` y `:235`; `modules/invitations/service.ts:249` | Revocar las invitaciones pendientes del email al dar de alta y al dar de baja | D97: corregido (2026-12-14) |
| Media | `POST /v1/orgs/{orgId}/members` solo tiene el límite global: alta y baja en bucle reenvían el correo `passwordSet` a cualquier dirección, con nombre y organización elegidos por el atacante. Comprobado | `modules/members/routes.ts:26` | El límite estricto de las rutas que envían correo y un tope de reenvíos por destinatario | D98: corregido (2026-12-14) |
| Media (anterior a la fase 2) | Con la contraseña correcta, los códigos TOTP fallidos no cuentan para el bloqueo por cuenta y cada login da un `mfa_token` nuevo: la fuerza bruta solo la frena el límite por IP. Por lectura del código | `modules/auth/service.ts:127` y `:190` | Contar los fallos de TOTP por cuenta y bloquear | D99: corregido (2026-12-14) |
| Baja | Un `org_admin` degradado mientras su alta está en curso puede terminarla, incluso creando otro `org_admin` (el rol no se revisa tras el bloqueo). Comprobado | `modules/members/service.ts:113` | Revisar el rol del actor tras `lockPlan`, como `lockMember` | D100: corregido (2026-12-14) |
| Baja | Un cliente puede filtrar `GET …/redemptions` por `employee_id` y deducir quién canjeó sus tickets, aunque la respuesta lo oculta (D58). Necesita conocer el id del empleado. Comprobado | `modules/redemptions/queries.ts:76` | Rechazar `employee_id` para `client`, como en `/stats/me` | D101: corregido (2026-12-14) |

Correcciones (2026-12-14, `api`, rama `v0.1.0/fix/revision-seguridad-fase-2`), cada una con un test que falla sin el arreglo: D97, el alta manual y la baja revocan las invitaciones sin usar del email en la organización; D98, `POST …/members` con el límite de las rutas que envían correo y como mucho 3 `passwordSet` por cuenta cada 24 h; D99, los códigos erróneos de `mfa/verify` cuentan para el bloqueo por cuenta (`mfa/reverify` y `mfa/confirm`, que exigen sesión, siguen solo con el límite por IP); D100, el rol se revisa tras el bloqueo; D101, `employee_id` se rechaza para `client`. D23 se resolvió el 2026-12-18 con D115 (T103): membership directa con aviso por notificación y email y sin datos de la cuenta en la respuesta.

Informativas:

- Invitar (`POST …/invitations`) y reenviar tampoco revisaban el rol del actor tras bloquear la organización, como ocurría en el alta manual (D100). **Corregido** (2026-12-14), con tests que fallan sin el arreglo.

- `asPlatform` (`db/tenant.ts:48`) no restaura el contexto si su función lanza. Hoy ningún llamador captura el error dentro de la transacción, así que todo termina en `ROLLBACK`; usar `try/finally` evitaría un fallo futuro.
- Las políticas de `0009` dejan leer las sedes propias de otras organizaciones a una consulta sin filtro de organización; hoy todas filtran.
- El PDF del ticket usa CPU y solo tiene el límite global.
- Repetir un canje ya revertido con la misma `Idempotency-Key` devuelve el canje original como correcto (`replayed: true`).
- Un login en vuelo en el instante de forzar el cambio de contraseña podría dejar una sesión viva (no reproducido).

Comprobado sin hallazgos: los cuatro usos de `asPlatform` filtran por organización y toman los ids de filas propias; el enlace `password_set` solo viaja por correo; sesiones filtradas por usuario y reset de MFA solo para `platform_admin` con MFA reciente, cerrando sesiones; las invitaciones de organización no devuelven el token; el canje comprueba estado, caducidad, versión del QR, ajuste de QR impreso, auto-canje y cliente activo en el mismo `UPDATE`; la reversión no revive versiones regeneradas (que vuelva a valer el impreso vigente es D61); firma de QR comparada en tiempo constante; lista blanca de auditoría sin email ni tokens; el historial de eventos no expone `data`; las estadísticas respetan el rol.

Verificado con: 687 tests en verde y `pnpm audit --prod` sin vulnerabilidades (pruebas temporales aparte para los hallazgos, no incluidas). No ejecutados: `gitleaks` ni Trivy.
