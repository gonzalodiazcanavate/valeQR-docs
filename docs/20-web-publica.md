# 20 — Web pública (`valeqr.es`): estrategia de contenido, SEO e implementación

- **Repo**: `valeQR-public` (nuevo; ver [10](10-repositorios.md) y [ADR-019](16-decisiones-adr.md))
- **Requisitos**: ninguno funcional del producto; apoya RF-PLAT-11 (planes) y RF-PLT-01 (web instalable)
- **Roles implicados**: visitante anónimo (potencial cliente: negocio con vales/bonos)
- **Estado**: construida y verificada (T129–T136 hechas el 2026-12-21); falta T137 (lanzamiento manual del responsable, [fase-web-publica](../implementacion/fase-web-publica.md))

## Propósito

Sitio **estático** que informa a negocios de lo que ofrece valeQR y los posiciona en buscadores. Es el punto de entrada de `valeqr.es`; la aplicación sigue en `app.valeqr.es`. No tiene registro público ([ADR-013](16-decisiones-adr.md)): **la única conversión es el contacto** (alta de organización la hace el responsable) y, para quien ya es usuario, «Entrar».

Público objetivo, por orden: (1) **autoescuelas** (vertical inicial, el producto nació de ahí); (2) pequeños negocios con bonos o sesiones prepago (gimnasios, peluquerías, academias, centros de estética, lavaderos, fisioterapia); (3) usuarios actuales que buscan «entrar».

## Principios

| Principio | Consecuencia |
|---|---|
| Solo lo que existe | Contenido derivado de [00](00-vision-y-alcance.md) y [03](03-requisitos-funcionales.md); nada de funciones futuras, testimonios, cifras de clientes ni logos de terceros inventados |
| Coherente con las promesas legales | [legal/05](../legal/05-aviso-legal-y-cookies.md): solo cookies técnicas, sin analítica ni recursos de terceros → **sin Google Analytics, sin CDN de fuentes, sin iframes de terceros** |
| Cero JavaScript por defecto | Astro genera HTML; sin hidratación salvo necesidad demostrada (hoy ninguna: el menú móvil usa `<details>`/CSS) |
| Marca única | Mismos tokens, logo e Inter autoalojada que la app ([12](12-diseno-y-marca.md)) |
| Se puede construir sin bloquear | Lo que depende de decisiones del responsable (titular legal, buzón, precios) va en constantes de configuración y se registra en [17](17-riesgos-y-preguntas-abiertas.md) |

## Palabras clave

> **Hipótesis a validar** con Search Console (consultas reales) y Planificador de palabras clave de Google tras publicar. No hay volúmenes medidos; no se inventan. Idioma `es-ES`. Intención: casi toda es **comercial/informativa de negocio a negocio**, de baja competencia y cola larga.

| Grupo | Ejemplos | Página que la trabaja |
|---|---|---|
| Marca | `valeQR`, `valeqr.es`, `vale qr` | Inicio |
| Núcleo (genérico) | `software de bonos con QR`, `gestión de vales con QR`, `programa para gestionar bonos de clientes`, `control de tickets canjeables`, `vales digitales para negocios` | Inicio, Funcionalidades |
| Vertical autoescuela | `software autoescuela bonos de prácticas`, `gestión de bonos de clases prácticas`, `control de clases prácticas autoescuela`, `tickets de prácticas autoescuela`, `app para autoescuelas` | `/autoescuelas/` |
| Problema | `cómo controlar bonos de clientes`, `evitar fraude en vales`, `bonos en papel vs digitales`, `vales QR imprimibles` | Cómo funciona, FAQ, blog futuro |
| Funcionalidad | `escanear QR para canjear`, `canje de vales con móvil`, `estadísticas de bonos por empleado` | Funcionalidades |
| Confianza | `software RGPD servidores UE bonos` | Seguridad y privacidad |
| Transaccional | `precio software bonos`, `planes valeQR` | Planes |

Reglas de uso: una **consulta principal por página** (en `<title>`, `<h1>`, URL y primer párrafo), secundarias en `<h2>` y texto natural; sin repetir palabras clave de forma forzada; sin páginas satélite duplicadas por ciudad hasta tener contenido propio de cada una.

## Mapa del sitio y URLs

URLs en español, minúsculas, sin extensión, **con barra final** (`trailingSlash: 'always'`, `build.format: 'directory'`) y una sola versión canónica.

