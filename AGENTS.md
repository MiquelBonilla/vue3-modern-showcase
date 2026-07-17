# Repository Guidelines

## Project Structure & Module Organization

This repository is a small Vue 3 app powered by Vite. Application code lives in `src/`, with the entry point in `src/main.ts` and the root shell in `src/core/ui/AppShell.vue`. Reusable UI components belong in `src/shared/ui/`, while shared styles live in `src/core/styles/`. Public files that should be served as-is, such as `public/favicon.ico`, belong in `public/`.

## Build, Test, and Development Commands

Use Node.js versions allowed by `package.json` (`^22.18.0` or `>=24.12.0`).

- `npm install`: install project dependencies.
- `npm run dev`: start the Vite development server with hot reload.
- `npm run test`: run the Vitest unit test suite once in non-interactive mode.
- `npm run typecheck`: run the TypeScript and Vue type checks.
- `npm run build`: create a production build in `dist/`.
- `npm run preview`: serve the production build locally for a final check.
- `npm run quality`: run formatting, lint, architecture, type, coverage, and build gates.
- `npm run test:e2e`: run isolated Playwright system tests against temporary mock data.

## Coding Style & Naming Conventions

Follow the existing Vue Single File Component style used in `src/`. Use 2-space indentation in `.vue`, `.ts`, and CSS files. The application standard is TypeScript plus ECMAScript modules for app code and configuration whenever the toolchain supports it. Name Vue components in PascalCase, for example `FeatureHero.vue`, and keep asset filenames lowercase when practical, for example `hero-banner.svg`. Prefer the Composition API with `<script setup lang="ts">` for new components to stay consistent with the current codebase.

## Development Standards

- Keep components small and focused. If a component starts mixing layout, business rules, and data fetching, split responsibilities before adding more logic.
- Prefer container/presentational separation when features grow: page or section components orchestrate data, while reusable UI components only receive props and emit events.
- Avoid hardcoding repeated content directly inside templates. Promote repeated UI blocks, labels, or config-like data into arrays, objects, or dedicated components.
- Keep imports explicit and local. Use relative imports that reflect the real folder structure and remove unused imports immediately.
- Do not introduce new application modules in plain JavaScript. New source files must use TypeScript unless an external tool requires another format.
- Do not leave dead code, commented blocks, or placeholder console output in committed files.

## Vue Component Conventions

- New components must use `<script setup lang="ts">` unless there is a strong reason not to.
- Define props and emits explicitly with `defineProps` and `defineEmits`; do not rely on implicit component contracts.
- Use computed state for derived values and keep template expressions simple. If a template line becomes difficult to read, move that logic into the script block.
- Avoid mutating props directly. Flow data downward through props and upward through emits.
- Extract repeated sections into components once the same pattern appears more than once or becomes harder to maintain inline.

## State And Data Flow

- Keep state as local as possible. Do not introduce global state until at least two distant parts of the app truly need shared reactive data.
- Keep cross-feature domain contracts in `src/shared/domain/` so feature domain modules do not depend on API or other infrastructure modules.
- Centralize API access behind dedicated service modules when remote data is introduced. Components should not build fetch URLs inline.
- Normalize mock data and API responses before they reach presentational components so the UI layer stays predictable.
- Handle loading, empty, success, and error states explicitly for every async view.

## Styling Standards

- Use `src/assets/` for shared styles and keep component-scoped styles close to the component when they are truly local.
- The project uses Tailwind CSS v4.3. When a component would otherwise accumulate long or repeated utility class strings, extract that composition into a CSS file for that component and replace it with a semantic custom class that uses `@apply`, for example `.post-detail__edit-btn { @apply ... }`, to keep templates readable and maintainable.
- Prefer design tokens via CSS custom properties for colors, spacing, radius, shadows, and typography before introducing one-off values.
- Avoid magic numbers where a reusable token or existing spacing step would work.
- Keep responsive behavior intentional: every new section must be checked on mobile and desktop breakpoints before considering it done.
- Preserve visual consistency across spacing, border radius, button treatment, and typography scales.

## Accessibility Standards

- Use semantic HTML first: buttons for actions, anchors for navigation, lists for grouped items, and headings in a logical order.
- Every interactive element must have a visible hover/focus treatment and an accessible name.
- Images and icons that convey meaning need appropriate `alt`, labels, or hidden text; purely decorative visuals should stay decorative.
- Do not communicate important state with color alone.

## File And Naming Rules

