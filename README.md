# Agentic Credit Risk Workbench — Frontend

React, TypeScript, Ant Design and Vite interface for multi-tenant pre-loan applications. The authoritative scope is [the revised brief](docs/product-brief.md).

The current desktop workbench provides policy uploads, application review, financial-source verification, policy and rule management, investigations, reports and operations views. It has no login integration. The retired organization-login client has been removed; its legacy API client remains blocked rather than sending unauthenticated protected requests.

Configure ignored `.env` with `VITE_API_BASE_URL=http://127.0.0.1:3001` and the workspace settings described below. The backend uses local PostgreSQL. No database credentials, AWS credentials or model API keys belong in Vite variables. Backend access checks remain independent of this UI cleanup.

```sh
npm ci
npm run dev
npm run check
npm run format:check
```

For historical monitoring-only regression use explicit `VITE_APPLICATION_MODE=legacy_demo` with a correspondingly configured synthetic backend. Previous immutable monitoring history is preserved; it is not relabeled as new applications.

This feature delivers the new application workspace and identity client. Policy onboarding/approval screens, document extraction/review, live four-agent execution, scored reports and authorized lending decisions remain to be implemented against the revised backend APIs. Unit fixtures are not hosted identity/model acceptance.

## Original uploads

The organization workspace includes policy uploads and per-application borrower documents, with role-aware controls, upload progress, retry-safe reservations and temporary downloads. Missing backend storage configuration disables upload controls. Stored originals are labeled unprocessed and unverified; uploading does not approve policies, run OCR or index documents. Cloud credentials belong only in backend configuration. Live S3 verification is pending user configuration.

## Current credit workbench UI

The default UI now provides a sign-in-free workbench with overview, policy uploads/source inspection and sourced Q&A, application creation/listing, preserved assessment selection, four independent agent cards and targeted retry, borrower-evidence viewing, metric snapshots, rule results, human review history/actions and report creation/download. The legacy monitoring UI remains behind its existing application-mode setting.

Without `VITE_WORKSPACE_ID`, the new workspace is a clearly labelled, read-only preview with sample records. It never fabricates completed investigations, scores or saved decisions. To select the existing backend workspace, configure that ID and `VITE_API_BASE_URL` (or the Vite proxy). There is no sign-in, organisation creation or tenant-selection screen in the new UI. The backend still requires its existing access controls: the unauthenticated client will surface actual access errors, not bypass them or pretend saves succeeded. Backend auth removal is outside this frontend change.

Typed services match the current upload contract: `type`, `attachments`, SHA-256 metadata, presigned S3 PUT and explicit completion. New API calls use object arguments and keep idempotency keys for retriable submissions. No credentials are sent to S3. Borrower uploads are unavailable in the current backend; the evidence screen states this explicitly. No manual chunk acceptance UI is included. Automatic quality-gated indexing still requires a separate backend change. Reports are printable HTML, not PDF.

The supplied Cohere-inspired design is adapted to a compact analyst application: white/stone surfaces, deep green/navy panels, near-black pill actions, restrained links and local font fallbacks. Proprietary fonts are not included. The user-supplied design guidance is kept locally and ignored.

Only lint, types, build and formatting are checked for this change. No test cases, integration tests, live API/provider requests or browser walkthrough were executed.

### Financial evidence verification UI

The evidence tab includes statement processing/retry, source-version/page selection, original-file access and a structured verification form. Signed normalized artifacts are checksum-checked and matched to the selected document before use. Exact numeric source values are selected from text/table cells; source IDs and references are attached automatically. Analysts explicitly classify figures and confirm the monthly period and verification notes. Credits are not automatically treated as income. Missing inputs remain missing, and old assessments retain their pinned metric snapshots. This UI supports current PDF bank-statement extraction only; it does not enable the backend's disabled borrower-upload feature. Static checks only; no API/provider calls or test execution.

### Policy version governance UI

Policy review opens from the selected policy table record. The drawer shows the original PDF, extracted metadata and provenance, flagged issues, indexing state, saved approval/applicability, version changes and audit history. A single review reason and original-source confirmation are shared by metadata correction and governance actions, without re-entry. Approval, correction requests, rejection and retirement use the selected version automatically; there is no second version picker or standalone approval form. Status comes from persisted backend records and is refreshed after successful actions. Shared-operator actions are explicitly unverified; this feature does not restore login or claim independent identity.

### Rule-set management UI

The policy page now supports structured candidate definitions, policy-source search and quote selection, exact ratio/paise thresholds, integer points, required criteria, review and activation. Analysts do not enter raw chunk IDs or JSON. Source quotes must match returned passages; total possible points are validated before submission. No candidate executes merely because it was created. The backend retains final authority over independent review, policy approval and activation. No retrieval-quality claim or live execution is made.

