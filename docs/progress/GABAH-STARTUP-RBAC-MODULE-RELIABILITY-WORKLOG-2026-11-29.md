# GABAH — Startup, Module Loading, and RBAC Session Reliability Worklog

**Tanggal:** 29 November 2026  
**Base:** `main`  
**Branch:** `fix/startup-rbac-module-reliability-2026-11-29`  
**PR:** #368 (draft)  
**Status:** Implemented on branch; exact-head CI running; browser UAT not run.

## Temuan

1. A request to `GET /api/modules` could remain pending indefinitely because the API client had no timeout for this request. The app waits for verified module status before rendering module navigation, so a stalled request could leave the user at “Memuat status modul…” forever.
2. Dynamic RBAC permission/scope changes refreshed the server policy cache but did not invalidate active sessions for users assigned to the changed role. The browser's effective permission snapshot could therefore become stale relative to backend policy.
3. Authenticated API 401 responses needed one consistent client-side path to clear identity and role-scoped data and return to login.

## Changes

- Add a 12-second AbortController timeout to `gabahApi.getModules()`; clear the timer in `finally` and return an actionable timeout message.
- Preserve the existing fail-closed module status state and retry path; a timeout never activates modules or grants access.
- In role permission/scope update transactions, detect actual changes and collect affected user IDs. After commit, revoke affected sessions (excluding the acting Superadmin), refresh RBAC policy, and return an affected-user count.
- Administration UI explains that affected employees must sign in again.
- Authenticated API 401 dispatches a session-expired event; the app clears role-scoped collections and transient state and returns to login.
- Add CI regression scripts for module timeout and role-session refresh; update effective-permission UI source matcher for the explicit session-expiry reset during restore.

## Files changed

- `server.ts`
- `src/App.tsx`
- `src/services/gabahApi.ts`
- `src/components/modals/AdministrationModal.tsx`
- `package.json`
- `.github/workflows/ci.yml`
- `scripts/effective-permission-ui-verify.mjs`
- `scripts/module-status-timeout-verify.mjs`
- `scripts/rbac-role-change-session-refresh-verify.mjs`

## Validation

- Source changes and regression scripts are on clean branch from current main.
- Exact-head GitHub Actions run: pending; only record the final result after run completion.
- Browser UAT: NOT RUN.
- Docker local run against a fresh PostgreSQL 17 database: NOT RUN in this work session.
- No production database, production user/session data, schema migration, or permission assignment was changed.

## Required browser UAT

1. Assign two test users to a custom Dynamic RBAC role; change its permissions and scopes. Confirm affected sessions must log in again, acting Superadmin remains signed in, and no-op save does not revoke sessions.
2. Stall `GET /api/modules` for more than 12 seconds. Confirm an actionable error and retry appear, with no menus rendered from unverified status. Restore endpoint and retry.
3. Force an authenticated API 401. Confirm app clears user identity, role-scoped data, and transient modal state and returns to login.
4. Verify unaffected users and unrelated sessions remain operational.

## Safety and limitations

- Session revocation applies to the current in-memory application process only. It does not claim distributed revocation across multiple app replicas. A scaled deployment requires a shared session/revocation store.
- Module timeout is a reliability behavior only; it does not grant module access.
- PR #368 remains draft until exact-head CI is green and code review is complete. No merge/deployment performed.


## Follow-up — authoritative collection loading (29 November 2026)

### Core defect found

The portal treated every failed collection request as a successful empty list (`.catch(() => [])`). This hid network/5xx failures and made a partially unavailable backend look like a valid empty business dataset. Three collections (maintenance, vendors, knowledge base) also retained frontend mock/demo records when the backend correctly returned an empty array. That could display stale/demo records as if they were authoritative company data.

### Fix applied

- Replaced blanket per-request `catch(() => [])` with `Promise.allSettled` and independent handling per collection.
- A successful empty response now clears old state, including maintenance, vendors and knowledge base.
- HTTP 403 clears that collection for the current persona so data from a previous identity cannot remain visible.
- HTTP 401 invalidates the whole authenticated view before any other collection response is committed.
- Network/5xx/invalid response keeps the last known good collection and displays a persistent warning with a retry action; it is no longer represented as an empty dataset.
- Removed frontend mock-data initialization for maintenance, vendors and knowledge base. Those collections start empty until the backend supplies authoritative records.
- Added `scripts/authoritative-data-loading-verify.mjs`, npm script and CI step.

### Validation state

- Package JSON parsed successfully after adding the test script.
- Exact-head CI for current branch head is running; do not claim pass until completed.
- Browser UAT and Docker/PostgreSQL runtime tests remain NOT RUN.


### Additional core protection — bounded API requests

- The common `gabahApi.request()` path now applies a 15-second AbortController timeout to standard API calls, covering response parsing as well as the fetch.
- Existing caller-supplied AbortSignals are preserved; the module registry retains its stricter 12-second timeout.
- Timeout errors carry `code=REQUEST_TIMEOUT` and `status=0` so the collection loader can report the affected source rather than hanging forever.
- The regression script now checks timeout, signal preservation and timer cleanup.


### CI correction — effective permission UI regression (29 November 2026)

- Exact-head CI failed at `test:effective-permission-ui` because the regression script still required the removed `gabahApi.getUsers().catch(recoverDataRequestFailure)` implementation.
- Updated the assertion to verify the current `Promise.allSettled` collection loader and that any 401 is detected and propagated before collection state is committed.
- Fix commit: `f8dfe35db8bda30d1c4ada9ad2b6791bfcce0547`.
- A new exact-head CI run is required; previous run is failed and cannot validate this correction.

- Follow-up review found one additional stale assertion for the deleted `recoverDataRequestFailure` helper in the same test file; removed it in `964d5397bfb19733016cda7122b8b6b154b4c34f` before treating the regression as corrected.
