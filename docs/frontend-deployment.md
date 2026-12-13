# Frontend deployment

## Architecture

`Pull request to main → GitHub CI → merge → Amplify GitHub integration → independent validation/build → Amplify HTTPS hosting`

Repository: `nsunny2772/credit-risk-management-frontend`. Production branch: `main`. The AWS console connection is reported as already configured; it has not been inspected or exercised during this migration. No GitHub deployment action, webhook, AWS CLI trigger or Amplify SDK is needed.

This hosts the static React/Vite frontend only. The API, worker, PostgreSQL, Redis, private document S3 storage, Textract and Bedrock remain separate backend services. No AWS resources are deleted or provisioned by these changes.

## GitHub Actions

`.github/workflows/ci.yml` contains one workflow, **Frontend CI**, with the **Frontend Checks** job. It runs for pull requests targeting `main`, pushes to `main`, and manual dispatch. PRs targeting `dev` are outside this workflow's trigger configuration as explicitly requested for this migration; do not require this check on `dev` without adding that trigger.

The reviewed workflow uses checkout/setup-node v7, npm dependency caching and cancellation of superseded runs for the same ref. Permissions are `contents: read`; no OIDC permission or deployment environment is used. Node.js 24 and npm 11 match `package.json` and the lockfile. Validation runs:

```sh
npm ci --no-audit --no-fund
npm run format:check
npm run check
npm run build
```

`npm run check` already includes lint, type checking, existing tests and a build. The explicit final build is retained to match the release requirements. Any failed step blocks a successful CI result. No application dependencies or lockfile changes are needed.

### Main branch protection

In GitHub Settings → Rules → Rulesets (or Branches → branch protection), protect `main`:

- Require a pull request before merging.
- Require **Frontend Checks**, supplied by GitHub Actions, to succeed. Select the actual check after the updated workflow first runs on a PR to `main`.
- Require the branch to be up to date before merging.
- Block force pushes and branch deletion; avoid bypassing required checks.

Select the job check **Frontend Checks**, not the removed **deploy frontend** job. A successful CI check does not prove deployment succeeded. A merged commit still passes Amplify's own checks before publication.

## Amplify console setup

1. Use **Amplify Hosting**, connected to the existing GitHub repository and `main`. Keep automatic builds enabled for `main` and verify the GitHub app has access to this private repository. This is a standalone repository; no monorepo app root is required.
2. Under Hosting → Build settings, select the managed **Amazon Linux 2023 (AL2023)** image. AWS documents Node.js 24 and `nvm use` support for this image. The build specification installs and selects Node.js 24 with `nvm`, then installs npm 11. Do not use the old Amazon Linux 2 image.
3. Use the repository-root `amplify.yml` as the build specification. Remove any conflicting old console build override. There is no Amplify backend build phase.
4. Configure the following production branch environment variables. Save and rebuild when they change; Vite embeds them at build time.
5. Configure the SPA rewrite below. Confirm the managed HTTPS domain once the deployment succeeds. Custom-domain setup is optional and separate.

| Variable                 | Initial preview | Live API mode                                                                                 |
| ------------------------ | --------------- | --------------------------------------------------------------------------------------------- |
| `VITE_WORKBENCH_PREVIEW` | `true`          | `false`                                                                                       |
| `VITE_API_BASE_URL`      | Leave unset     | Hosted HTTPS backend origin, without `/api/underwriting`                                      |
| `VITE_WORKSPACE_ID`      | Leave unset     | Optional existing backend workspace UUID; if unset, the API must support workspace resolution |

The frontend environment behavior is unchanged. Local development still uses `.env`/the Vite proxy. `API_PROXY_TARGET` controls only the Vite development server; Amplify does not run that proxy. A deployed preview does not exercise uploads, OCR, embeddings or agents. The current backend's automatic no-login workspace is loopback-only and cannot be used as a public backend unchanged.

Every `VITE_` value is public browser configuration. Never put AWS keys, database/Redis credentials, auth secrets, model keys or signed download URLs here. Static hosting needs no frontend AWS SDK or application IAM credentials.

## Amplify build specification

`amplify.yml` runs the same validation independently. Amplify does not wait for GitHub Actions. A failed check stops that deployment.

Vite has no `build.outDir` override, so its production output is `dist`. Only `dist/**/*` is published. The project-relative `.npm/**/*` cache stores npm downloads; `npm ci` still installs from the committed lockfile every time. Do not cache `dist` or rely on restored `node_modules`. `.npm/` is ignored by Git. The AL2023 runner behavior still requires verification in an actual Amplify build.

## SPA routing

The application uses React Router browser routes: `/`, `/policies`, `/applications`, `/applications/:applicationId`, `/review`, `/audit` and `/operations`. These routes need the same `index.html` when opened directly or refreshed.

In Amplify Hosting → Rewrites and redirects, add this **200 rewrite**, preserving any intentional existing domain redirects above it. Replace any broad catch-all SPA rule with this extensionless-path rule:

```json
[
  {
    "source": "</^[^.]+$/>",
    "target": "/index.html",
    "status": "200",
    "condition": null
  }
]
```

