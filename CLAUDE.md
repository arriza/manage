# PixelOps — App de gestión de proyectos con estética pixel art

> Nombre provisional. Este archivo es la fuente de verdad del proyecto: léelo al empezar cada sesión y actualiza la sección **Estado actual** al terminar.

## Visión

Aplicación web para gestionar los trabajadores y proyectos de una empresa:

1. Se define el **perfil de cada trabajador** (habilidades con nivel, capacidad, ausencias).
2. Se definen las **necesidades de cada proyecto** (tareas, esfuerzo, dependencias, hitos con fecha).
3. La app **genera automáticamente un Gantt** asignando personas a tareas, respetando capacidad, ausencias, dependencias e hitos.
4. El Gantt es una **propuesta editable**: se puede arrastrar, fijar tareas y recalcular el resto.
5. Avisa de **riesgos**: hitos que no llegan, gente sobrecargada, cuellos de botella.

Estética **pixel art con metáfora RPG**, pero la información (fechas, barras, números) siempre ha de ser legible.

## Cómo trabajamos (importante)

El usuario **sabe programar pero solo quiere dirigir**. Por tanto:

- **Tú tomas las decisiones técnicas** de implementación. No preguntes por detalles menores; decide, y deja constancia de las decisiones relevantes en `docs/DECISIONS.md` (fecha, decisión y motivo, en una línea o dos).
- **Pregunta antes de**: cambiar el modelo de datos ya existente, añadir dependencias grandes, cambiar el stack o hacer algo que no se pueda deshacer con facilidad.
- **Al empezar una funcionalidad**: presenta un plan breve (qué vas a hacer, archivos afectados, cómo se probará) y espera el OK.
- **Al terminar una funcionalidad**: explica en pocas líneas qué ha cambiado y da un **checklist de qué probar en el navegador**. Haz un commit por paso que funcione (mensajes en español, formato `tipo: descripción`).
- Los tests deben pasar antes de cada commit.
- El usuario trabaja en **Linux (Ubuntu)** con Node 22 vía nvm. Los scripts deben ir en `package.json` (npm) y ser multiplataforma: nada de scripts que solo funcionen en bash.
- **Trabajo en ramas**: cada bloque de trabajo va en una rama `feat/...` que el usuario revisa y junta con `main`.
- Código, nombres de variables y comentarios en **inglés**; textos de la interfaz, documentación y commits en **español**.

## Stack

- **Monorepo con npm workspaces**
  - `apps/web` — React + TypeScript + Vite. TanStack Query para datos del servidor. CSS Modules + variables CSS para el sistema visual pixel art.
  - `apps/api` — Node + TypeScript + Fastify. SQLite con Drizzle ORM (better-sqlite3). Validación con Zod (esquemas compartidos).
  - `packages/scheduler` — **motor de planificación puro** en TypeScript: sin I/O, sin React, sin base de datos. Tests con Vitest.
  - `packages/shared` — tipos y esquemas Zod compartidos entre web, api y scheduler.
- Fechas con `date-fns`. Zona horaria: Europe/Madrid.
- El Gantt se hace **a medida** (SVG), no con una librería, para controlar la estética y la interacción.

## Modelo de dominio (MVP)

- **Skill**: id, nombre (p. ej. "Backend", "Diseño UI").
- **Worker**: id, nombre, color, avatar `{ skin, hair, hairColor, accessory }`, horas semanales, factor de foco (0–1, fracción de horas realmente productivas, por defecto 0.8), coste/hora (opcional), lista de `{ skillId, level 1–5 }`.
- **Absence**: workerId, desde, hasta, tipo (vacaciones, baja, otro).
- **Holiday**: fecha, nombre, ámbito (nacional / autonómico / local). Festivos que afectan a todos.
- **Project**: id, nombre, cliente, prioridad (1–5), fecha de inicio más temprana, estado.
- **Task**: id, projectId, nombre, esfuerzo en horas, skillId requerido, nivel mínimo, dependencias (ids de tareas, fin→inicio), asignado fijo (opcional), `locked` (si está fijada, el planificador no la mueve).
- **Milestone**: id, projectId, nombre, fecha límite, tareas que deben estar terminadas para cumplirlo.
- **ScheduledTask** (salida del planificador): taskId, workerId, inicio, fin, horas/día asignadas.
- **Warning** (salida del planificador): tipo, severidad, entidades afectadas y mensaje en español.

En el MVP, **una tarea = una persona**. Para trabajo en paralelo se divide en varias tareas. (Más adelante se podrá valorar la asignación parcial o múltiple.)

## Motor de planificación (`packages/scheduler`)

Función pura y **determinista**: `plan(input) -> { schedule: ScheduledTask[], warnings: Warning[] }`. La misma entrada debe dar siempre la misma salida.

Reglas:

1. **Días laborables**: de lunes a viernes, menos los festivos y las ausencias de cada trabajador.
2. **Capacidad diaria** de un trabajador = (horas semanales / 5) × factor de foco, menos lo ya asignado ese día (también en otros proyectos).
3. Las tareas **`locked`** se colocan primero, tal cual.
4. El resto se ordena por: prioridad del proyecto → holgura respecto al hito (ruta crítica primero) → fecha del hito más cercana → orden topológico de dependencias.
5. Para cada tarea, los candidatos son los trabajadores con la skill y el nivel mínimo requeridos. Se elige quien **termina antes**; en caso de empate, quien sobrepasa menos el nivel requerido (para reservar a los expertos), y después quien tiene menos carga.
6. Una tarea no empieza hasta que terminan todas sus dependencias.

