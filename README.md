# Credit Risk Workbench — Frontend

React, TypeScript, Ant Design and Vite interface for the single-workspace legacy borrower and policy monitoring workbench. The app runs without login or workspace selection.

Requires Node.js 24 and npm 11.

## Local development

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:5173. Start the backend separately on `http://127.0.0.1:3001`. Vite proxies `/health` and `/api` to that target. Configure an ignored `.env` if the API runs elsewhere:

```sh
VITE_API_BASE_URL=
VITE_API_VERSION=api
API_PROXY_TARGET=http://127.0.0.1:3001
```

`VITE_API_BASE_URL` and `VITE_API_VERSION` are public browser settings; the backend origin is combined with the API version (default `api`). Never place credentials or secrets in Vite variables.

## Features

- Portfolio overview and review queue
- Borrower workspace with assessments, evidence, statement requests, and source inspection
- Repayment and cash-flow investigations with cited findings, progress, and targeted retries
- Statement source uploads (PNG, stored as-is) and analyst-verified statement records
- Policies with sourced passages and configuration status
- Audit and review activity with historical snapshots

Routes: `/`, `/borrowers/:borrowerId`, `/review-queue`, `/audit`, and `/policies`.

## Checks

```sh
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build
```

`npm run check` runs lint, typecheck, tests, and the production build. See [legacy monitoring](docs/legacy-monitoring.md), [investigation contract](docs/investigation-contract.md), and [frontend deployment](docs/frontend-deployment.md).

## GitHub releases

`.github/workflows/release.yml` uses Release Please to open release PRs targeting `main` and publish matching tags and GitHub Releases when those PRs are merged. Package versions stay aligned with `package-lock.json` and `.release-please-manifest.json`. No npm package is published.
