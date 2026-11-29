# GABAH — Contract Owner Choices Follow Effective RBAC Scopes

- Date: 30 November 2026
- Related issue: #296
- Base: `fix/retire-sc-pibc-owner-domains`
- Branch: `fix/contract-owner-options-effective-scopes`
- Status: implementation and regression committed; exact-head CI pending; browser UAT pending.

## Confirmed issue

The contract form loaded the entire Division master and then reduced non-admin users to `currentUser.division`. The backend already enforced effective Dynamic RBAC division scopes, so a user legitimately assigned more than one `contracts` owner scope could create a contract through a direct API call but could not select the other authorized owner in the UI.

## Changes

- Add `GET /api/contracts/create-options`, protected by `contracts.create`.
- Resolve owner choices server-side: Superadmin receives every active owner domain; other users receive only active divisions for which `hasRbacScope(user, 'division', code, 'contracts')` is true in PostgreSQL.
- Keep file-store compatibility fail-closed to the actor's own division.
- Exclude inactive owners and legacy SC/PIBC location codes.
- Update the contract form to use the scoped endpoint and permit selecting among multiple authorized owner domains.
- Do not infer owner from office location. If the user's current division is not among their allowed scopes and multiple choices exist, require an explicit selection rather than silently choosing the first.
- Add static regression plus PostgreSQL integration for Superadmin options, denied Karyawan access, and a custom Karyawan role with both IT and GA contract scopes.

## Validation

- Exact-head CI pending.
- PostgreSQL integration must prove multi-scope options return exactly GA and IT for the fixture, with no other owner codes.
- Browser UAT pending for IT-only, GA-only, multi-scope, Superadmin, and no-scope accounts.
- Existing contract create service scope checks remain authoritative; direct API writes outside scope must still fail.
- No contract records, owner assignments, or production data changed.


## Additional safety boundary

When a user has multiple allowed owner domains but their current employee division is not one of those owners, the form now leaves the selection blank and requires an explicit choice. A single allowed owner may be preselected; multiple scopes are never silently collapsed to the first owner. The UI regression checks this behavior. Commit: `923622ed`.


### Existing regression reconciled

The existing `contract-owner-filter-verify` still asserted the former full-master fetch and UI-side location filter. Updated it to assert the new server-authoritative effective-scope endpoint, explicit SC/PIBC exclusion, and fail-closed empty options. This removes the stale test expectation rather than weakening the new behavior. Commit: `2da9a288`.


### Parent retirement regression updated for server-side owner filtering

The SC/PIBC retirement regression now recognizes the stronger contract-owner implementation: inactive/legacy owner filtering is performed by `ContractDomainService.getCreateOptions()` and the scoped API, rather than being duplicated in the modal. The parent branch update is included in the next exact-head run. Commit: `d8f4f1b0` on parent PR #371.


### Parent owner-retirement base reconciliation

Parent PR #371 now reuses the already-existing migration 106 (which correctly updates `asset_categories` through `owner_division_id`) and removes the duplicate migration 051. The parent also updated T2B-1/T2B-2 fixtures to use active GA category `INV-P` instead of retired SC category `MSN`. Parent exact-head CI run #4174 is pending; the next child run will validate against that updated base.


### Product/API documentation aligned

Added `GET /api/contracts/create-options` to API Design and specified that contract owner choices use the union of active effective `contracts` division scopes, not only `currentUser.division`, in the Contract Management requirements. Commit references: API Design `8ad86166`; requirements `dd87a65a`.


### Parent SC/RPC borrower visibility gate

Parent PR #371 added a PostgreSQL regression proving that the legacy SC user at `OFF-RPC` remains a Karyawan and can still see the IT-owned loan-pool MacBook `IT-HLT-2026-0002` after SC/PIBC owner-domain retirement. Parent exact-head CI run #4188 is pending. This protects the location-vs-owner distinction while the contract-owner options endpoint remains scoped to active contract owner domains.
