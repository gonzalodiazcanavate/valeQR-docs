---
name: release
description: Cerrar una versión (v‹ver›): merge a main, tags, mover [Unreleased] del CHANGELOG y crear las ramas de la siguiente versión. Solo lo ejecuta el responsable o a petición expresa.
---

# Skill: cerrar versión

Decisión del responsable. Nunca se hace dentro de una tarea normal. Ver `valeQR-docs/implementacion/README.md` §2.

## Pasos (por repo)

Cada repo versiona por separado: estos pasos se aplican **solo al repo que publica versión**, con su propio `‹ver›`. Los demás no se tocan ni se alinean.

1. Comprueba que `v‹ver›/release` está al día, sin cambios sin fusionar y con las comprobaciones automáticas en verde.
2. En `CHANGELOG.md`, renombra `## [Unreleased]` a `## [‹ver›] - ‹fecha›` y añade un `## [Unreleased]` vacío encima.
3. Commit `chore: cerrar ‹ver›` en `v‹ver›/release`.
4. `git checkout main && git pull --ff-only && git merge --no-ff v‹ver›/release -m "Release v‹ver›"`.
5. Etiqueta `v‹ver›` en los repos de código: `git tag v‹ver›`.
6. Crea `v‹ver+1›/release` y `v‹ver+1›/snapshot` desde `main`.
7. `git push origin main v‹ver›` y las ramas nuevas. Nunca `--force`.
8. Actualiza `valeQR-docs` (estado de implementación, `docs/10-repositorios.md`) y el tablero de tareas.

## Reglas

- Nada de push forzado ni de reescribir historia en `main`.
- Si hay conflicto o una comprobación falla, detente e informa.
