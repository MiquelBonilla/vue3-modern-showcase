# vue3-modern-showcase

Vue 3 + Vite application organized by feature, written in TypeScript, and backed by a local `json-server` mock API.

## Requirements

- Node.js `^22.18.0` or `>=24.12.0`
- npm

## Environment variables

The frontend defaults to `http://localhost:3001`. To override that URL, create
a local `.env` file from `.env.example` and define:

```sh
VITE_API_BASE_URL=http://localhost:3001
```

The frontend reads the optional override through the shared `API_BASE_URL`
constant in `src/core/config/env.ts`.

## Project setup

```sh
npm install
```

## Project structure

Application-wide configuration, styles, and the root shell live in `src/core/`.
The `auth`, `posts`, `comments`, and `router` features are organized into the
domain, application, infrastructure, and UI layers they need. Authentication
and post views live with their features, while the router is the composition
root that assembles those views. Cross-feature domain contracts live in
`src/shared/domain/`; feature domain modules may import them without depending
on API adapters or other infrastructure modules.

## View styling convention

Each Vue view keeps its view-specific stylesheet beside the component and uses
the same base name, for example `HomeView.vue` and `HomeView.css`. Views load
these files with a scoped external style block:

```vue
<style scoped src="./HomeView.css"></style>
```

Application-wide design tokens, resets, and global rules remain in
`src/core/styles/`. Small reusable components may keep concise scoped styles
inline; styles shared by multiple components belong in an appropriate shared
stylesheet rather than being duplicated.

## Application behavior

- `/login` is public-only. `/` and `/posts/:postId` require a valid client-side
  session; unknown routes redirect according to the recovered session.
- Home loads the complete post collection, ordered by creation date, for its
  initial feed. It paginates that collection in the browser and applies author
  and tag filters locally.
- Text search is debounced and cancellable. Search results and subsequent
  search pages are requested from the mock API rather than sliced from the
  initial feed.
- Post detail loads comments in pages. An intersection observer requests more
  comments near the end of the list, while a manual load-more button remains
  available as a fallback.
- Signed-in users can create comments and edit or delete comments that the UI
  identifies as their own. These ownership controls are part of the client
  simulation, not server authorization.

## Development

Start the mock API:

```sh
npm run dev:api
```

The command creates the ignored, mutable `mock-api/db.json` from the versioned
demo seed when the database does not exist. It preserves existing local data,
but removes legacy `password` fields from persisted users before starting. To
discard local changes and restore the canonical 4 users, 40 posts, and 200
comments, run:

```sh
npm run mock:reset
```

In a separate terminal, start the Vue app:

```sh
npm run dev
```

You can also use the explicit frontend alias:

```sh
npm run dev:app
```

## Production build

```sh
npm run build
```

Serve the generated production build locally for a final check:

```sh
npm run preview
```

## Type checking

```sh
npm run typecheck
```

## Unit tests

Run the colocated TypeScript unit tests once with Vitest:

```sh
npm run test
```

Component and route integration specs opt into `happy-dom` per test file. The
default Vitest environment remains Node for application and API unit tests.

## Quality gates

Run formatting, lint, architecture, types, coverage, and the production build:

```sh
npm run quality
```

Each gate is also available separately through `format:check`, `lint`,
`check:architecture`, `typecheck`, `test:coverage`, and `build`. Use
`npm run format` and `npm run lint:fix` for mechanical fixes. The architecture
check enforces the existing inward dependency direction, protects
`shared/domain`, and prevents production modules from importing test helpers.
The router composition root is the sole infrastructure-to-UI exception because
it must assemble the route components.

Vitest writes its ignored HTML report to `coverage/` and enforces the global
thresholds in `vite.config.ts`. Raise a threshold only after the suite has
established a stable higher baseline, retaining a small margin for source-map
differences.

## End-to-end tests

Install Chromium once and run the isolated Playwright suite:

```sh
npx playwright install chromium
npm run test:e2e
```

The suite covers authentication, post search and navigation, and the owned
comment create/edit/delete flow. It runs Vite and the mock API on ports `4173`
and `3002`, creates `.tmp/e2e/db.json` from the canonical seed, and removes it
afterwards. It never reads, resets, or changes `mock-api/db.json`.

GitHub Actions runs the quality and E2E gates with Node 24 for pull requests and
pushes to `develop`, retaining the Playwright report only on failure.

## Demo data and API notes

- The mock API serves the local `mock-api/db.json` on port `3001`.
- The canonical seed is deterministic and lives in `mock-api/seed.ts`; do not
  add real personal data, production credentials, or secrets to either file.
- Demo sign-in accounts are `alice`, `bruno`, `carla`, and `diego`. Their
  passwords follow the visible `<name>123` pattern and are strictly fictitious.
- `users` is a read-only resource: `GET /users` and `GET /users/:id` expose
  public profiles only, while POST, PUT, PATCH, and DELETE return `405`. Sign-in
  uses `POST /auth/login` with `{ "username": "...", "password": "..." }`
  and returns the matching public profile without credentials.
- The local server deliberately wraps internal APIs from the pinned
  `json-server@1.0.0-beta.15`. Review `scripts/mock-api-server.ts` before
  upgrading that package.

## Demo security model

Sign-in checks the demo credentials from the versioned seed. The frontend then
generates its own simulated token and stores the session in `localStorage` with
an eight-hour expiration. Client-side guards protect routes, and the root shell
revalidates expiration through a timer, tab visibility changes, and storage
events from other tabs.

The mock API does not validate that token and does not authorize comment
mutations by owner. Direct API calls can therefore bypass the ownership checks
shown by the UI. Credentials are visible in the repository, traffic is plain
local HTTP, and there is no production-grade password hashing, rate limiting,
token renewal, authentication, or resource authorization. This application is
strictly a local development simulation and is not suitable for production.

## AI-assisted development

This project was built with the help of AI coding agents (OpenAI Codex),
following the multi-agent workflow defined in `AGENTS.md` and `.agents/`
(planner, architect, designer, debugger and validator roles). Every task went
through a plan → approval → implementation → validation cycle, with plans
approved by me before execution and the quality gates above run on each change.
