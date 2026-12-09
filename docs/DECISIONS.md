# Registro de decisiones

Una entrada por decisión relevante: fecha, decisión y motivo.

- **2026-12-09** — TypeScript 6.0 (no 7.0): typescript-eslint aún no es compatible con la 7.
- **2026-12-09** — Paquetes internos (`shared`, `scheduler`) se consumen como código fuente TS, sin paso de build: Vite y tsx los compilan al vuelo. Menos configuración.
- **2026-12-09** — `better-sqlite3` como driver de SQLite: síncrono, rápido y con binarios precompilados para Windows. La BD vive en `apps/api/data/` (ignorada por git).
- **2026-12-09** — La API se ejecuta con `tsx` también en `start`; no hay build de backend mientras sea una herramienta interna.
- **2026-12-09** — Paleta de 16 colores basada en Sweetie 16, en variables CSS con roles semánticos (`--surface`, `--danger`…).
- **2026-12-09** — Bordes pixel art con `box-shadow` duros desplazados `--px` (4 px): esquinas recortadas sin imágenes.
- **2026-12-09** — Sin `text-transform: uppercase` con _Press Start 2P_: la fuente no tiene mayúsculas acentuadas.
- **2026-12-09** — `.npmrc` con `engine-strict=true`: con una versión de Node antigua, `npm install` falla al principio con un mensaje claro en vez de romper después. Node mínimo: 22.12.
- **2026-12-09** — Avisos de `npm audit` (esbuild antiguo dentro de drizzle-kit): solo afectan a herramientas de desarrollo, no a la app. No usar `npm audit fix --force`.
- **2026-12-09** — Cambio de orden de fases: primero una versión mínima completa (personajes → misiones → Gantt) en lugar de construir por capas, para que el usuario vea y valide el flujo cuanto antes.
- **2026-12-09** — Habilidades del personaje, dependencias de tareas y tareas de un hito se guardan como columnas JSON en SQLite. Menos tablas y código; la integridad (p. ej. borrar una tarea la quita de dependencias e hitos) se mantiene en la API.
- **2026-12-09** — El plan no se persiste: se recalcula en cada `GET /api/plan` (desde hoy, hora de Madrid). Es instantáneo con este volumen y evita planes desactualizados. Se persistirá cuando haya tareas fijadas.
- **2026-12-09** — Datos de ejemplo automáticos si la BD está vacía, con fechas relativas a hoy, para que la demo siempre tenga sentido.
- **2026-12-09** — Gantt a medida: columna de nombres en HTML fija y línea de tiempo SVG con scroll horizontal. Las barras que se solapan en la vista por personaje se apilan en carriles.
- **2026-12-09** — React Router 8 para la navegación (Planificación, Misiones, Personajes).
- **2026-12-09** — Terminología de empresa en toda la interfaz (Proyectos, Equipo, Tareas, Hitos) a petición del usuario: el pixel art es solo estética. Rutas `/proyectos` y `/equipo`.
- **2026-12-09** — Avatares pixel art generados por capas (base + pelo + accesorio sobre una rejilla 16×16) con contorno automático, en SVG con `crispEdges`. Sin imágenes ni dependencias; se guardan como JSON `{ skin, hair, hairColor, accessory }` en `workers.avatar`.
- **2026-12-09** — Tonos de piel y dos colores de pelo fuera de la paleta de 16: la paleta no tiene tonos de piel realistas. Se limitan al avatar.
