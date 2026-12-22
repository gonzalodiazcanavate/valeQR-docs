# Web pública — `valeQR-public` (T129–T137)

Objetivo: sitio estático de `valeqr.es` (Astro 7 + Tailwind CSS 4) que informa y posiciona el producto. Estrategia, palabras clave, URLs y SEO: [docs/20-web-publica.md](../docs/20-web-publica.md) ([ADR-019](../docs/16-decisiones-adr.md)). **Léelo entero antes de cualquier tarea de esta fase.**

Reglas comunes:

- Repo `valeQR-public`: `‹ver›` = `0.1.0`. Las ramas `v0.1.0/release` y `v0.1.0/snapshot` se crean desde `main` (T129 las crea si no existen). Gestor: **npm** (`npm ci`).
- Orden: T129 → T130 → (T131, T132, T133 en serie) → T134 → T135 (infra) → T136 → T137 (manual del responsable).
- Contenido solo con lo que existe (docs 00 y 03); sin precios inventados, testimonios ni cifras. Marca vigente: **valeQR** (nunca «AutoQR» ni `autoqr.com`).
- Sin analítica, sin recursos de terceros, sin JS salvo necesidad demostrada. CSP del sitio: `default-src 'self'` (ver §Arquitectura de la estrategia).
- Verificar visualmente en Chrome a 425 px y en escritorio antes de dar nada por bueno.
- Comprobaciones: `npm run build`, `npx astro check` y, desde T129, `node scripts/check-dist.mjs`.
- Cada tarea actualiza `docs/index.md` y `CHANGELOG.md` del repo y, si cambia una decisión, `valeQR-docs/docs/20-web-publica.md`.

---

### T129 — Base del sitio: Tailwind, layout, SEO base y documentación del repo

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/base-sitio`
- **Depende de**: —
- **Leer**: `valeQR-docs/docs/20-web-publica.md`, `12-diseno-y-marca.md`, `templates/repo/`, `valeQR-app/src/index.css` · docs de Astro 7 (routing, styling, sitemap)

**Alcance**
- Sí: crear `v0.1.0/release` y `snapshot` desde `main`; Tailwind 4 con `@tailwindcss/vite` (como la app) y los tokens `@theme` de la marca; `@astrojs/sitemap`; `astro.config.mjs` (`site: 'https://valeqr.es'`, `trailingSlash: 'always'`, `build.format: 'directory'`, `build.inlineStylesheets: 'never'`); Inter variable autoalojada (`@fontsource-variable/inter`, subconjunto latin, `preload`); `Base.astro` con `lang="es"`, canonical, Open Graph, Twitter, `theme-color`, enlace «saltar al contenido»; componentes `Header` (menú móvil sin JS con `<details>`), `Footer`, `Seo`, `JsonLd`; `src/data/site.ts` (`SITE`, `CONTACT_EMAIL`, `APP_URL`, navegación); favicon y logo desde `valeQR-docs/assets/`; `robots.txt`; página 404; `scripts/check-dist.mjs` (título único, un `<h1>`, canónica, `description`, `alt`, sin CSS/JS en línea ni recursos externos, enlaces internos válidos, sin `AutoQR`/`autoqr.com`, sin marcadores `[TITULAR]` salvo en modo borrador); `AGENTS.md`, `docs/index.md`, `CHANGELOG.md` y `README.md` propios (plantillas de `valeQR-docs/templates/repo/`, conservando el aviso de `astro dev --background`); `.gitignore`.
- No: contenido de páginas (T130+).

**Criterios de aceptación**
- [ ] `npm run build` y `astro check` en verde; `dist/` sin `<style>`, `<script>` sin `src` (salvo JSON-LD) ni `style=`.
- [ ] La plantilla de ejemplo de Astro desaparece; `/` muestra un esqueleto con cabecera, pie y estilos de marca.
- [ ] El AGENTS.md del repo sigue el protocolo de contexto (`docs/index.md`).

**Verificación manual**
1. `npm run dev` y abrir `/` en Chrome a 425 px y escritorio: menú móvil funcional, foco visible.

**Changelog**: `Añadido — Base del sitio: Tailwind, layout, SEO base, 404 y comprobaciones de dist`
**Pasos manuales después**: ninguno.

---

### T130 — Inicio

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/inicio`
- **Depende de**: T129
- **Leer**: `docs/20-web-publica.md` (§Contenido por página), `00-vision-y-alcance.md`, `03-requisitos-funcionales.md`

**Alcance**
- Sí: página `/` con hero, problema, 4 pasos, funcionalidades clave por rol, seguridad en una línea, bloque de autoescuelas, planes resumidos (desde `src/data/plans.ts`, ver N10 y `SHOW_PRICES`), FAQ corta, CTA final; `src/data/plans.ts` copiado de `valeQR-api/src/contract/plans.ts`; JSON-LD `SoftwareApplication`; título y `description` según la estrategia.
- No: resto de páginas.

**Criterios de aceptación**
- [ ] Un `<h1>` con la consulta principal; ≥ 300 palabras útiles; CTA «Hablemos» (mailto) y «Entrar» (`APP_URL`).
- [ ] Lighthouse móvil ≥ 95 en las cuatro categorías.