| URL | Objetivo | Consulta principal | Indexar |
|---|---|---|---|
| `/` | Qué es, para quién, cómo funciona en 4 pasos, CTA contacto | `software de bonos con QR para negocios` | Sí |
| `/casos-de-uso/` | Índice de casos de uso por sector (ejemplos, no clientes) | `casos de uso de vales con QR` | Sí |
| `/autoescuelas/` | Landing de la vertical inicial | `software autoescuela bonos de prácticas` | Sí |
| `/funcionalidades/` | Lista completa por rol (negocio, empleado, cliente) con capturas | `gestión de vales con QR funcionalidades` | Sí |
| `/como-funciona/` | Flujo: emitir → mostrar QR → escanear y canjear → estadísticas; QR de pantalla vs impreso | `cómo funcionan los bonos con QR` | Sí |
| `/seguridad/` | Seguridad y privacidad (RGPD, UE, QR de un solo uso, libro inmutable, MFA) | `software de bonos seguro RGPD` | Sí |
| `/planes/` | Tres planes con límites (RF-PLAT-11), ver [pregunta N10](17-riesgos-y-preguntas-abiertas.md) | `precio software bonos clientes` | Sí |
| `/preguntas-frecuentes/` | FAQ (≥ 10 preguntas reales) | cola larga | Sí |
| `/contacto/` | Canal de contacto (único CTA de conversión) | — | Sí |
| `/aviso-legal/`, `/privacidad/`, `/cookies/`, `/terminos/` | Textos de [legal/](../legal/) | — | Sí (definitivos desde 2026-12-23, D133) |
| `/404.html` | Error con enlaces útiles | — | No (`404`) |
| `/sitemap-index.xml`, `/robots.txt`, `/favicon.svg`, `/og/*.png` | Técnicos | — | — |

Fases: **v0.1.0** = todo lo anterior. **Posteriores** (no ahora): verticales extra (`/gimnasios/`, `/peluquerias/`…, solo con contenido propio), blog/guías (`/guias/…`) enlazando las guías PDF públicas si se deciden publicar, página de estado (`status.valeqr.es`, aparte).

## Contenido por página (resumen)

Todo en español, tono directo, B2B. Cada página: un `<h1>`, ≥ 300 palabras útiles (salvo contacto/legales), un CTA y enlaces internos a 2–3 páginas hermanas.

| Página | Bloques |
|---|---|
| Inicio | Hero (qué es + CTA «Hablemos» y «Entrar»); problema (vales en papel: se pierden, se falsifican, no se pueden contar — [00](00-vision-y-alcance.md)); 4 pasos; funcionalidades clave (3 roles); seguridad en una línea; vertical autoescuelas; planes resumidos; FAQ corta; CTA final |
| Autoescuelas | Caso de uso (alumno recibe bonos de clases prácticas, profesor escanea al impartir); sedes; estadísticas por profesor y por alumno; tickets impresos; mensajería de reclamaciones; sin mencionar a ninguna autoescuela concreta |
| Funcionalidades | Por rol: **negocio** (emitir individual y en lote, tipos y metadatos, caducidad opcional, sedes, miembros e invitaciones, estadísticas y exportación, mensajería, ajustes, MFA); **empleado** (escáner con la cámara, previsualización, canje manual por código, historial, actividad); **cliente** (saldo, QR dinámico, PDF imprimible, historial, mensajes, notificaciones push); **plataforma** (instalable como app, sin tiendas) |
| Cómo funciona | Diagrama simple (SVG propio), QR dinámico 90 s vs estático imprimible, canje atómico de un solo uso, qué pasa si el cliente pierde el papel (regenerar) |
| Seguridad | Datos en la UE, cifrado en tránsito, QR firmado y de un solo uso, libro de canjes inmutable con reversión auditada, aislamiento entre organizaciones, MFA, copias de seguridad, sin cookies de seguimiento; enlaza a privacidad. **Sin certificaciones que no existan** (no decir «ISO 27001», «certificado»…) |
| Planes | Tabla `basic/advanced/professional` leída de una constante (`src/data/plans.ts`) copiada de `src/contract/plans.ts` de la API; texto «cobro fuera de la aplicación» |
| FAQ | ¿Necesito instalar algo? (PWA, no hay tienda) · ¿Funciona sin internet? (no, [ADR-014](16-decisiones-adr.md)) · ¿Se pueden imprimir? · ¿Quién ve mis datos? · ¿Puedo tener varias sedes? · ¿Caducan? · ¿Cómo doy de alta a mis clientes? · ¿Qué pasa si se pierde un ticket impreso? · ¿Hay app para iPhone/Android? · ¿Cuánto cuesta? |
| Contacto | Formulario propio contra `POST /v1/contact` en el mismo origen (D132), qué información mandar para el alta, sin plazo de respuesta concreto («te responderemos lo antes posible») |

