# Guías de usuario en PDF

- **Requisitos**: RF-PLT-06 · **Roles**: cliente, empleado, administrador del negocio

Tres guías con capturas reales de la web, escritas para personas sin conocimientos técnicos:

| Guía | Contenido (`contenido/`) | PDF que genera | Quién la descarga |
|---|---|---|---|
| Cliente | `cliente.cjs` | `valeQR-api/assets/guides/guia-cliente.pdf` | cliente, empleado, administrador |
| Empleado | `empleado.cjs` | `valeQR-api/assets/guides/guia-empleado.pdf` | empleado, administrador |
| Administrador | `administrador.cjs` | `valeQR-api/assets/guides/guia-administrador.pdf` | administrador |

La descarga la sirve la API (`GET /v1/orgs/{orgId}/guides/{kind}`, comprueba el rol) y la web la ofrece en **Guías**. La guía del **administrador de plataforma** (propietario) **no** está en ningún repo: vive solo en la carpeta local del propietario.

## Regenerarlas (cuando cambie la interfaz)
Requisitos: Docker (compose de desarrollo en marcha), Google Chrome y `pnpm install` hecho en `valeQR-api` y `valeQR-app`.

```bash
# 1. Base de datos aparte (autoqr_guias), vacía y sembrada: no toca la de desarrollo
./reiniciar-datos.sh
# 2. API de capturas (puerto 3010) y web (puerto 5174, proxy a esa API)
cd ../../valeQR-api && (set -a; . ./.env; set +a; \
  DATABASE_URL=postgres://autoqr_app_login:dev-app@localhost:5432/autoqr_guias PORT=3010 pnpm exec tsx src/main.ts) &
cd ../valeQR-app && API_PROXY_TARGET=http://localhost:3010 pnpm exec vite --port 5174 --strictPort &
# 3. Capturas (carpeta `capturas/`, ignorada por git) y PDF
cd ../valeQR-docs/guias && node capturar.cjs
for g in cliente:cliente empleado:empleado administrador:administrador; do
  node construir.cjs contenido/${g%%:*}.cjs ../../valeQR-api/assets/guides/guia-${g##*:}.pdf
done
```

La API necesita además el worker (`pnpm exec tsx src/worker.ts` con las mismas variables) para los correos y avisos. `capturar.cjs` usa los usuarios de `pnpm seed:dev`, escanea con la entrada manual de desarrollo (sin cámara) y también capta las pantallas de plataforma (para la guía privada). Tras regenerar, revisa los PDF con la vista previa: que no haya pantallas de carga ni vacías.

## Reglas
- Lenguaje sencillo: sin términos técnicos (nada de `org_admin`, token, API…). Los nombres de botones y menús se escriben tal cual aparecen en la web, entre `**…**`.
- Si cambias un texto o una pantalla de la web, regenera las guías en el mismo trabajo.
- No pongas las guías en `valeQR-app/public/`: serían públicas.
