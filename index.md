# Índice de documentación — AutoQR

Punto de entrada. Cada fila indica qué funcionalidad/tema cubre cada documento. El documento original de partida es [descripcion.md](descripcion.md).

## Producto y requisitos

| Tema | Documento |
|---|---|
| Visión, alcance, qué entra y qué no en el MVP | [docs/00-vision-y-alcance.md](docs/00-vision-y-alcance.md) |
| Business Requirements Document (negocio, objetivos, métricas, stakeholders) | [docs/01-brd.md](docs/01-brd.md) |
| Usuarios, perfiles, roles y matriz de permisos | [docs/02-usuarios-y-roles.md](docs/02-usuarios-y-roles.md) |
| Requisitos funcionales (por módulo, con ID) | [docs/03-requisitos-funcionales.md](docs/03-requisitos-funcionales.md) |
| Requisitos no funcionales (rendimiento, disponibilidad, privacidad...) | [docs/04-requisitos-no-funcionales.md](docs/04-requisitos-no-funcionales.md) |

## Diseño técnico

| Tema | Documento |
|---|---|
| Modelo de dominio y de datos (tablas, estados del ticket) | [docs/05-modelo-de-dominio.md](docs/05-modelo-de-dominio.md) |
| Arquitectura (componentes, flujos de canje y QR, multi-tenancy) | [docs/06-arquitectura.md](docs/06-arquitectura.md) |
| Stack tecnológico y justificación | [docs/07-stack-tecnologico.md](docs/07-stack-tecnologico.md) |
| Diseño de la API REST | [docs/08-api.md](docs/08-api.md) |
| Seguridad y privacidad (RGPD, amenazas, controles) | [docs/09-seguridad-y-privacidad.md](docs/09-seguridad-y-privacidad.md) |
| Repositorios y su organización | [docs/10-repositorios.md](docs/10-repositorios.md) |
| Despliegue, infraestructura, backups y observabilidad | [docs/11-despliegue-e-infraestructura.md](docs/11-despliegue-e-infraestructura.md) |
| Diseño UX/UI, marca y logo | [docs/12-diseno-y-marca.md](docs/12-diseno-y-marca.md) |

## Proceso

| Tema | Documento |
|---|---|
| Desarrollo agéntico: agentes, skills, loop de trabajo | [docs/13-desarrollo-agentico.md](docs/13-desarrollo-agentico.md) |
| Estrategia de testing y calidad | [docs/14-testing-y-calidad.md](docs/14-testing-y-calidad.md) |
| Roadmap por fases | [docs/15-roadmap.md](docs/15-roadmap.md) |
| Decisiones de arquitectura (ADR) | [docs/16-decisiones-adr.md](docs/16-decisiones-adr.md) |
| Riesgos y preguntas abiertas (**leer primero**) | [docs/17-riesgos-y-preguntas-abiertas.md](docs/17-riesgos-y-preguntas-abiertas.md) |
| Glosario | [docs/18-glosario.md](docs/18-glosario.md) |
| Estado de implementación y pasos manuales pendientes | [docs/19-estado-de-implementacion.md](docs/19-estado-de-implementacion.md) |
| **Web pública `valeqr.es`**: estrategia de contenido, palabras clave, SEO y arquitectura del sitio estático (`valeQR-public`) | [docs/20-web-publica.md](docs/20-web-publica.md) |
| Guías de usuario en PDF (cliente, empleado, administrador): generador, contenido y cómo regenerarlas | [guias/README.md](guias/README.md) |
| **Guía de implementación paso a paso**: ciclo por tarea, ramas, changelog, prompt para agentes y tablero de tareas T00–T124 | [implementacion/README.md](implementacion/README.md) |

## Legal (01, 02 y 05 publicados sin revisión de asesor; 03 plantilla para firmar; 04 en borrador)

| Tema | Documento |
|---|---|
| Índice y marcadores a completar | [legal/README.md](legal/README.md) |
| Términos y condiciones | [legal/01-terminos-y-condiciones.md](legal/01-terminos-y-condiciones.md) |
| Política de privacidad | [legal/02-politica-de-privacidad.md](legal/02-politica-de-privacidad.md) |
| Contrato de encargo del tratamiento | [legal/03-contrato-encargo-tratamiento.md](legal/03-contrato-encargo-tratamiento.md) |
| Registro de actividades de tratamiento | [legal/04-registro-actividades-tratamiento.md](legal/04-registro-actividades-tratamiento.md) |
| Aviso legal y cookies | [legal/05-aviso-legal-y-cookies.md](legal/05-aviso-legal-y-cookies.md) |

## Plantillas y activos

| Recurso | Ubicación |
|---|---|
| `AGENTS.md`, `CHANGELOG.md`, plantilla de PR, `index.md` y documento de contexto para cada repo de código | [templates/repo/](templates/repo/) |
| Definiciones de agentes (`*.agent.md`) | [templates/agents/](templates/agents/) |
| Skills (`SKILL.md`, incl. `release` para cerrar versión) | [templates/skills/](templates/skills/) |
| Logo y marca (SVG) | [assets/](assets/) |