### Dedicated audit and operations UI

Review audit selects an application and preserved assessment, paginates review events, filters the loaded page and exposes recorded reasons, actor/time, warnings and metric/rule snapshot references. Deep links open the exact selected assessment, including records outside the latest assessment list, without substituting current metrics for missing historical snapshots. This is review-action history only; the backend does not yet expose a general audit-event feed.

Operations shows database/queue dependency status and a bounded sample of failed/active/waiting/delayed jobs. Unknown status stays unknown. Counts are clearly labelled as samples, and payloads/credentials are not displayed. Retry navigation points back to domain screens rather than mutating the queue directly. No live calls or operational acceptance were executed.

Integration settings belong in backend/.env: Cohere API key plus explicit embedding model/profile/dimensions, AWS region and private bucket with an AWS profile/IAM role (or runtime IAM credentials), explicit Bedrock model IDs, and enabled provider flags. PostgreSQL and Redis connection URLs must be configured. Do not place provider keys, AWS secrets or bearer tokens in VITE_ variables. Existing backend authentication, automatic indexing, policy-state reads and disabled borrower uploads remain backend integration gaps, not completed frontend changes.

## Local API workspace

With backend `LOCAL_WORKSPACE_ENABLED=true`, leave `VITE_WORKSPACE_ID` empty. The service resolves the server-managed workspace from `/api/workbench/workspace` and shares it across all API paths. Failed resolution is retried on the next request; it never falls back to sample records. Set `VITE_WORKBENCH_PREVIEW=true` explicitly for the read-only UI preview. The normal default now uses real APIs.

The desktop UI makes no login/token requests. Existing JWT requirements outside backend local mode remain; missing access returns an error. API and provider integration have not been exercised; only static checks run.

## Policy processing progress

Policy processing uses the backend's persisted status and native server-sent events. `GET .../documents/:documentId/status` supplies the initial PostgreSQL snapshot, so refresh, reconnect and reopening the drawer recover the latest stage. The drawer opens automatically after a successful upload.

`EventSource` connects to `GET .../documents/:documentId/events` and consumes `document.progress`, `document.completed`, `document.failed` and `document.review_required`. Events update the stage timeline and invalidate policy, metadata, extraction and indexing caches; the normal policy-list polling has been removed. If the event stream is unavailable, the UI shows the saved snapshot and a manual refresh action rather than polling. Native reconnects fetch a fresh status snapshot; the backend does not provide event replay. Indexing-run polling remains bounded and is separate from document processing. Indexing is technical processing, not policy approval. No upload, worker or provider calls were exercised.

## AWS Amplify Hosting

GitHub Actions validates pull requests targeting `main`, pushes to `main` and manual runs. AWS Amplify Hosting deploys `main` through its native GitHub connection and independently runs formatting, application checks and the production build using root `amplify.yml`.

Use the Amazon Linux 2023 build image, Node.js 24, npm 11 and the `dist` artifact directory. Configure `VITE_WORKBENCH_PREVIEW=true` in Amplify for the initial read-only preview. Live mode needs a hosted HTTPS backend with an appropriate access setup; the current localhost-only backend is not reachable from the deployed frontend.

See [Frontend deployment](docs/frontend-deployment.md) for console settings, branch protection, routing, troubleshooting and migration status. GitHub no longer authenticates to AWS or uploads frontend artifacts. Private document storage and Textract integrations remain in the backend.

## Automated GitHub releases

`.github/workflows/release.yml` uses Google's Release Please action v5.0.2, pinned to its verified commit. Each push to `main` creates or updates one release PR targeting `main` when releasable changes exist. Merging that PR publishes the matching Git tag and GitHub Release with release notes. It updates `CHANGELOG.md`, `package.json`, `package-lock.json` (including its root package version) and `.release-please-manifest.json` together. No npm package is published; this frontend remains private.

The repository was inspected on 13 December 2026: the package and lockfile both contain `0.1.0`, and the remote has no Git tags or GitHub Releases. The manifest starts empty because there is no previous release. `initial-version: 1.0.0` selects the first release, not a permanent version override. Release Please will propose `v1.0.0` in its first release PR containing releasable commits. Package versions stay unchanged until that PR is merged. Existing feature history is included; no bootstrap SHA hides it. The first generated PR creates the changelog rather than this setup fabricating historical releases.

Subsequent releases use the default Conventional Commits policy:

