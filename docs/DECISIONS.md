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
