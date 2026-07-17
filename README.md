# vue3-modern-showcase

Vue 3 + Vite application organized by feature, written in TypeScript, and backed by a local `json-server` mock API.

## Requirements

- Node.js `^22.18.0` or `>=24.12.0`
- npm

## Environment variables

Create a local `.env` file from `.env.example` and define:

```sh
VITE_API_BASE_URL=http://localhost:3001
```

The frontend reads this value through the shared `API_BASE_URL` constant in `src/core/config/env.ts`.

## Project setup

```sh
npm install
```

## Project structure

Cross-feature domain contracts live in `src/shared/domain/`. Feature domain
modules may import these contracts without depending on shared API or other
infrastructure modules.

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

## Notes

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
- Authentication remains a development simulation: credentials are visible in
  the repository, traffic is plain local HTTP, and there is no robust password
  hashing, rate limiting, resource authorization, or server-side validation of
  the simulated session token. It is not suitable for production.
- The current frontend integration reads a preview of posts through shared HTTP utilities and normalized error handling.
