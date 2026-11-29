# GABAH RBAC Role Policy Session Refresh Worklog

**Tanggal:** 28 November 2026  
**Repository:** `inieki-lab/gabah-gas`  
**Base:** `main`  
**Branch:** `fix/rbac-role-change-session-refresh-2026-11-28`  
**Status:** IMPLEMENTED — exact-head CI pending; browser UAT pending.

## Temuan terkonfirmasi

- Dynamic RBAC role permission updates run through `PUT /api/admin/rbac/roles/:id/permissions` and refresh the server-side policy cache.
- Role scope updates run through `PUT /api/admin/rbac/roles/:id/scopes` and refresh the server-side policy cache.
- Unlike per-user role assignment, both role-level update routes did not revoke sessions for users assigned to the changed role.
- The frontend `currentUser.permission_keys` and role labels are a login-time snapshot. Therefore an already-open browser could continue showing stale Sidebar menus after Superadmin changed a role's permissions or scopes, while backend policy had already changed. This can produce visible menu items whose actions now return 403, or hide newly granted menus until the next login/reload.
- User assignment route already revokes the target user's sessions; role permission/scope changes needed equivalent invalidation for all users assigned to that role.

## Perbaikan

- Before mutating role permissions or scopes, collect the distinct user IDs assigned to that role inside the same PostgreSQL transaction.
- After the transaction commits, revoke sessions for all affected users except the acting Superadmin.
- Refresh the server RBAC policy cache after invalidation.
- Return only an affected-user count (not user IDs) to the caller.
- Administration UI now informs the Superadmin that affected employees must log in again so Sidebar/menu and effective access snapshots are refreshed.
- Add source regression test, npm script, and CI step for both permission and scope routes.

## File berubah

- `server.ts`
- `src/components/modals/AdministrationModal.tsx`
- `scripts/rbac-role-change-session-refresh-verify.mjs`
- `package.json`
- `.github/workflows/ci.yml`
- Dokumen worklog ini.

## Validation

- Source inspection of role permission route, role scope route, user role assignment route, and Admin UI save handlers: DONE.
- Regression contract added for affected-user lookup, session revocation, Superadmin exclusion, affected count response, and user-facing re-login notice.
- Local test, TypeScript/build, PostgreSQL integration, exact-head CI, and browser UAT: pending/not run.
- UAT wajib: assign test users to a custom role; open a browser session for each; change role permission and role scope; verify old sessions are invalidated and affected users must log in again; verify new Sidebar and API 200/403 behavior matches the new effective policy.

## Safety

- No role permission grants, scope rows, user-role assignments, database schema, migrations, or business data are changed by this code patch.
- Existing Superadmin actor is excluded from session revocation for these role policy changes.
- No merge to `main` without explicit owner approval.


## Exact-head CI result

- CI #4001 (run ID 46129237879) completed SUCCESS, 121/121 workflow steps, on exact PR head 163d26f3630bbed164f4a17380c4458bbf74590d.
- This includes the new RBAC role permission/scope session invalidation regression, TypeScript/build, PostgreSQL integration, and Docker/runtime checks.
- Browser UAT remains pending.


## Safety refinement — no-op save does not log users out

- Review identified that a Superadmin may open a role and save the same permission/scope set without making a change.
- Session invalidation is now conditional on the effective permission or scope set actually changing.
- No-op saves do not rewrite the role mapping and do not revoke any session.
- Regression assertions cover both changed and unchanged permission/scope paths.


## CI feedback — explicit Set typing

- CI #4013 (run ID 46130099862) caught TypeScript errors in the no-op comparison refinement: query result Set elements were inferred as unknown.
- Added explicit `Set<string>` typing for current/next permission and scope key sets in commit a788453e1baababec83e8acad0097b6374541354.
- Exact-head CI rerun is pending.


## Client handling for revoked sessions

- Review found that `refreshData()` treated every collection error as an empty array. A revoked user's 401 could therefore be swallowed while the browser kept the old `currentUser.permission_keys` snapshot and stale menu.
- API errors now retain HTTP status/code.
- Data refresh propagates 401 instead of converting it to an empty collection.
- App session-expiry handler clears role-scoped data, clears the current user, and returns to the login screen with an explanatory message.
- Module-status refresh uses the same 401 handler, so a revoked session cannot remain in the portal with stale navigation.
- Regression assertions cover both normal data refresh and module-status refresh 401 paths.


- Final review also ensures the revoked-session handler clears the global loading indicator; otherwise a 401 during bulk refresh could return the app to login while leaving the spinner state active.
- Regression assertion added for loading-state cleanup.


- Auth initialization was adjusted so best-effort bulk collection refresh starts only after `/api/auth/me` confirms a valid session. Anonymous visitors no longer trigger a burst of authenticated 401 collection requests.
- Login success and role switch retain their existing explicit data refresh paths.
- Regression assertion added for the anonymous vs authenticated initialization paths.


## CI feedback — effective permission UI matcher updated