**Verificación manual**: Chrome a 425 px y escritorio; revisar el texto en busca de promesas que el producto no cumple.

**Changelog**: `Añadido — Página de inicio`
**Pasos manuales después**: ninguno.

---

### T131 — Páginas de contenido: autoescuelas, funcionalidades, cómo funciona, seguridad, planes, FAQ y contacto

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/paginas-contenido`
- **Depende de**: T130
- **Leer**: `docs/20-web-publica.md`, `09-seguridad-y-privacidad.md`, `02-usuarios-y-roles.md`, `guias/contenido/`

**Alcance**
- Sí: las siete páginas de la tabla de URLs con su contenido, títulos, `description`, migas de pan y enlaces internos; JSON-LD `FAQPage` y `BreadcrumbList`; diagrama SVG de «Cómo funciona» (accesible); `/contacto/` con `mailto:` desde `CONTACT_EMAIL` y qué datos enviar.
- No: capturas (T132), legales (T133).

**Criterios de aceptación**
- [ ] Cada página con una consulta principal distinta, sin canibalizarse; enlazadas desde menú y pie.
- [ ] La página de seguridad no afirma certificaciones ni controles inexistentes (comparar con doc 09).

**Verificación manual**: leer cada página como un dueño de autoescuela; Chrome a 425 px.

**Changelog**: `Añadido — Páginas de autoescuelas, funcionalidades, cómo funciona, seguridad, planes, preguntas frecuentes y contacto`
**Pasos manuales después**: ninguno.

---

### T132 — Imágenes: capturas del producto e imagen social

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/imagenes`
- **Depende de**: T131
- **Leer**: `docs/20-web-publica.md` (§Imágenes), `valeQR-docs/guias/capturas/`

**Alcance**
- Sí: **abrir cada captura candidata y confirmar que solo muestra datos de demostración** (si hay datos reales, descartarla y avisarme); recortar y optimizar con `astro:assets` (AVIF/WebP, ancho y alto explícitos, `alt` descriptivo); componente `Shot`; insertarlas en Inicio, Funcionalidades y Autoescuelas; imágenes sociales 1200×630 generadas en build (`/og/default.png` y una por landing) con el logo y la paleta; fuente `og:image` en `Seo`.
- No: vídeo.

**Criterios de aceptación**
- [ ] LCP < 2,0 s en móvil; sin CLS; ninguna imagen sin `alt`.
- [ ] `og:image` válida y accesible por URL absoluta.

**Verificación manual**: revisar las capturas una por una; vista previa social con la herramienta del navegador/OG debugger local.

**Changelog**: `Añadido — Capturas del producto e imágenes sociales`
**Pasos manuales después**: ninguno.

---

### T133 — Páginas legales (borrador) a partir de `valeQR-docs/legal/`

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/legales`
- **Depende de**: T129
- **Leer**: `valeQR-docs/legal/` (README y 01, 02, 05), N1 en `17`

**Alcance**
- Sí: `/aviso-legal/`, `/privacidad/`, `/cookies/` y `/terminos/` como *content collection* Markdown con el texto de `legal/` **actualizando solo la marca** (valeQR, `valeqr.es`); mantener los marcadores `[TITULAR]`, `[NIF]`, `[DOMICILIO]`, `[REGISTRO]`; bandera `LEGAL_DRAFT` en `site.ts` que, mientras sea `true`, pone `noindex`, excluye las páginas del sitemap y muestra el aviso «Borrador»; `check-dist.mjs` falla en build de producción si hay marcadores y `LEGAL_DRAFT` es `false`.
- **No rellenar nunca datos del titular** con información de contexto: si no están en `valeQR-docs/legal/` o en `17`, quedan como marcadores.

**Criterios de aceptación**
- [ ] Con `LEGAL_DRAFT=true`: `noindex`, fuera del sitemap, aviso visible. Con `false` y marcadores: el build de producción falla.
- [ ] Coherencia con `legal/05` (solo cookies técnicas; no hay banner).

**Verificación manual**: Chrome; enlaces del pie.

**Changelog**: `Añadido — Páginas legales (borrador) con noindex mientras falten los datos del titular`
**Pasos manuales después**: cerrar N1, rellenar los marcadores y poner `LEGAL_DRAFT=false` (T137).

---

### T134 — SEO técnico: datos estructurados, sitemap y auditoría final de metadatos

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/feat/seo-tecnico`
- **Depende de**: T131, T132, T133
- **Leer**: `docs/20-web-publica.md` (§SEO técnico)

**Alcance**
- Sí: `Organization` + `WebSite` en el layout; revisar títulos (≤ 60) y descripciones (120–155) únicos; `sitemap-index.xml` correcto (sin 404 ni legales borrador); `robots.txt` con `Sitemap:`; enlaces internos y migas; `check-dist.mjs` ampliado (longitudes, duplicados, JSON-LD parseable); validación de datos estructurados sobre el HTML construido.
- No: analítica.