| Commit                   | Example                                                                                                   | Change after 1.0.0      |
| ------------------------ | --------------------------------------------------------------------------------------------------------- | ----------------------- |
| `fix:`                   | `fix(upload): show failed uploads correctly`                                                              | `1.0.1`                 |
| `feat:`                  | `feat(policy): add source page navigation`                                                                | `1.1.0`                 |
| Breaking change          | `feat!: replace the assessment response contract`                                                         | `2.0.0`                 |
| Breaking footer          | `fix(api): revise fields`, followed by a blank line and `BREAKING CHANGE: remove the old response fields` | `2.0.0`                 |
| Non-breaking maintenance | `docs:`, `chore:`, `ci:`, `refactor:`, `test:`                                                            | No release on their own |

The highest applicable bump wins when multiple changes accumulate. A breaking-change marker takes precedence over a maintenance prefix. Keep Conventional Commit messages in history when merging task branches into `dev` and promoting `dev` into `main`. `Task: ...` PR titles remain fine for merge commits that preserve the original commits. If squash merging, edit the final squash message to a Conventional Commit and preserve any breaking footer; otherwise release changes can disappear from the generated notes. Ordinary release PR titles/bodies and Release Please labels are machine-managed: keep their version and metadata intact.

### Creating and approving a release

1. Merge feature work into `dev` through normal feature PRs, then promote `dev` to `main` through a reviewed PR. CI validates the production promotion; the release workflow does not replace it.
2. The **Release** workflow on `main` opens or updates the release PR. Review its version, changelog, package/lockfile synchronization and diff. Do not manually create competing tags or release PRs for that version.
3. Run **Frontend CI** manually on the release PR's head branch, using the exact branch shown by GitHub. In Actions → Frontend CI → Run workflow, select that branch. Alternatively:

   ```sh
   gh workflow run ci.yml --ref RELEASE_PR_HEAD_BRANCH
   ```

   Replace `RELEASE_PR_HEAD_BRANCH` with the bot branch; do not select `main`. Verify the resulting **Frontend Checks** run's head SHA equals the release PR's current head. Repeat if Release Please updates the PR or if branch protection requires updating it. Do not bypass required checks.

4. Approve and merge the release PR as a human after the required checks and reviews pass. The resulting human-triggered push to `main` runs Release Please, which creates `vX.Y.Z` and the GitHub Release. There is no auto-merge or direct push to `main`.
5. Check the Release workflow, tag, release notes and Amplify deployment separately. Bring the release version/changelog/manifest back into `dev` with a normal `main` → `dev` synchronization PR before the next production promotion; preserve the released files when resolving conflicts.

### Required GitHub settings

- Settings → Actions → General → Workflow permissions: enable **Allow GitHub Actions to create and approve pull requests**. The API inspection currently reports this setting disabled (`can_approve_pull_request_reviews=false`). The workflow does not approve PRs; the checkbox is also needed for their creation. An organization policy may prevent changing it.
- Keep the default token permissions read-only. The release job requests `contents: write` for tags/releases, `pull-requests: write` for release PRs and `issues: write` for release labels. No PAT, AWS credential, GitHub App secret or new repository secret is required; `GITHUB_TOKEN` is built in.
- Protect `main`: require PRs, human reviews and the existing **Frontend Checks** check. Keep normal restrictions against force pushes/deletion. Ensure repository/organization action policies permit the official `googleapis/release-please-action` at the configured SHA. Tag rules protecting `v*` must permit the release job's legitimate tag creation; do not grant a blanket branch-protection bypass.

GitHub normally suppresses automatic workflow runs for PRs/tags/releases created using `GITHUB_TOKEN`. Consequently, the bot's initial PR and later updates will not start the existing `pull_request` CI automatically. Its manual `workflow_dispatch` event is supported with the built-in token restrictions; a human dispatches CI for the exact release branch as above. This is the explicit approval step needed to keep required CI and avoid another credential. Tag/release-triggered workflows will not automatically run either. Do not remove branch protection to work around this limitation.

### Failed runs, retries and duplicate prevention

Check the **Release** workflow logs first. A 403 creating a PR normally means the Actions PR setting or an organization policy is blocking it. Missing release/tag permissions can also come from repository rules. Fix the cause and rerun the failed job, or dispatch **Release** on `main`. Manual dispatch is guarded to `main`; other branches do no release work.

Runs are serialized with cancellation disabled. Release Please reconciles its existing release PR, manifest, labels and published releases rather than assigning another version on every retry. Preserve its `autorelease: pending`/`autorelease: tagged` labels. Do not delete or move published tags, reset the manifest, pin a permanent `release-as`, or create a second release manually as a recovery shortcut. If a run partially succeeds, compare its intended tag, commit and GitHub Release before retrying. If labels or versions were edited, restore them to the actual release state before rerunning. Repository rules can still cause failures; serialization does not justify overwriting existing releases.

The release PR contains maintenance metadata, so its merge does not itself request another release. Bot-created resources do not recursively trigger release workflows, and the workflow listens only to `main` pushes/manual dispatch, not release/tag events. A rerun can legitimately propose another release when new feature/fix commits have landed since the last release.