Current application paths and UUIDs contain no dots. This deliberately matches only extensionless paths; `.js`, `.css`, image/font files and source maps are not rewritten, including missing files. Do not add a `/<*> → /index.html` fallback that turns missing assets into HTML. Revisit this rule if future application paths contain dots. This console rule is documented, not automatically applied by `amplify.yml`.

After deployment, verify `/applications` and an existing application's deep link by navigating directly and refreshing. Confirm a generated `/assets/*.js` response is JavaScript and `/assets/missing.js` and `/assets/missing.css` return not-found responses rather than `index.html`. These hosted checks have not run.

## Monitoring and troubleshooting

Open Amplify → application → `main` → latest deployment. Confirm its commit SHA matches the intended GitHub merge, then inspect dependency installation, checks, build and deployment logs. Confirm the managed HTTPS endpoint shows the correct version.

- No automatic build: check the connected branch, automatic-build setting and GitHub app repository access. Do not add another deployment trigger.
- Node/npm mismatch: use AL2023 and verify Node 24/npm 11 in the build logs; check for console overrides.
- Install/cache failure: inspect the lockfile error; clear the Amplify build cache and redeploy if necessary, rather than changing `npm ci` to an unlocked install.
- Validation failure: fix the reported check through a PR; do not disable checks in Amplify.
- Missing artifacts: confirm a successful Vite build and `dist` output.
- Blank page or nested-route failure: inspect asset responses and the rewrite rule. Do not route missing assets to HTML.
- Preview shown unexpectedly: inspect the branch's `VITE_WORKBENCH_PREVIEW` and rebuild.
- API errors: confirm a reachable HTTPS backend, backend access configuration and CORS for the exact Amplify origin. Localhost points to the visitor's computer.

### Manual redeployment and rollback

To retry a chosen version, open its deployment in Amplify and choose **Redeploy this version**. Confirm the selected commit SHA and current environment values before starting. This is a console action; no GitHub workflow deployment trigger is required.

To roll back, select a previously successful `main` deployment and use its redeploy action, then verify the served version and routing. This re-executes the build with current settings; it is not a promise of an instant, byte-identical artifact rollback. If the console does not offer the historical action, revert the offending changes through a new PR to `main` and let native deployment rebuild the corrected branch. Record the restored SHA. A subsequent merge can replace the rollback. No rollback has been exercised.

## Legacy cleanup

The frontend workflow no longer contains OIDC authentication, S3 asset sync, cache-control flags, CloudFront invalidation or the `frontend-production` GitHub environment reference. The old README deployment instructions are replaced. There are no tracked frontend deployment scripts or infrastructure templates to remove.

After Amplify has successfully deployed and its automatic rebuild is verified, the repository owner can remove these now-unused GitHub settings after checking no other workflow uses them:

- Repository variable `FRONTEND_DEPLOY_ENABLED`.
- Frontend-only `FRONTEND_AWS_ROLE_ARN`, `FRONTEND_S3_BUCKET`, `FRONTEND_CLOUDFRONT_DISTRIBUTION_ID` and the old `frontend-production` environment.
- Frontend deployment copies of `AWS_REGION` and `VITE_*` variables after transferring the needed public settings to Amplify.

The frontend-only IAM deployment role can be retired after confirming it has no other consumers. Do not remove an account-wide GitHub OIDC provider used by other applications. Existing frontend hosting resources may be reviewed separately after migration; no actual AWS or GitHub resources/settings are changed here. Backend document buckets, storage credentials, Textract and Bedrock permissions must remain.

## Migration checklist

- [x] Existing workflow, package manifest/lockfile, Vite output, env usage and browser routing inspected.
- [x] Existing workflow changed to CI only with main PR/push/manual triggers, Node 24 and dependency caching.
- [x] S3 upload, CloudFront invalidation, OIDC and frontend deployment environment removed from the workflow.
- [x] Root Amplify build specification added with Node 24/npm 11, deterministic install, independent checks and `dist` output.
- [x] Dependency-download caching configured.
- [x] Existing frontend environment behavior preserved.
- [x] SPA rewrite, automatic deployment and main branch protection documented.
- [x] Deployment operations and legacy cleanup documented.
- [x] Local formatting checks passed.
- [x] Local application checks passed.
- [x] Local production build passed.
- [ ] AL2023 Amplify build and actual deployment verified.
- [ ] Native automatic deployment after a merge into `main` verified.

## Local verification

On 13 December 2026, with Node.js 24.22.2 and npm 11.19.1: `npm ci`, `npm run format:check`, `npm run check` (lint, types, 52 existing tests across 15 files, build), and the explicit `npm run build` all passed. YAML structure, embedded shell syntax and `git diff --check` passed. The test runner reported existing Vite configuration and jsdom pseudo-element warnings; no tests failed. Package manifests and lockfile are unchanged. No new tests, AWS calls, console changes, commits, pushes, PRs or deployments were performed.

## References

- [Amplify Hosting build specification](https://docs.aws.amazon.com/amplify/hosting/userguide/yml-specification-syntax.html)
- [AL2023 and Node.js support](https://docs.aws.amazon.com/amplify/hosting/userguide/troubleshooting-general.html)
- [SPA rewrites](https://docs.aws.amazon.com/amplify/hosting/userguide/redirect-rewrite-examples.html)
- [Console redeployment](https://docs.aws.amazon.com/amplify/hosting/userguide/custom-build-instance.html)
