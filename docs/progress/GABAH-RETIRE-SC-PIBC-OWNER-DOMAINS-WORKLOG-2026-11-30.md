# GABAH — Retire SC/PIBC as Active Owner Domains

- Date: 30 November 2026
- Related issue: #291
- Base: `fix/admin-empty-category-master-sync`
- Branch: `fix/retire-sc-pibc-owner-domains`
- Status: implementation and regression committed; exact-head CI pending; PostgreSQL upgrade rehearsal and browser UAT pending.

## Confirmed issue

The business model treats RPC/SC and PIBC as office/operational locations, not active owner divisions. Legacy owner codes still existed in the division and category masters. Older persisted snapshots could also omit `is_active`, which the persistence sync interpreted as active. Contract creation had a service-level guard on the stacked base, but the owner master and category seed still needed durable retirement.

## Changes

- Keep the SC and PIBC division rows for history, but ensure both are inactive in the seed and after hydration of old snapshots.
- Rely on existing migration `106_retire_legacy_owner_domains.sql` in the parent stack; it already sets SC/PIBC division and category rows inactive through the correct owner foreign key.
- Normalize SC/PIBC-owned categories as inactive for new asset selection while preserving the category rows and historical asset references.
- Reject attempts to recreate SC/PIBC as new divisions and prevent deletion of their legacy master rows.
- Preserve the existing contract service guard that returns 409 for new SC/PIBC-owned contracts.
- Existing active office-location rows (RPC and PIBC) remain separate and are not modified.
- Add a CI regression for seed/hydration, category state, migration non-destructiveness, contract guard, and API create/delete protections.

## Data safety

- No `DELETE` against assets, contracts, users, tickets, units, or historical categories.
- No rewrite of existing `owner_division` values.
- No role assignment or employee division changes.
- No automatic mapping from office location to owner.
- SC/PIBC master rows remain stored as inactive references; office locations remain active separately.

## Validation

- Source-level retirement regression added and registered in CI.
- Exact-head CI pending.
- PostgreSQL fresh-install/upgrade migration test must verify SC/PIBC master rows are inactive and historical rows remain present.
- Browser UAT pending: Superadmin sees legacy rows as inactive/history; new asset and contract forms do not offer SC/PIBC; direct API requests are rejected; existing historical records remain readable.
- Do not merge before exact-head CI, disposable PostgreSQL verification, and owner approval.


## CI findings and regression fixture reconciliation

- Initial review briefly introduced a duplicate migration 051 using a nonexistent text `owner_division` column. Inspection found migration 106 already performs the retirement correctly through `asset_categories.owner_division_id`; the duplicate migration 051 was deleted. The CR-04/CR-05 regression query uses the same FK join; static regression now validates migration 106.
- The PostgreSQL run applied the existing migration 106 and passed the CR-04/CR-05 integration, including retained legacy asset/contract visibility and 409 guards. It then failed in the older T2B-1 fixture because it used inactive SC-owned category `MSN` to create a GA asset.
- Updated that fixture to use active GA category `INV-P` for the GA owner/unit test and the SC/PIBC owner-rejection probes (commit `c8f24301`). This aligns the test data with the new owner taxonomy rather than weakening the policy.
- New exact-head CI after the fixture correction is pending. The previous failed run is retained as evidence; do not mark the PR green until the new run completes.


- The stacked contract-owner UI PR moved inactive-owner filtering from the modal into the new server-side scoped options endpoint. Updated the legacy-retirement static regression to accept either the prior local filter or the stronger server-authoritative scope filter, while still requiring SC/PIBC exclusion. Commit: `4d0d5a15`.


- A subsequent T2B-2 location regression also used inactive SC-owned category `MSN` for GA-owned test assets. Updated its four GA fixtures to active GA category `INV-P` so the test continues to isolate physical-location behavior rather than fail at category eligibility. Commit: `1f98fb0e`.


- Added a cross-boundary regression after owner-domain retirement: legacy SC employee `sc.warehouse@foodstation.co.id` remains a Karyawan at `OFF-RPC` and must still see the IT-owned, loanable MacBook Air M2 pool asset `IT-HLT-2026-0002`. This prevents deactivating an owner domain from accidentally removing ordinary employee loan-pool visibility. New exact-head CI pending.
