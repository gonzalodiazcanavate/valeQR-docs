# Borradores legales — AutoQR

> **BORRADOR sin validez legal hasta su revisión por un asesor.** Redactados por el agente a partir de la documentación técnica ([09](../docs/09-seguridad-y-privacidad.md)). Los marcadores `[...]` deben completarse (ver pregunta N1 en [17](../docs/17-riesgos-y-preguntas-abiertas.md)).

| Documento | Para quién | Archivo |
|---|---|---|
| Términos y condiciones de uso | Usuarios finales y organizaciones (aceptación en el primer acceso, RF-AUTH-10) | [01-terminos-y-condiciones.md](01-terminos-y-condiciones.md) |
| Política de privacidad | Usuarios finales | [02-politica-de-privacidad.md](02-politica-de-privacidad.md) |
| Contrato de encargo del tratamiento (art. 28 RGPD) | Organizaciones (autoescuelas) | [03-contrato-encargo-tratamiento.md](03-contrato-encargo-tratamiento.md) |
| Registro de actividades de tratamiento (RAT) | Interno | [04-registro-actividades-tratamiento.md](04-registro-actividades-tratamiento.md) |
| Aviso legal y política de cookies | Sitio web | [05-aviso-legal-y-cookies.md](05-aviso-legal-y-cookies.md) |

Marcadores comunes: `[TITULAR]` nombre o razón social, `[NIF]`, `[DOMICILIO]`, `[EMAIL_PRIVACIDAD]` (por defecto `soporte@autoqr.com`), `[FECHA]`, `[VERSION]`.

Al publicar una versión nueva de términos o privacidad, incrementar `[VERSION]` y desplegar el cambio para que el sistema vuelva a pedir la aceptación.

**Publicación en la web**: `valeQR-app` incluye copias de los documentos 01, 02 y 05 (`src/features/legal/content/`) y las sirve en `/legal/terms`, `/legal/privacy` y `/legal/notice` con un banner de borrador. Tras editar estos ficheros: `pnpm legal:sync` en `valeQR-app`, commit y despliegue (ver `valeQR-app/docs/legal.md`); retirar el banner solo cuando los revise un asesor.
