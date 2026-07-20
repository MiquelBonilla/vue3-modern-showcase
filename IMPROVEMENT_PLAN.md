# View Styles Extraction Plan

## Title

Extract view-specific styles into colocated CSS files.

## Status

COMPLETE

## Objective

Reduce the physical size of Vue view files and make their templates and logic
easier to navigate without changing behavior, layout, or visual appearance.

## Standard

- Every `NameView.vue` file keeps its view-specific stylesheet beside it as
  `NameView.css`.
- The stylesheet is loaded with
  `<style scoped src="./NameView.css"></style>` so Vue continues to scope its
  selectors.
- Application-wide tokens, resets, and global rules remain under
  `src/core/styles/`.
- Small reusable components may retain inline scoped styles. Shared rules must
  be promoted to an appropriate shared stylesheet instead of duplicated.

## Plan

1. Extract the existing styles from `HomeView.vue` into `HomeView.css`.
2. Extract the existing styles from `PostDetailView.vue` into
   `PostDetailView.css`.
3. Extract the existing styles from `LoginView.vue` into `LoginView.css`.
4. Reference each stylesheet through a scoped external style block.
5. Document the convention in the project README.
6. Run formatting, linting, architecture, type, test, coverage, and build gates.
7. Run the end-to-end suite and compare the affected views at desktop and
   mobile sizes.
8. Submit the finished changes to an independent validator review.

## Acceptance criteria

- The three view files no longer contain inline CSS declarations.
- CSS remains scoped to its owning view.
- No selector or declaration is intentionally changed during extraction.
- Login, home, and post detail retain their existing appearance and behavior.
- `npm run quality` and `npm run test:e2e` pass.
- The project documentation describes the new convention.