**Criterios de aceptación**
- [ ] `check-dist.mjs` en verde; JSON-LD válido (sin `aggregateRating` ni `review`).
- [ ] Todas las URLs del sitemap devuelven 200 con `npm run preview`.

**Verificación manual**: pasar el HTML de `/` y `/preguntas-frecuentes/` por el validador de resultados enriquecidos.

**Changelog**: `Añadido — Datos estructurados, sitemap y auditoría de metadatos`
**Pasos manuales después**: ninguno.

---

### T135 — Infra: servir `valeqr.es` desde Caddy y script de despliegue

- **Repo**: `valeQR-infra` · **Rama**: `v1.1.0/feat/web-publica` (versión en curso de infra; crear desde `v1.1.0/release`)
- **Depende de**: T129
- **Leer**: `valeQR-infra/AGENTS.md`, `docs/stack.md`, `docs/deploy.md`, `caddy/Caddyfile`, `compose/edge/`, `scripts/web-release.sh`, `scripts/web-deploy.sh`, `valeQR-docs/docs/20-web-publica.md` (§Arquitectura técnica)

**Alcance**
- Sí: nuevo sitio `{$SITE_DOMAIN}` (por defecto inactivo, como los demás) con `www` → 301 al apex; raíz `/srv/site/current` (volumen `SITE_ROOT`); `file_server` **sin** `try_files … /index.html` y con `handle_errors` que sirve `/404.html` con código 404; CSP, HSTS y `Referrer-Policy` propios; `Cache-Control: public, max-age=31536000, immutable` para `/_astro/*` y `/fonts/*` y `no-cache` para el resto; `X-Robots-Tag: noindex` en `app.valeqr.es` (N9); script `scripts/site-release.sh build|send` y `site-deploy.sh` análogos a los de la web (`npm ci && npm run build` en lugar de pnpm; prod solo desde tag; despliegue atómico por symlink); docs (`stack.md`, `deploy.md`, `index.md`), `env.example` y CHANGELOG.
- No: crear registros DNS, emitir certificados ni desplegar a producción (lo hace el responsable en T137).

**Criterios de aceptación**
- [ ] `caddy validate` (en contenedor) y `shellcheck` en verde; el sitio inactivo no abre puertos ni pide certificado si `SITE_DOMAIN` no está definido.
- [ ] Probado en local con un Caddy de pruebas: `/` 200, ruta inexistente 404 con la página 404, `www` 301.

**Verificación manual**: levantar el Caddy de pruebas con el `dist/` de `valeQR-public` y comprobar cabeceras con `curl -I`.

**Changelog** (infra): `Añadido — Sitio estático de valeqr.es en Caddy y scripts de despliegue`
**Pasos manuales después**: T137.

---

### T136 — Verificación de calidad: Lighthouse, accesibilidad, CSP y móvil

- **Repo**: `valeQR-public` · **Rama**: `v0.1.0/refactor/verificacion`
- **Depende de**: T134, T135
- **Leer**: `docs/20-web-publica.md` (§SEO técnico y §Arquitectura técnica)

**Alcance**
- Sí: servir `dist/` con el Caddy de T135 (CSP real) y comprobar en Chrome que no hay violaciones en consola; Lighthouse móvil ≥ 95 en rendimiento, accesibilidad, buenas prácticas y SEO en todas las páginas; revisión manual WCAG 2.2 AA (teclado, contraste, foco, `prefers-reduced-motion`); 425 px y escritorio; corrección de lo que falle; documentar resultados en `docs/index.md` del repo y en `valeQR-docs/docs/19-estado-de-implementacion.md`.
- No: cambios de contenido.

**Criterios de aceptación**
- [ ] Todas las URLs ≥ 95 en las cuatro categorías; 0 errores de consola/CSP.

**Verificación manual**: revisar capturas del informe.

**Changelog**: `Cambiado — Ajustes de rendimiento, accesibilidad y CSP tras la auditoría`
**Pasos manuales después**: T137.

---

### T137 — Lanzamiento (manual del responsable, sin agente)

- **Repo**: `valeQR-public`, `valeQR-infra` · **Depende de**: T133, T135, T136, N1, N8, N10 resueltas

**Pasos**
1. Rellenar titular/NIF/domicilio en `legal/` y en los `.md` del sitio; `LEGAL_DRAFT=false`; dirección de contacto que figure en las legales (el contacto de la web ya es el formulario de D132, que necesita `CONTACT_EMAIL_TO` en el VPS); decidir `SHOW_PRICES` (N10).
2. Fusionar `v0.1.0/release` en `main`, etiquetar `v0.1.0` y crear las ramas de la versión siguiente.
3. DNS en Cloudflare (DNS only): `A`/`AAAA` de `valeqr.es` y `www` al VPS; definir `SITE_DOMAIN` y `SITE_ROOT` en el `.env` del edge; `scripts/edge.sh`; `scripts/site-release.sh build prod v0.1.0 …` y `send`.
4. Search Console: propiedad de dominio con TXT en Cloudflare; enviar `https://valeqr.es/sitemap-index.xml`; Bing Webmaster Tools.
5. A los 7 días revisar cobertura; a las 4–8 semanas revisar consultas reales y ajustar.
