# PixelOps

Gestión de personajes (trabajadores), misiones (proyectos) e hitos, con Gantt automático y estética pixel art.

## Arrancar en local

Requisitos: Node 22 (con nvm: `nvm install && nvm use` en la carpeta del repo).

```bash
npm install
npm run dev
```

Abre http://localhost:5173. La primera vez se cargan datos de ejemplo.

## Qué puedes hacer

- **Personajes**: alta de personas con horas semanales, foco y habilidades con nivel 1–5.
- **Misiones**: proyectos con prioridad, tareas (horas, habilidad, nivel mínimo, dependencias) e hitos con fecha límite.
- **Planificación**: Gantt automático por misión o por personaje, estado de cada hito y avisos (nadie cualificado, hitos tarde, cuellos de botella).

Más detalles en [`CLAUDE.md`](./CLAUDE.md) y [`docs/DECISIONS.md`](./docs/DECISIONS.md).
