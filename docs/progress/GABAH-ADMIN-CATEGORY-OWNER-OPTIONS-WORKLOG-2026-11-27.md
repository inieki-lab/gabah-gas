# GABAH Worklog — Administration Category Owner Options

- Date: 2026-11-27
- Branch: `fix/admin-category-owner-options`
- Base: `fix/admin-master-fetch-cancellation`
- Parent stack: PR #339 → #346 → #347 → #348 → #349 → this change
- Status: implementation and regression committed; CI/browser UAT pending.

## Finding
The Add Category form still exposed `SC` and `PIBC` as owner divisions, even though the agreed data model treats RPC/SC and PIBC as physical locations, not asset owner domains. The backend category master regression already rejects new SC/PIBC owners, so the UI offered choices that would fail server validation. The form also defaulted every new category to IT without requiring the administrator to choose an owner.

## Change
- Populate new category owner choices from the active Division/Owner master, not a hard-coded IT/GA list.
- Exclude retired location labels SC/PIBC and the UNASSIGNED sentinel from new owner choices.
- Add an explicit empty “Pilih owner domain” option.
- Require owner selection before submitting the category.
- Reset the form to no selected owner after creation.
- Add source regression and register it in npm + CI.
- Historical SC/PIBC owner data is not modified; only new category creation UI is constrained.

## Validation
- Source, form validation, npm script, and CI registration committed.
- Regression execution, TypeScript/build, exact-head CI, and browser UAT pending.
- No database, historical asset, or category records changed.
- UAT: verify the dropdown mirrors active owner-master rows, excludes SC/PIBC/UNASSIGNED, and blocks a blank owner selection before POST. Confirm any additional active owner domain is only selectable when it is intentionally maintained in the authoritative master.

## Next
Run exact-head CI and category create UAT. Keep this stacked PR Draft until parent dependencies and all release gates are satisfied.


## Follow-up audit — preserve dynamic owner-master extensibility (30 November 2026)

The first UI correction removed SC/PIBC but still hard-coded IT and GA. The backend already validates category owner codes against the active Division/Owner master, and the asset-create options API resolves owner domains dynamically. A hard-coded dropdown would therefore block future owner domains despite valid master configuration.

- Replaced the static IT/GA options with active `divisions` master entries.
- Excluded legacy location codes SC/PIBC and the UNASSIGNED sentinel.
- Regression now asserts the dynamic active-master source and legacy exclusions.
- Commits: `7dd58343` (UI), `dd0edc14` (test update), `c736c4c8` (test syntax correction).
- First CI run `46320458211` failed at TypeScript because the new test contained over-escaped regex literals; no application source/type error was reported. Corrected the test and new exact-head CI run `46320616949` is in progress.
