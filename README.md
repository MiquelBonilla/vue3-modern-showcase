# Vue 3 Modern Showcase

SPA Vue 3 + TypeScript para gestión de posts y comentarios sobre un backend mock con json-server.

## Requisitos previos

- Node.js `^22.18.0` o `>=24.12.0`
- npm
- Puertos libres: **5173** (app) y **3001** (mock API)

## Instalación

```bash
git clone <repo>
cd vue3-modern-showcase
npm install
```

### Variables de entorno (opcional)

El frontend apunta por defecto a `http://localhost:3001`. Para cambiarlo, crear un `.env` a partir de `.env.example`:

```bash
VITE_API_BASE_URL=http://localhost:3001
```

El valor se lee a través de la constante compartida `API_BASE_URL` en `src/core/config/env.ts`.

## Arranque en desarrollo

Ejecutar en dos terminales en paralelo:

```bash
# Terminal 1 — mock API
npm run dev:api

# Terminal 2 — app Vue
npm run dev
```

- App: http://localhost:5173
- API: http://localhost:3001

`npm run dev:api` crea `mock-api/db.json` (ignorado por Git) a partir de la semilla versionada si no existe, y conserva los datos locales en arranques posteriores. Para volver a la semilla canónica (4 usuarios, 40 posts y 200 comentarios):

```bash
npm run mock:reset
```

## Credenciales mock

| Usuario | Contraseña |
| ------- | ---------- |
| alice   | alice123   |
| bruno   | bruno123   |
| carla   | carla123   |
| diego   | diego123   |

> Credenciales ficticias de demostración. No añadir datos personales reales ni secretos a la semilla.

## Scripts

| Propósito                | Comando                      |
| ------------------------ | ---------------------------- |
| Servidor dev             | `npm run dev`                |
| Mock API                 | `npm run dev:api`            |
| Reiniciar mock API       | `npm run mock:reset`         |
| Build producción         | `npm run build`              |
| Previsualizar build      | `npm run preview`            |
| Type checking            | `npm run typecheck`          |
| Lint                     | `npm run lint`               |
| Lint + fix               | `npm run lint:fix`           |
| Formato                  | `npm run format`             |
| Comprobar arquitectura   | `npm run check:architecture` |
| Tests unitarios          | `npm test`                   |
| Tests con cobertura      | `npm run test:coverage`      |
| Tests e2e                | `npm run test:e2e`           |
| Todas las comprobaciones | `npm run quality`            |

> Los tests e2e requieren instalar Chromium una vez (`npx playwright install chromium`). La suite levanta su propia app y mock API en los puertos `4173` y `3002`, con una base de datos temporal en `.tmp/e2e/db.json`; nunca modifica `mock-api/db.json`.

`npm run quality` encadena formato, lint, comprobación de arquitectura, tipos, tests con cobertura y build. GitHub Actions ejecuta estas comprobaciones y los tests e2e con Node 24 en cada pull request y push a `develop`.

## Funcionalidad

- `/login` es solo para usuarios sin sesión; `/` y `/posts/:postId` requieren una sesión válida.
- La home carga la colección completa de posts ordenada por fecha, la pagina en el navegador y aplica filtros por autor y etiqueta en local.
- La búsqueda de texto tiene debounce, es cancelable y pide los resultados y sus páginas a la API.
- El detalle de post carga los comentarios por páginas con scroll infinito, con un botón "cargar más" como alternativa.
- Los usuarios con sesión pueden crear comentarios y editar o borrar los suyos.

## Decisiones técnicas y tradeoffs

- **Arquitectura híbrida: Screaming + Clean Architecture** — Las carpetas expresan el dominio (`features/auth`, `features/posts`, `features/comments`, `features/router`) y dentro de cada feature se separan las capas `domain`, `application`, `infrastructure` y `ui` que necesita. Los contratos de dominio compartidos viven en `src/shared/domain/` y la configuración global, estilos y shell raíz en `src/core/`.

