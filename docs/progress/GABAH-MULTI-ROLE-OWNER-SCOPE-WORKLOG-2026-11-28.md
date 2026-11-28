# GABAH Multi-Role Owner Scope Union Worklog — 2026-11-28

## Status

Implementation pushed to branch `fix/multi-role-owner-scope-union-2026-11-28`. Draft PR; not merged.

## Finding

The PostgreSQL Dynamic RBAC scope resolver incorrectly combined `division_except` exclusions across all roles assigned to one user.

Example:
- Role A grants all asset-owner domains except IT.
- Role B grants all asset-owner domains except GA.

The effective access is the UNION of both role grants, so the user should still have access to IT through Role B and GA through Role A. The old implementation flattened scopes from both roles, combined the exclusions, and denied both IT and GA. This is a real multi-role account defect that can make menus show records/actions inconsistently for a user with multiple assignments.

The same aggregation defect existed in the asset write-authority helper.

## Changes

- Added shared `resolveDivisionScopeAuthority()` in `server/rbac-policy.ts`.
- Evaluate each role's broad grant and exclusions independently, then union grants.
- A broad owner is excluded only when every role providing a broad grant excludes that owner.
- Explicit `division:OWNER` grants override exclusions.
- Preserve module-specific scope matching; a Contracts scope cannot leak into Assets.
- Reuse the same resolver in `server/services.ts` for asset write authority and read visibility (`assetVisibleUnderDynamicScopes`, asset collection filtering, and maintenance visibility derived from assets).
- Remove the old flattened-exclusion check from asset read paths; `own`, `unit`, and `location` remain independently unioned, but cannot override an owner exclusion unless there is a separate explicit owner grant.
- Added behavioral regression cases in `scripts/rbac-multi-role-scope-verify.ts`.
- Registered `test:rbac-multi-role-scope` in package scripts and CI.

## Files

- `server/rbac-policy.ts`
- `server/services.ts`
- `scripts/rbac-multi-role-scope-verify.ts`
- `package.json`
- `.github/workflows/ci.yml`

## Validation

- Static source review: completed.
- Regression coverage added for different-role exclusions, single-role exclusion, explicit override, unrestricted + restricted role union, module isolation, global module scope, and division-only scope.
- Updated asset-scope static contract checks to require the shared resolver on read and write paths.
- CI run #4041 exposed an outdated static assertion that expected the old flattened implementation; the assertion was updated to the new shared-resolver contract. That run predates the read-side patch.
- CI #4044 (run ID `46165858662`) **SUCCESS 121/121** on code head `6df13ff2aa3ae25e9cc169ac3ca3a45afa1c5b37`.
- CI #4045 (run ID `46166036054`) **SUCCESS 121/121** on latest PR head `a03d6f5403dd123a50695f382b45058344baefc7` including the worklog and read-side fix.
- Local TypeScript/tests and browser UAT: not run in this session.
- No database migration, role assignment, user record, asset, or production data changed.

## Remaining related work

- PR #358 contains a separate UI persona fix: own-loan `loans.return` should not classify ordinary Karyawan as an operational loan custodian; it also unifies Dashboard/Sidebar operational capability detection and Auditor persona handling. It remains unmerged, so main still contains the old UI behavior.
- Full role × menu × module × location UAT matrix remains incomplete. This PR fixes a confirmed multi-role owner-scope union bug; it does not claim the full per-user audit is complete.

## Safety

Do not merge to `main` without explicit owner approval.