### Imágenes y vídeo

- Capturas reales de [guias/capturas](../guias/capturas) (datos de demostración; **revisar una a una que no contienen datos reales** antes de publicarlas), recortadas, en AVIF/WebP vía `astro:assets`, con `alt` descriptivo y dimensiones explícitas (sin CLS).
- Diagramas en SVG propio. Sin vídeo en v0.1.0.
- Imagen social 1200×630 (`/og/default.png` + una por landing) generada **en build** a partir del logo y la paleta; cierra el «Pendiente de producción: imagen social» de [12](12-diseno-y-marca.md).

## SEO técnico

| Área | Decisión |
|---|---|
| Base | `site: 'https://valeqr.es'`; `<html lang="es">`; una URL canónica por página (`<link rel="canonical">` absoluto con barra final); `www.valeqr.es` → 301 al apex |
| Metadatos | `<title>` ≤ 60 car. (`Consulta principal — valeQR`), `description` 120–155 car. única por página; Open Graph + Twitter Card; `og:locale=es_ES`; `theme-color` de marca |
| Datos estructurados (JSON-LD) | `Organization` + `WebSite` (todas, vía el layout); `SoftwareApplication` (Inicio y Funcionalidades; `applicationCategory: BusinessApplication`, `operatingSystem: Web`; **sin** `aggregateRating`/`review` inventados); `FAQPage` en FAQ (sin prometer rich results: Google los restringe); `BreadcrumbList` en páginas interiores. Validar con la herramienta de resultados enriquecidos |
| Rastreo | `robots.txt` permite todo, con `Sitemap:`; `@astrojs/sitemap` (excluye 404 y, mientras sean borrador, las legales); `app.valeqr.es` y `staging.*` **no** se indexan (`X-Robots-Tag: noindex` ya en staging; añadir `noindex` a la SPA si se quiere evitar que compita con la marca: decisión menor en T135) |
| Enlazado | Menú: Funcionalidades · Cómo funciona · Casos de uso (submenú: Autoescuelas) · Seguridad · Planes · FAQ · Contacto · **Entrar** (`https://app.valeqr.es/`, `rel="noopener"`); pie con legales; enlaces internos contextuales en cada página; miga de pan |
| Accesibilidad (también SEO) | WCAG 2.2 AA: un `<h1>`, jerarquía de títulos, enlace «saltar al contenido», contraste ≥ 4.5:1 (en especial `accent-500` sobre blanco **no** vale para texto), foco visible, objetivos táctiles ≥ 44 px, `prefers-reduced-motion`, `alt` en imágenes |
| Rendimiento (Core Web Vitals) | HTML estático + CSS único; Inter **variable autoalojada** (subconjunto latin, `woff2`, `preload`, `font-display: swap`); imágenes dimensionadas y `loading="lazy"` salvo la del hero; sin JS de terceros. **Meta: Lighthouse ≥ 95** en las cuatro categorías en móvil; LCP < 2,0 s, CLS < 0,05, INP irrelevante (sin JS) |
| Internacionalización | Solo `es-ES`. Si hubiera más idiomas, `hreflang` y rutas `/en/`; estructura lista pero sin crear nada ahora ([RF-PLT-05](03-requisitos-funcionales.md)) |
| Medición | **Google Search Console** verificado por **registro TXT en Cloudflare** (no por etiqueta ni fichero de terceros) y Bing Webmaster Tools importando de GSC. **Sin analítica** en el cliente. Opcional más adelante: análisis de los logs de Caddy o analítica sin cookies autoalojada (decisión aparte, N11) |
| Entidad local (opcional) | Si el titular tiene sede física: ficha de Google Business Profile coherente con el aviso legal (N1) |

### Qué NO se hace (para no contradecir otras decisiones)