### Relationship to Amplify

`ci.yml` remains responsible for validation, and the unchanged `amplify.yml` remains responsible for deployment through Amplify's native GitHub connection. Every merge to `main` can deploy, including ordinary feature promotions and release metadata PRs. A GitHub Release records a version; it does not trigger, gate or prove an Amplify deployment. Amplify still performs its own checks and build. No deployment workflow or webhook is added here.

If Amplify fails but GitHub release publication succeeds, fix or retry Amplify separately; do not recreate the release or move its tag. Conversely, a successful deployment does not prove GitHub release creation succeeded.

### Verification status

Local formatting, lint, TypeScript and production build checks passed. The release config passed validation against the official JSON schema, and workflow triggers, permissions, action pin and concurrency were checked. Package/lock versions remain synchronized at `0.1.0`; existing CI and Amplify files are unchanged. No new dependencies or tests were added. Automatic release PR generation, real semantic bumps, generated changelog/package updates, tag/Release publication, required-check association on a manually dispatched bot branch and unchanged hosted Amplify deployment still require verification after this configuration reaches `main`. No release, tag or PR has been published by the local validation.

References: [Release Please action](https://github.com/googleapis/release-please-action), [manifest configuration](https://github.com/googleapis/release-please/blob/main/docs/manifest-releaser.md), [GitHub workflow triggering restrictions](https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-when-your-workflow-runs/triggering-a-workflow).

## Upload-first policy onboarding

Upload a PDF without entering a title, reference, version or loan product first. The backend generates technical identifiers, verifies the upload and queues extraction. Open the uploaded document to see metadata status, extracted values and page-level quotes. Only missing, conflicting or low-confidence fields are editable in the metadata review panel. Source-quality warnings remain visible, and original extraction evidence is retained after corrections.

Metadata confirmation is separate from policy approval and executable-rule review. Approval dates are prefilled from accepted metadata. Development shared-operator confirmation is explicitly unverified; production independent-review requirements remain a backend concern. The metadata retry/resume action uses saved source artifacts and does not re-upload the PDF or rerun Textract.

This UI requires the backend upload-first onboarding migration and APIs (`/documents/:id/metadata`, `/metadata/retry`, `/metadata/review`). Deploy the backend before this frontend. Existing metadata-bearing documents remain visible. Real new-flow S3/Textract/model acceptance remains a separate verification step.

### Policy review and sourced questions

The table focuses on title, version, loan product, effective date, processing/indexing, approval/applicability and contextual actions. Review and approval are consolidated in the selected record's drawer. Accepted metadata prepopulates dates; flagged or explicitly requested corrections preserve original source evidence. Source approval remains separate from executable-rule activation. Failed-stage retry actions reuse saved OCR and chunk artifacts where available.

The default question form asks only for a declared loan product and a question. Advanced filters expose an optional exact policy version and historical date; otherwise the backend resolves applicable approved versions using its current Indian business date. Declared multi-product policies appear under each product. Answers show policy title/version, clause, page range and original-document access. No applicable evidence produces an explicit empty-evidence message. Generated interpretations still need source review; no retrieval accuracy is claimed.

Requires the backend consolidated-governance feature and its four forward migrations. The signed PDF viewer uses the verified inline-download API; ordinary file downloads retain attachment behavior. Frontend regressions check persisted review/history and the simple question contract. Live AWS/provider acceptance and deployment are separate.

### Frontend service convention

Services expose named factories. Read methods return TanStack Query options, so screens import a factory, destructure its methods and call `useQuery(getApplications({ after }))`. Query keys live in `src/constants/queryKeys.ts` and include record IDs, filters and pagination. Shared polling and signed-source cache settings stay in the service. Writes, uploads and policy questions remain explicit mutations; cache-aware legacy mutation options accept a QueryClient. Signed downloads use `fetchQuery` on demand with zero stale/cache time.

The shared Axios interceptor uses the existing API base URL, recognizes both nested and flat backend error messages through `ApiErrorModel`/serializr, preserves aborts, and retries only GET/HEAD requests for supported transient failures. Retries are limited to two with a five-second delay cap, including `Retry-After`; service queries disable their own retry loop. POST/PUT operations are not automatically retried. Optional bearer tokens remain in memory and are attached only to the API origin; this adds no sign-in flow. Presigned S3 requests use a separate Axios instance without API authorization headers.

API routes live in `src/constants/apiRoutes.ts`. The shared Axios client combines `VITE_API_BASE_URL` (the backend origin) with `VITE_API_VERSION` (defaults to `api`, matching the current backend). Service methods use route constants and `generatePath` for identifiers. Health requests use the backend origin because `/health` is outside `/api`. Set the version at build time only when the backend serves that prefix.
