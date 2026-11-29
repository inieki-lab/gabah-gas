# GABAH Worklog — Administration Empty Category Master Sync

- Date: 2026-11-27
- Branch: `fix/admin-empty-category-master-sync`
- Base: `fix/admin-new-user-legacy-division-default`
- Parent stack: PR #339 → PR #346 → this change
- Status: implementation and regression committed; CI/browser UAT pending.

## Finding
Administration initialized the asset-category master with hard-coded demo records (including sample IT/SC/GA categories). The API response replaced that list only when it was non-empty. If PostgreSQL correctly returned an empty category list, or the master was not seeded, the UI continued displaying fabricated demo categories. This could mislead administrators and make the UI appear to have master records that do not exist in the authoritative database.

## Change
- Initialize category state as an empty array.
- Treat every array response from `getCategories()`, including an empty array, as authoritative and replace local state.
- Keep failures fail-closed: no fabricated categories are presented as database records.
- Add source regression and register it in npm + CI.
- No category records, schema, or database rows were modified.

## Validation
- Source change and test registration verified in branch.
- Regression execution, TypeScript/build, exact-head CI, and browser UAT pending.
- Browser UAT: test with an empty category master in a disposable/UAT database; verify category table shows its empty state and no demo categories are shown. Do not clear existing records in the user's database.
- No database or Docker volume accessed.

## Next
Run exact-head CI and verify category create/edit flows against the authoritative master. Do not merge to `main` without owner approval.

## Follow-up source audit — API and restart persistence defect (30 November 2026)

The initial UI-only correction was insufficient. Review of the parent branch found two additional authoritative-state defects:

- `GET /api/taxonomy/categories` replaced an empty in-memory master with `CANONICAL_TAXONOMY`, so the browser could never receive a genuine empty array.
- Snapshot hydration ignored `state.categories: []` because it required `length > 0`; after restart, an intentionally emptied master could be repopulated from the bootstrap seed.

### Correction committed on this branch

- API now returns the normalized contents of `db.categories`, including `[]`; it no longer substitutes demo taxonomy for an empty master.
- Persistence hydration now distinguishes an explicitly present empty array from an older snapshot that predates the `categories` field. Explicit `[]` survives restart; a missing field retains the first-install seed for backward compatibility.
- Regression script now checks the Administration UI, GET route, and hydration contract together.
- Commits: `b6428144` (API), `e4252932` (persistence), `b9587b3f` (regression).
- No live database, production category records, or Docker volume was touched.

### Validation boundary

The expanded regression is committed but exact-head CI has not yet been observed. A disposable PostgreSQL/API test proving an actually empty category master across restart and CRUD remains required; source-contract checks alone are not runtime proof.


### Additional correction — empty category master must also block asset creation

A deeper backend trace found that `createAsset()` still substituted `CANONICAL_TAXONOMY` whenever `db.categories` was empty. Even after the GET endpoint returned `[]`, a direct caller could still submit a canonical category code and create an asset outside the empty authoritative master. This contradicted the server-authoritative category contract.

- New asset creation now returns HTTP 409 with an actionable message when the category master is explicitly empty.
- Bootstrap categories remain available on a fresh install because `server/db.ts` seeds them; only an intentionally empty master fails closed.
- The regression now checks the UI, GET route, persistence hydration, and direct asset-create service guard.
- Commits: `dd6d3e5e` (service guard), `c610a6c6` (regression).
- A new exact-head CI run is required after these additions; previous run #46320410147 (123/123) validated the earlier API/hydration patch, not this additional guard.


### Root-cause correction — normalizer was silently repopulating empty arrays

The persistence and route patches exposed one deeper shared helper: `normalizeCategoryMaster([])` itself returned `CANONICAL_TAXONOMY`. Therefore the earlier GET/hydration changes alone could still not preserve an explicit empty list. The normalizer now distinguishes:

- Missing/non-array legacy state: use the canonical bootstrap fallback for backward compatibility.
- Explicit array `[]`: preserve `[]` as the intentional authoritative master.
- Non-empty array: normalize only the supplied master rows.

The regression now covers this distinction in addition to the GET route, restart hydration, Administration UI, and direct asset creation guard. Commits: `1384b753` (normalizer), `3e6e1d50` (regression). New exact-head CI run required after these commits.


### Resolution endpoint correction

The same fallback was present in `POST /api/taxonomy/resolve`: it substituted canonical categories when the master was empty. The endpoint now returns HTTP 409 with the same actionable empty-master message instead of presenting a canonical fallback as selectable master data. Regression coverage includes this route. Commits: `bb65110b` (route), `9d2e06d4` (test).


### Live HTTP and restart integration added

Added an isolated file-store runtime scenario to the category regression. It creates a disposable snapshot with `categories: []`, boots the app with random temporary credentials, verifies authenticated GET returns `[]`, taxonomy resolve returns 409, asset creation returns 409, restarts the app, verifies the category list remains empty, then restores the original CI snapshot. The child process is awaited through shutdown before the snapshot is restored. Commits: `d672f9ab` (live scenario), `26bbbba1` (shutdown safety). This is a real HTTP/restart regression, separate from source-contract assertions; PostgreSQL empty-master integration remains a separate validation target.