- **Arquitectura verificada automáticamente** — `scripts/check-architecture.ts` impone la dirección de dependencias hacia dentro, protege `shared/domain` e impide que el código de producción importe helpers de test. El router es la única excepción infraestructura → UI, porque actúa como composition root que ensambla las vistas.

- **Estado con Composition API y composables, sin librería externa** — Las únicas dependencias de producción son `vue` y `vue-router`. La lógica de UI reutilizable se encapsula en composables (`usePostDetail`, `useInfiniteComments`, `useCommentManagement`…) y los casos de uso viven en la capa `application`, de modo que los componentes no acceden directamente a la infraestructura.

- **Validación de contratos de la API en tiempo de ejecución** — `src/shared/lib/apiContract.ts` valida la forma de cada respuesta antes de convertirla en modelos de dominio, para que un cambio inesperado en el backend falle de forma explícita en lugar de propagar datos corruptos a la UI.

- **Feed local + búsqueda remota** — El feed inicial se carga una vez y se pagina y filtra en el navegador, sin peticiones extra al cambiar de página o filtro. La búsqueda de texto, en cambio, se resuelve en la API con debounce y cancelación de peticiones en vuelo, evitando condiciones de carrera entre búsquedas consecutivas.

- **Scroll infinito con fallback** — Los comentarios se cargan por páginas mediante un `IntersectionObserver` al acercarse al final de la lista, manteniendo un botón manual para entornos donde el observer no está disponible o el usuario prefiere controlar la carga.

- **Estilos por vista colocados** — Cada vista tiene su hoja de estilos junto al componente con el mismo nombre (`HomeView.vue` + `HomeView.css`), cargada con `<style scoped src="./HomeView.css">`. Los tokens de diseño y estilos globales viven en `src/core/styles/`.

- **Mock API con servidor propio** — `scripts/mock-api-server.ts` envuelve `json-server@1.0.0-beta.15` (versión fijada) para simular el login (`POST /auth/login`) y exponer `users` como recurso de solo lectura, sin devolver nunca contraseñas. La semilla es determinista (`mock-api/seed.ts`).

- **Umbrales de cobertura** — Vitest exige una cobertura global mínima (83 % de sentencias y líneas, 80 % de ramas y 82 % de funciones), definida en `vite.config.ts`.

### Modelo de seguridad de la demo

El login valida las credenciales contra la semilla; el frontend genera un token simulado y guarda la sesión en `localStorage` con caducidad de ocho horas, que se revalida con un temporizador, al cambiar de pestaña y con eventos de `storage` entre pestañas. El mock API no valida ese token ni la autoría de los comentarios, así que las comprobaciones de propiedad son solo de la UI. Es una simulación de desarrollo local, no apta para producción.

## Uso de IA

El proyecto se desarrolló con agentes de IA (**OpenAI Codex**) siguiendo un flujo multiagente definido en `AGENTS.md` y `.agents/`:

_Agentes utilizados:_

- **`orchestrator`** — punto de entrada de cada tarea: coordina y delega en el resto de roles.
- **`planner`** — redacta el plan de la tarea antes de cualquier implementación.
- **`vue-architect`** — lógica de Vue, arquitectura, estructura y mantenibilidad.
- **`frontend-designer`** — UI, UX, jerarquía visual, diseño responsive y detalles de interacción.
- **`debugger`** — investigación de defectos, regresiones y errores en tiempo de ejecución.
- **`validator`** — comprueba que el resultado coincide con el plan aprobado y con los estándares del repositorio.

_Flujo de trabajo:_ cada tarea siguió el ciclo plan → aprobación → implementación → validación, en su propia rama (`feat/*`, `fix/*`, `refactor/*`, `test/*`, `docs/*`), con los planes aprobados por mí antes de ejecutarse y `npm run quality` como puerta de calidad en cada cambio.

---

> **Nota sobre autoría del código**
>
> La implementación ha sido acelerada mediante agentes de IA. Mi trabajo se ha centrado en definir los requisitos y la arquitectura, revisar y aprobar cada plan antes de su ejecución y validar el resultado de cada tarea.