Avisos que debe generar:

- Hito que no se cumple (indicando cuántos días de retraso).
- Tarea sin ningún trabajador cualificado.
- Trabajador sobrecargado (si se ha forzado una asignación por encima de su capacidad).
- Cuello de botella: skill que solo tiene un trabajador cualificado y que está en tareas de varios proyectos.

**Tests obligatorios** con escenarios pequeños y legibles (fixtures en `packages/scheduler/test/fixtures`): dependencias en cadena, ausencias en medio de una tarea, festivos, dos proyectos compitiendo por la misma persona, tareas `locked`, hito imposible y skill sin candidatos.

## Guía visual pixel art

- **Terminología de empresa, no de juego**: en la interfaz se habla de **Proyectos**, **Tareas**, **Hitos**, **Equipo / Trabajadores** y **Habilidades**. El pixel art es solo estética: nada de "misiones", "personajes", "quests" ni similares en textos, rutas o mensajes.
- Cada trabajador tiene un **miniavatar pixel art** (16×16, `apps/web/src/ui/PixelAvatar.tsx`) configurable: tono de piel, pelo, color de pelo y accesorio; la ropa usa el color del trabajador. Se muestra en las fichas del equipo y en el Gantt.
- Los niveles de habilidad representan **habilidades, nunca rendimiento**. Nada de rankings de personas.
- Paleta limitada (unos 16 colores) definida en variables CSS. Sin degradados, sin `border-radius`, sin sombras difuminadas: bordes y sombras "escalonados" de `--px` (4 px).
- `image-rendering: pixelated` y escalado en múltiplos enteros (2×, 3×, 4×) para sprites.
- Tipografía: _Press Start 2P_ **solo** en títulos, botones y etiquetas cortas; datos, fechas y tablas en _Inter_. La fuente pixel **no tiene mayúsculas acentuadas**: nunca uses `text-transform: uppercase` con ella; escribe los textos tal cual.
- Componentes base en `apps/web/src/ui/Pixel.tsx` (Panel, Button, TextField, SelectField, LevelPips/LevelPicker, ChipSelect, Card, Notice, EnergyBar) y tokens en `apps/web/src/ui/tokens.css`. Reutilízalos antes de crear otros nuevos.
- El Gantt: marcos y elementos decorativos pixel art, pero barras, rejilla y fechas limpias y de alto contraste.
- Hasta la fase de pulido, estética **sencilla pero coherente**: usa los tokens y componentes base, sin pulir de más.

## Fases

Se ha cambiado el orden original por capas: primero una **versión mínima de principio a fin** y luego se enriquece cada parte.

1. ✅ **Versión mínima completa**: personajes con habilidades, misiones con tareas, dependencias e hitos, motor de planificación básico, Gantt de solo lectura (por misión y por personaje) y avisos.
2. **Calendario**: ausencias por personaje y festivos (nacionales, autonómicos y locales) en el motor y en la interfaz.
3. **Gantt editable**: arrastrar tareas, fijar (`locked`) y asignado forzado, y recalcular el resto.
4. **Vista de carga** (mapa de calor por persona y semana) y más avisos (sobrecarga).
5. **Pulido pixel art**: más variedad de avatares, iconos y animaciones ligeras (sin cambiar la terminología de empresa).

Fases futuras (fuera del MVP): escenarios "¿y si…?", costes y presupuesto, seguimiento real frente a lo planificado, plantillas de proyecto, estimaciones con rango, roles y permisos.

## Estado actual

- Fase: **1 — versión mínima completa** + terminología de empresa y miniavatares (rama `feat/terminologia-avatares`, pendiente de revisión). Siguiente: lo que pida el usuario; por defecto, **fase 2 — Calendario**.
- Última sesión: 2026-12-09 — textos y rutas renombrados (`/proyectos`, `/equipo`), avatar pixel art configurable con migración `0001_avatar` (asigna avatares variados a los trabajadores existentes).
- Notas:
  - Al arrancar con la BD vacía se cargan datos de ejemplo con fechas relativas a hoy. `npm run db:seed -w @pixelops/api` los vuelve a cargar (borra todo).
  - El plan no se guarda: se calcula al vuelo en `GET /api/plan` desde hoy.
  - Aún no existen en el modelo: ausencias, festivos, `locked`, asignado fijo, coste/hora.

## Comandos

- `npm install` — instala todo (raíz del repo).
- `npm run dev` — API en http://127.0.0.1:3001 y web en http://localhost:5173 (con proxy `/api`).
- `npm run check` — typecheck + lint + tests. Debe pasar antes de cada commit.
- `npm test` / `npm run test:watch` — tests (Vitest).
- `npm run format` — Prettier.
- `npm run db:seed -w @pixelops/api` — borra la BD y carga los datos de ejemplo.
- `npm run db:generate -w @pixelops/api` — genera una migración tras cambiar `apps/api/src/db/schema.ts` (se aplican solas al arrancar).