- Keep feature names consistent across component names, CSS classes, and asset filenames.
- One component per file. Do not combine unrelated reusable components in a single `.vue` file.
- Use lowercase kebab-case for asset names and utility-style filenames, and PascalCase for Vue components.
- Create new folders only when they reduce complexity, not preemptively.

## Change Management

- Make focused changes. Do not mix refactors, visual redesigns, and behavior changes in the same update unless they are tightly coupled.
- When replacing an existing pattern, update all directly affected usages so the codebase does not end up with parallel conventions.
- If a new dependency, architectural pattern, or folder convention is introduced, document it in `README.md` and keep `AGENTS.md` aligned.
- Before finishing work, remove temporary debugging artifacts and verify the app still builds.

## Testing Guidelines

Use Vitest for unit tests. Place tests near the related source or under a future `tests/` directory, write them in TypeScript, and use filenames ending in `.spec.ts` or `.test.ts`. Every change should at minimum:

- pass `npm run test`
- build successfully with `npm run build`
- be checked in the browser with `npm run dev`
- pass `npm run quality`
- pass `npm run test:e2e` when the change affects a user journey or integration boundary
- include a brief note in the PR describing what was verified

The E2E suite must use its generated `.tmp/e2e/db.json`; it must not read,
reset, or mutate the developer-owned `mock-api/db.json`.

## Commit & Pull Request Guidelines

Use `develop` as the integration branch and create a dedicated branch for each task before starting implementation work.

- The workflow for every task is mandatory:
- First, the user assigns a task.
- Then, create and present a plan for the task using `/plan`, including subtasks when the scope should be separated.
- The active task plan must be written to `CURRENT_TASK.md` using the fields `Title`, `Status`, and `Plan`.
- `CURRENT_TASK.md` may only use these states: `NEW`, `WIP`, and `DONE`.
- When a new task starts, replace the previous `CURRENT_TASK.md` content with the new active plan.
- Wait for user review and explicit confirmation before executing the plan.
- Once execution starts, update `CURRENT_TASK.md` to `WIP`.
- Once implementation is finished, wait for the user to validate the result.
- Only after the user confirms the result is correct can a commit be created.
- If the task is fully complete, update `CURRENT_TASK.md` to `DONE`.
- If that commit completes the full task, notify the user and then merge the task branch into `develop`.
- Branch naming must follow the pattern `<type>/<short-kebab-description>`.
- Allowed branch types are `feat`, `fix`, `refactor`, `chore`, `docs`, `test`, `style`, `perf`, and `build`.
- Branch descriptions must be short, explicit, and written in lowercase kebab-case, for example `feat/home-hero-redesign`, `fix/mobile-menu-overflow`, `refactor/extract-showcase-card`, or `docs/update-development-flow`.
- Every task must be developed entirely in its own branch. If the work grows and should be split, stop and request validation before creating additional task branches or continuing with a divided scope.
- Do not create commits without explicit user validation. Completion of the task or a proposal to split it must be notified first for review.
- Once a task is approved and complete, merge it into `develop`. Do not merge task branches directly into `main`.
- Keep each commit focused on one change and follow the Conventional Commits standard.
- Use commit messages such as `feat: add hero section animation`, `fix: correct logo alignment on mobile`, `refactor: split hero content into components`, or `chore: update repository standards`.

Pull requests should include a concise summary, testing notes, and screenshots or short videos for visible UI updates. Link related issues when applicable and call out any follow-up work clearly.

## Configuration Tips

Keep project-level configuration in `vite.config.ts` and `tsconfig.json`. Avoid committing secrets; this app currently has no environment files, so introduce `.env` files only when needed and document any new variables in `README.md`.

## Subagent Workflow

This repository uses role-based subagents defined in `.agents/`.

- `orchestrator` is the main entry point for task execution.
- `planner` must create the task plan before any implementation starts.
- `vue-architect` owns Vue logic, architecture, structure, and maintainability work.
- `frontend-designer` owns UI, UX, layout, styling, and responsive behavior work.
- `debugger` owns fault investigation and bug fixing work.
- `validator` reviews the implementation before the user is asked to validate it.
- Only the roles needed for the current task should be used.
- `CURRENT_TASK.md` is the single local record of the active task and must stay updated so work can resume across sessions.
- The orchestrator must always request a plan first, ensure the plan is written to `CURRENT_TASK.md`, return that plan to the user, wait for approval, create or switch to the task branch for execution, update the task status as work progresses, select the correct execution role, and send the result through the validator before asking the user for final validation.
- The validator must confirm that the implementation follows the approved plan and that the code remains simple, non-redundant, and free of unnecessary abstractions.
