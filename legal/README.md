# Textos legales — valeQR

> **01, 02 y 05 son los textos publicados** (web y app) desde 2026-12-23 (D133): titular valeQR S.L. y teléfono, sin NIF, domicilio ni email; **no los ha revisado un asesor**. **03 es la plantilla de contrato lista para rellenar y firmar** con cada organización (sus datos y las firmas van en blanco); no se publica. **04 sigue en borrador** con marcadores `[...]`.

| Documento | Para quién | Archivo |
|---|---|---|
| Términos y condiciones de uso | Usuarios finales y organizaciones (aceptación en el primer acceso, RF-AUTH-10) | [01-terminos-y-condiciones.md](01-terminos-y-condiciones.md) |
| Política de privacidad | Usuarios finales | [02-politica-de-privacidad.md](02-politica-de-privacidad.md) |
| Contrato de encargo del tratamiento (art. 28 RGPD) | Organizaciones (autoescuelas) | [03-contrato-encargo-tratamiento.md](03-contrato-encargo-tratamiento.md) |
| Registro de actividades de tratamiento (RAT) | Interno | [04-registro-actividades-tratamiento.md](04-registro-actividades-tratamiento.md) |
| Aviso legal y política de cookies | Sitio web | [05-aviso-legal-y-cookies.md](05-aviso-legal-y-cookies.md) |

Marcadores de 04: `[TITULAR]`, `[NIF]`, `[DOMICILIO]`, `[EMAIL_PRIVACIDAD]`, `[FECHA]`, `[VERSION]`…

**Publicación**: web y app se cambian juntas. Editar aquí; en `valeQR-app`, `pnpm legal:sync` (`/legal/terms`, `/legal/privacy`, `/legal/notice`); en `valeQR-public`, llevar el mismo texto a `src/content/legal/`. Si cambian términos o privacidad, subir `TERMS_VERSION`/`PRIVACY_VERSION` al desplegar para que se vuelva a pedir la aceptación.