- CI #4025 (run ID 46130679482) reached `test:effective-permission-ui` and failed because an existing assertion expected the old `.catch(() => [])` best-effort pattern.
- Updated that regression to expect `recoverDataRequestFailure`, assert that 401 is propagated, and assert the session-expiry handler returns the app to login.
- The change is test-only; exact-head CI rerun is pending.


## Final exact-head CI result

- CI #4028 (run ID 46131081967) completed SUCCESS, 121/121 workflow steps, on latest integrated code/worklog head fd2dc449f35425aae8ac74f364a07f5ee5d14db0.
- This run includes role permission/scope change detection, no-op save safety, session revocation, HTTP 401 client handling, loading-state cleanup, and anonymous auth startup regression checks.
- Browser UAT remains pending.


## Global 401 handling for mutation actions

- Further review found that forms and view actions can call the API outside `refreshData()`; those paths could receive 401 without triggering the collection-refresh handler.
- API client now emits a `gabah:session-expired` event for authenticated endpoint 401 responses, excluding login and `/api/auth/me` bootstrap.
- App listens globally, clears the user/data/loading state, and returns to login. A ref guard prevents multiple simultaneous 401s from duplicating the transition; successful login/role switch resets the guard.
- Regression checks cover the global event, excluded bootstrap/login endpoints, listener, and idempotency.

## CI feedback — login assertion must include session-expiry guard reset

- The latest PR-head CI run before this correction failed at `test:effective-permission-ui`. The source had correctly added `sessionExpiredHandled.current = false` at successful login, but the older regression matcher still expected `dataRefreshGeneration.current += 1` to be the first statement in `onLoginSuccess`.
- Updated the regression matcher to allow the explicit session-expiry guard reset before the existing role-scoped state reset. No application behavior was changed by this correction.
- Fix commit: `37ff10c157217ec92681b60cf715a2b0a72b9c86`.
- Exact-head CI for this correction: RUNNING at the time of this update; do not treat the previous CI #4028 as evidence for this new head.

## Documentation cross-check — 29 November 2026

- Updated `docs/testing/UAT.md` with the current main SHA/CI evidence, browser-UAT release gates, and explicit scenarios for role-policy session invalidation and stalled module-status retry.
- Corrected the previous stale read-only status: PR #301 is already merged (merge commit `18f068b`); generic `security.read_only` is present in current main. Issue #289 remains open for full acceptance/UAT closure, not because the feature is absent from main.
- Updated `docs/IMPLEMENTATION-TRUTH-REGISTER.md` to distinguish the 24 November historical source baseline from current main (`9bb7fbed`), record exact main CI #46212826749 (120/120), and list open integration gaps without claiming open-PR code is already in main.
- The combined PR now contains the two reliability fixes plus their UAT and implementation-truth documentation. No database migration, user/role assignment, permission grant, or operational data was changed.
- Latest branch head before this worklog update: `85aa5200ae36d4b01864d2a966a0267078117bd1`; exact-head CI was running. The worklog update itself will trigger a newer exact-head CI; only that newest run may be used as final evidence.

## CI feedback — auth-restore regression matcher

- Combined CI run #46260498247 passed the module timeout regression but failed at `test:effective-permission-ui` because the existing `if (me)` source assertion did not allow the new `sessionExpiredHandled.current = false` guard reset during valid session restoration.
- Updated the test matcher to allow that explicit guard reset while still requiring generation increment, role-scoped state clearing, and identity assignment.
- Test-only correction commit: `2b509e4dd35bb328f0692bd5fdcb67fd586283b8`.
- Exact-head CI after this correction: pending; prior failed intermediate runs remain historical only.

## PR tracking update — 29 November 2026

- PR #362 was closed as superseded after its combined code and documentation were copied without loss to draft PR #367, branch `fix/auth-modules-session-timeout-2026-11-29`.
- PR #367 is the current integration target. Its head currently includes the final regression matcher correction and the documentation reconciliation.
- Do not treat any failed intermediate CI run on PR #362 as the final result for PR #367. Exact-head CI for PR #367 has not yet been observed; browser UAT remains pending.

## Current integration snapshot — 29 November 2026

- **Branch:** `fix/auth-modules-session-timeout-2026-11-29`
- **PR:** #367 (open, draft): https://github.com/inieki-lab/gabah-gas/pull/367
- **Source snapshot before this final worklog entry:** `33f3dbd711219f2a1b9b42820dd215efb5bc5a9d`.
- **Manual source-contract spot check:** 8/8 targeted checks passed on the combined branch; this does not replace full CI.
- **Exact-head CI:** no check run is currently attached to the PR #367 head. The latest observed full run on the predecessor PR #362 failed on a stale `if (me)` test matcher; that matcher has since been corrected. Do not claim CI PASS.
- **Browser UAT:** NOT RUN. Session invalidation is process-local because the current session registry is in-memory per process; horizontal scaling requires shared revocation/session state.