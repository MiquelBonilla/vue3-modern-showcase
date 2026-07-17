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

## Development

Start the mock API:

```sh
npm run dev:api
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

## Notes

- The mock API serves `mock-api/db.json` on port `3001`.
- The current frontend integration reads a preview of posts through shared HTTP utilities and normalized error handling.