- Sin banner de cookies (no hay cookies); si en el futuro entra alguna, se pide consentimiento y se actualiza [legal/05](../legal/05-aviso-legal-y-cookies.md).
- Sin formularios que envíen datos a terceros (Formspree, Google Forms…), sin reCAPTCHA, sin mapas incrustados, sin Google Fonts.
- Sin precios, testimonios, métricas ni «clientes que confían en nosotros» que no estén respaldados.
- Sin enlaces comprados ni directorios de baja calidad; el link building es orgánico (directorios sectoriales legítimos de autoescuelas, cuando exista el caso real).

## Arquitectura técnica

| Aspecto | Decisión |
|---|---|
| Stack | **Astro 7** (`output: 'static'`) + **Tailwind CSS 4** (`@tailwindcss/vite`, como la app) + TypeScript estricto; `@astrojs/sitemap`; sin frameworks de UI ni islas |
| Gestor de paquetes | **npm** (el repo se creó así; `engines.node >=22.23.4`). Los scripts de infra usan `npm ci` para este repo |
| Estructura | `src/layouts/Base.astro` · `src/components/` (`Seo`, `Header`, `Footer`, `Cta`, `JsonLd`, `Faq`, `PlanTable`, `Shot`) · `src/pages/` (una por URL) · `src/content/` (textos largos y legales en Markdown, *content collections*) · `src/data/` (`site.ts` con `SITE`, `CONTACT_EMAIL`, `APP_URL`, navegación; `plans.ts`; `faq.ts`) · `src/styles/global.css` (tokens `@theme` copiados de la app) · `public/` (favicon, `robots.txt`, fuentes) · `docs/` (índice y contexto, plantilla estándar) |
| Tokens y marca | `@theme` idéntico al de `valeQR-app/src/index.css`; logo de `valeQR-docs/assets/`; iconos Lucide **como SVG en línea** (sin librería JS) |
| CSP compatible | Caddy aplica `default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; font-src 'self'; frame-ancestors 'none'`. Astro puede *inlinear* CSS pequeño: `build.inlineStylesheets: 'never'`, sin `<script>` en línea, sin `style=""`. El JSON-LD (`<script type="application/ld+json">`) **no se ejecuta** y no lo restringe `script-src`. Se comprueba en T136 buscando en `dist/` |
| Hosting | Caddy del VPS existente, sitio `valeqr.es` (+ `www` → apex) desde un volumen (`/srv/site/current`, symlink atómico como la web), **sin** `try_files … /index.html` (hay 404 real), `Cache-Control: immutable` para `/_astro/*` y fuentes y `no-cache` para HTML. Cabeceras de seguridad propias (sin `connect-src` salvo `'self'`). Script de despliegue análogo a `web-release.sh` (T135) |
| Versionado | Ramas `v0.1.0/release` y `v0.1.0/snapshot` creadas desde `main`; tareas en `v0.1.0/{feat\|fix\|refactor}/…`; tag `v0.1.0` al lanzar. Despliegue a producción solo desde tag; staging (`staging.valeqr.es`… ya ocupado por la app) **no** se duplica: la vista previa del sitio se hace con `npm run preview` y, si hace falta, un host `preview.valeqr.es` con `noindex` (decidido en T135: no se hace; solo `npm run preview`) |
| Comprobaciones («definición de hecho») | `npm run build` y `npx astro check` en verde; script `scripts/check-dist.mjs` (títulos únicos, un `<h1>`, canónica, `description`, `alt`, sin recursos externos ni CSS/JS en línea, enlaces internos válidos); Lighthouse CI local en móvil; `docs-check` análogo al de infra (el repo lleva su `AGENTS.md`, `docs/index.md` y `CHANGELOG.md` desde T129) |

## Puesta en producción (lo que hace el responsable)

1. Decidir N10 (precios) de [17](17-riesgos-y-preguntas-abiertas.md) y tener en producción la API con `/v1/contact` y `CONTACT_EMAIL_TO` (las legales citan el formulario como vía escrita). N1 y N8 están resueltas para la web (D132, D133).
2. Tag `v0.1.0` en `valeQR-public` y despliegue con el script de T135.
3. DNS en Cloudflare (DNS only, como el resto): `A`/`AAAA` de `valeqr.es` y `www` al VPS (hoy sin sitio en el apex); recargar Caddy; certificados automáticos. **No se tocan hasta que lo pidas.**
4. Alta en Search Console (TXT DNS), enviar `sitemap-index.xml`, comprobar cobertura a los 7 días; alta en Bing.
5. Revisar consultas reales a las 4–8 semanas y ajustar títulos y contenidos; ampliar con verticales solo con evidencia.

