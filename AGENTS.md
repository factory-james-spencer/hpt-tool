# Agent guide

## Purpose and layout

This is the CMS Hospital Price Transparency static tool site. Files are validated
in the browser with `@cmsgov/hpt-validator`. CI deploys the site to GitHub Pages
from main.

The site is a multi-page Vite app with four HTML entry points, all registered in
`build.rollupOptions.input` in `vite.config.js`:

| HTML entry point              | Bootstrap file             | Page                             |
| ----------------------------- | -------------------------- | -------------------------------- |
| `index.html`                  | `src/index.jsx`            | `src/pages/home.jsx`             |
| `online-validator/index.html` | `src/online-validator.jsx` | `src/pages/online-validator.jsx` |
| `filename-wizard/index.html`  | `src/wizard.jsx`           | `src/pages/wizard.jsx`           |
| `txt-generator/index.html`    | `src/txt-generator.jsx`    | `src/pages/txt-generator.jsx`    |

Shared components live in `src/components/`, the layout in `src/layouts/`, and
helpers in `src/utils.js`. Vitest unit tests live in `tests/`; the test config in
`vite.config.js` uses `root: "./tests"` and jsdom. Playwright end-to-end tests live
in `e2e/`, with fixtures in `e2e/fixtures/`.

## Setup and commands

Use Node 22.x, the version in `.github/workflows/ci.yml`. Local development and
browser QA need no environment variables or authentication.

Run commands from the repository root.

| Task         | Command                | Notes                                          |
| ------------ | ---------------------- | ---------------------------------------------- |
| Install      | `npm ci`               | Uses the committed lockfile                    |
| Start        | `npm start`            | Serves http://localhost:5173                   |
| Build        | `npm run build`        | Writes `dist/` with the base path `/hpt-tool/` |
| Preview      | `npm run serve`        | Serves http://localhost:4173/hpt-tool/         |
| Lint         | `npm run lint`         | Checks source files                            |
| Format check | `npm run prettier`     | Checks source formatting                       |
| Lint fixes   | `npm run lint:fix`     | Only touches `src/`                            |
| Format fixes | `npm run prettier:fix` | Only touches `src/`                            |

### Unit tests

```sh
npx vitest list
npx vitest run
npx vitest run online-validator
```

These commands list tests without running them, run all unit tests once, and run
the online-validator test file once, respectively. The `test` npm script starts
Vitest in watch mode (`npm test`) and does not exit on its own; use the bounded commands above
for validation.

### End-to-end tests

Install Chromium before the first run:

```sh
npx playwright install chromium
```

CI adds `--with-deps` to install browser system dependencies.

```sh
npx playwright test --list
npx playwright test e2e/smoke.spec.js -g "passes validation"
npx playwright test
```

These commands list tests, run the focused valid-file smoke test, and run the full
end-to-end suite. Playwright starts its own Vite server on port 5174. Outside CI,
it reuses a server already running there.

## Manual browser QA

No login is required.

1. Run `npm start` and open http://localhost:5173/online-validator/.
2. Leave "Data Dictionary v3.0" selected.
3. Upload `e2e/fixtures/v3-sample-valid.json`. Expect "No errors found in file"
   and a "Download results as spreadsheet" link.
4. Clear the `cms-hpt-validation-results` key in sessionStorage and reload, or
   open the validator in a fresh tab, before the next run. Results persist in
   sessionStorage.
5. Upload `e2e/fixtures/v3-alerts-with-errors.json` with v3.0 selected. Expect
   "There is 1 error found in the file", three alerts, and results tables. Files
   with multiple errors use "There are N errors found in the file" instead.

## Conventions

- Prettier uses no semicolons, double quotes, 2-space indentation, ES5 trailing
  commas, and LF line endings.
- Shared components use PascalCase `.jsx` filenames and default exports. Some
  also have named exports. Declare component props with PropTypes.
- Pages and bootstrap files use lowercase kebab-case names.
- Name unit tests `*.test.js` and end-to-end tests `*.spec.js`.
- A new page needs an HTML entry, a bootstrap file, and a
  `build.rollupOptions.input` entry in `vite.config.js`.
- Follow `.github/PULL_REQUEST_TEMPLATE.md` for PRs. Include the AI-disclosure
  line required by [CONTRIBUTING.md](CONTRIBUTING.md) when applicable:
  "This pull request includes AI-generated code."

## Validate without overwriting user work

Before finishing, run lint, the Prettier check, the one-shot unit suite, and the
relevant Playwright test using the commands above. For Markdown changes, also run:

```sh
npx prettier --check AGENTS.md CONTRIBUTING.md README.md
```

Use the `prettier:fix` and `lint:fix` scripts for source fixes; both are scoped to
`src/`. Avoid the `format` npm script: its unquoted glob reaches beyond `src/`.
Review the diff after running any fixer.

Do not commit `dist/`, `test-results/`, `playwright-report/`, or `ci-logs/`.
Do not reset, clean, or revert uncommitted or untracked changes you did not make.
