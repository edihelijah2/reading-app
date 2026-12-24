# Phonics web app

For one child. It runs entirely in the browser: no accounts, no
server, and no requests to other sites. The build plan is in
[docs/BUILD_PLAN.md](docs/BUILD_PLAN.md).

The product name is not decided. The placeholder lives only in `src/app/config.ts`.

## Commands

Needs Node 22 (see `.nvmrc`). Install with `npm ci`.

| Command                    | What it does                                                                           |
| -------------------------- | -------------------------------------------------------------------------------------- |
| `npm run dev`              | Development server (no pre-rendering)                                                  |
| `npm run build`            | Build to `dist/` and pre-render the fixed routes                                       |
| `npm run preview`          | Serve `dist/` like a static host (port 4173, or `PORT`)                                |
| `npm run typecheck`        | TypeScript checks                                                                      |
| `npm run lint`             | ESLint                                                                                 |
| `npm run format`           | Format with Prettier (`format:check` only checks)                                      |
| `npm run test`             | Unit tests (Vitest)                                                                    |
| `npm run validate:content` | Check `content/` ([format](src/contracts/README.md)); also part of `build` and `check` |
| `npm run check`            | Typecheck, lint, format check, content check and unit tests                            |
| `npm run test:e2e`         | Build, then end-to-end tests in Chromium                                               |
| `npm run test:e2e:all`     | The same in Chromium, Firefox and WebKit (CI runs this one)                            |

The end-to-end tests need Playwright's browsers (`npx playwright install`), unless
your environment already provides them. `@playwright/test` is pinned so that it
matches preinstalled browsers; change the version deliberately.

## Routes and pre-rendering

Routes are declared in `src/app/routes.tsx`, and each page module exports a
`Component`. `npm run build` writes an HTML file for every path returned by
`getPrerenderPaths()` in `src/app/paths.ts`.

To add a route, add it to `routes.tsx` with a title. If its URL is known at build
time, also add it to `paths.ts`.

Other URLs, currently including `/lesson/:lessonId`, get `dist/404.html`, which
renders the route in the browser. A static host must serve that file for unknown
paths. It answers with status 404 unless the host is set to return 200.

## Folder ownership

Each task in the plan edits only the folders it owns.

| Task     | Folder                         |
| -------- | ------------------------------ |
| 0.1      | root config, `src/app`         |
| 0.2      | `src/contracts`                |
| 0.3      | `src/audio`                    |
| 0.4      | `src/ui`                       |
| 1.1      | `src/lesson`                   |
| 1.2      | `src/progress`                 |
| 1.3      | `src/pages/learn`, `src/shell` |
| 1.4      | `src/pages/readiness`          |
| 1.5, 2.1 | `content/`                     |
| 1.6      | `src/events`                   |
| 2.2      | `assets/art`                   |
| 2.3      | `printables/`                  |
| 2.4      | `src/pages/printables`         |
| 2.5      | `src/pages/privacy`            |
| 2.6      | `audio-script/`                |
| 2.7      | `tools/audio`                  |

Until their tasks move them, the shell and placeholder pages live in `src/app`.