## Riesgos específicos

| Riesgo | Mitigación |
|---|---|
| Textos legales publicados sin NIF, domicilio, email ni revisión de asesor (D133) | Riesgo asumido por el responsable; revisarlos con un asesor y, si aporta los datos, añadirlos. `check-dist.mjs` sigue fallando si queda algún marcador |
| Prometer precios o funciones que cambian | Datos en `src/data/plans.ts` replicados de la API; la sección se revisa en cada versión de producto (parte de «docs siempre al día») |
| Contenido delgado o duplicado entre landings | Mínimo de contenido propio por página y sin páginas de ciudad hasta tener contenido real |
| Capturas con datos personales | Revisión manual por captura (T132); usar solo datos de demostración |
| Fuga de la marca antigua («AutoQR») | `check-dist.mjs` falla si aparece `AutoQR` o `autoqr.com` |
| Competir con `app.valeqr.es` por la marca | La SPA no tiene contenido indexable; `noindex` recomendado |

## Historial de cambios

| Fecha | Cambio | PR |
|---|---|---|
| 2026-12-21 | Estrategia inicial (T129–T137) | `v1.1.1/docs/web-publica` |
| 2026-12-21 | T129 hecha: base del sitio en `valeQR-public` (`v0.1.0/feat/base-sitio`). Matices: etiqueta «FAQ» en el menú; navegación en línea desde 1280 px y menú `<details>` por debajo; `check-dist.mjs` también exige `<title>` ≤ 60 y `description` de 120–155, `og:title`, canónica correcta y 404 `noindex`, y tolera con aviso los enlaces a páginas aún no creadas (lista `PENDING`, que se vacía al cerrar T133); el modo borrador se lee de `LEGAL_DRAFT` en `src/data/site.ts`; `@font-face` propio solo con el subconjunto latin; `npm run verify` encadena las comprobaciones | `v0.1.0/feat/base-sitio` |
| 2026-12-21 | T130 hecha: Inicio (`v0.1.0/feat/inicio`). Matices: `src/data/plans.ts` es copia de `plans.ts` de la API **sin zod** (más etiquetas y `formatPrice`); `SHOW_PRICES = true` en `site.ts` (con `false` se oculta el precio y el JSON-LD pierde `offers`); h1 «Software de bonos con QR para tu negocio» y `<title>` «Software de bonos con QR para negocios»; JSON-LD `SoftwareApplication` con `offers` por plan solo si `SHOW_PRICES`; FAQ de inicio en `src/data/faq.ts`; Lighthouse móvil 100/100/100/100 | `v0.1.0/feat/inicio` |
| 2026-12-21 | T131 hecha: siete páginas de contenido (`v0.1.0/feat/paginas-contenido`). Matices: títulos finales «Software de autoescuela para bonos de prácticas», «Gestión de vales con QR: funcionalidades», «Cómo funcionan los bonos con QR», «Software de bonos seguro: datos y RGPD» (sin afirmar conformidad), «Precio del software de bonos para clientes», «Preguntas frecuentes sobre bonos con QR» y «Contacto y alta de tu negocio»; FAQ de 17 preguntas en `faq.ts`; diagrama SVG con dos composiciones (móvil y escritorio); `/seguridad/` cita copia cifrada diaria de 30 días y avisa de los límites (QR impreso copiable, sin offline, MFA no obligatoria); `/contacto/` indica un plazo de respuesta orientativo («uno o dos días laborables», a confirmar por el responsable); se retiró de la home el «canje manual por código» (RF-RDM-07, prioridad S, sin UI en la app); Lighthouse móvil 100/100/100/100 | `v0.1.0/feat/paginas-contenido` |
| 2026-12-21 | T132 hecha: capturas e imagen social (`v0.1.0/feat/imagenes`). Matices: siete capturas (admin a02/a09/a16, cliente c02/c05, empleado e02/e03) revisadas una a una —solo datos de demostración— y recortadas por `scripts/prepare-shots.mjs` a `src/assets/shots/`; `Shot` usa `<Picture>` (AVIF/WebP, respaldo WebP); imagen social con `satori` + `sharp` y Inter de `@fontsource/inter` (devDependencies); `Seo` emite siempre `og:image` (por defecto `/og/default.png`) y `twitter:card=summary_large_image`; `check-dist` exige la imagen social y `alt`/`width`/`height`; Lighthouse móvil 100/100/100/100, LCP 0,8 s, CLS 0 | `v0.1.0/feat/imagenes` |
| 2026-12-21 | T133 hecha: páginas legales en borrador (`v0.1.0/feat/legales`). Matices: content collection `legal` en `src/content/legal/` y ruta única `[legal].astro`; texto de `legal/` 01, 02 y 05 (idénticas a las copias de la app, ambas aún con «AutoQR») con solo la marca cambiada (`[EMAIL_PRIVACIDAD]` → `CONTACT_EMAIL`) y marcadores intactos; `/cookies/` añade que la web no usa cookies; `LEGAL_DRAFT=true` → `noindex`, fuera del sitemap y banner; `check-dist` falla con marcadores y `LEGAL_DRAFT=false` (`npm run verify:prod` = `PRODUCTION=1`), y `PENDING` queda vacío; `autoqr_session`/`autoqr_csrf` se admiten en `/cookies/` | `v0.1.0/feat/legales` |
| 2026-12-21 | T134 hecha: auditoría SEO (`v0.1.0/feat/seo-tecnico`). Matices: `check-dist` valida descripciones únicas, jerarquía de títulos, JSON-LD (parseable, `@context`/`@type`, propiedades requeridas, sin `aggregateRating`/`review`/`Offer` sin precio) y coherencia canónica ↔ sitemap ↔ `dist`; la validación es propia, no el validador oficial de Google (la prueba de resultados enriquecidos sigue siendo manual); sitemap sin `lastmod` (no hay fecha real por página); `/contacto/` sin plazo de respuesta concreto («lo antes posible») y `/seguridad/` solo con la copia cifrada diaria de 30 días de D124, sin ubicación; Lighthouse móvil 100/100/100/100 en las ocho páginas indexables | `v0.1.0/feat/seo-tecnico` |
| 2026-12-21 | T135 hecha: Caddy y scripts en `valeQR-infra` (`v1.1.0/feat/web-publica`). Matices: `SITE_DOMAIN` inactivo por defecto (`http://site.disabled.invalid`) y `SITE_WWW_DOMAIN` derivado por Compose; `www` → 301 al apex; las rutas sin barra final se redirigen con **308** (lo hace `file_server`); `handle_errors` sirve `/404.html` solo para 404 y `/404.html` también responde 200 directamente (lleva `noindex`); HSTS con `includeSubDomains` (como la SPA); CSP añade `connect-src 'self'`, `base-uri` y `form-action`; la caché inmutable aplica a `/_astro/*` y `/fonts/*` (hoy las fuentes viven en `/_astro/`); sin vista previa (`preview.valeqr.es`) ni staging del sitio: solo producción desde tag; `site-release.sh` ejecuta `check-dist.mjs` sin `PRODUCTION=1` (un borrador legal se despliega con `noindex`); N9: `X-Robots-Tag: noindex, nofollow` en la SPA (no en `/v1/*`) | `v1.1.0/feat/web-publica` (infra) |
| 2026-12-21 | T136 hecha: verificación de calidad (`v0.1.0/refactor/verificacion`). Matices: servido por el Caddy real (bloques `(site)` y `(site_headers)` de infra, `caddy:2` local) sin cambiar la CSP: 0 violaciones; Lighthouse móvil 100/100/100/100 en las ocho indexables (las legales y la 404, con `noindex`, 66 en SEO solo por `is-crawlable`); correcciones: contorno de foco blanco sobre bandas oscuras, `scroll-padding-top` por la cabecera fija, objetivos táctiles ≥ 44 px, sin contorno en `main`; no se probó en Firefox/Safari ni con lector de pantalla; resultados en `valeQR-public/docs/calidad.md` | `v0.1.0/refactor/verificacion` |
| 2026-12-23 | D133: menú «Casos de uso» con `/casos-de-uso/`, teléfono 640 510 290 y botón de WhatsApp, legales definitivas | `v0.1.0/feat/casos-de-uso-legales-whatsapp` |
