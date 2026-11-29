# GABAH — Branch & Pull Request Cleanup Register

**Snapshot:** 29 November 2026 with 30 November delta (GitHub API observation)  
**Repository:** `inieki-lab/gabah-gas`  
**Purpose:** Prevent parallel branch sprawl, duplicate implementation, and accidental integration of dependent or stale work.  
**Status:** Inventory captured; full branch-by-branch retirement audit remains in progress.

> This register is an operational snapshot, not permission to merge or delete unique work. A branch may be retired only after its diff and unique commits are accounted for.

## 1. Repository scale observed

- Branches returned: **392** across 100 + 100 + 100 + 92 entries per page (page 4 checked for remainder).
- Open PRs after the 30 November refresh: **48**.
- Open PRs targeting `main`: **27**.
- Open PRs targeting another feature branch: **21**.
- The detailed all-open-PR table below is the 29 November base snapshot; see the 30 November delta section for PRs #370–#374 and refreshed heads.
- Default integration branch: `main`.
- This scale is not healthy for a project of this size. The team must stop creating parallel branches without a dependency plan.

## 2. Disposition rules

1. **Keep / integrate:** unique, relevant work with a clear acceptance test and current base.
2. **Rebase/retarget:** valid work whose PR is based on an old feature branch; only after its parent is integrated or the diff is replayed cleanly on current `main`.
3. **Consolidate:** same behavior implemented in more than one PR; choose one canonical implementation and port required tests/docs.
4. **Close as superseded:** duplicate PR whose unique changes are preserved in the canonical PR or documentation branch.
5. **Archive then delete:** branch has no unique unmerged commits, no open PR, and its content is already in `main` or explicitly abandoned. Never infer this from age/name alone.
6. **Hold:** security/data migrations, unclear ownership, unverified production assumptions, or branches with unique work not yet evaluated.

## 3. Duplicate consolidation already performed

| Item | Action | Evidence |
|---|---|---|
| PR #367 | CLOSED as duplicate/superseded | Shared source/test changes consolidated into #368; docs reconciled in #369. PR remains unmerged; original branch retained for traceability. |
| PR #361 | CLOSED as superseded | Its module timeout implementation/test is included in #368; #368 also adds role-session refresh. Original branch retained for traceability. |
| PR #368 | KEEP as canonical source candidate | Targets `main`, 10 files, exact-head CI PASS 123/123 on `af6a56fb`; browser UAT remains NOT RUN and process-local session limitation remains. |
| PR #369 | KEEP as canonical documentation alignment | Targets `main`; carries this charter and documentation governance. Exact-head CI PASS 120/120 on `449892c1`; this tracker refresh is a new commit and requires another exact-head CI. |

Closing a PR does not delete its branch or erase its history.

## 4. All open PRs — captured head/base snapshot

| PR | Head branch | Head SHA | Base branch | Draft | Mergeable at snapshot | Title |
|---:|---|---|---|---|---|---|
| #369 | docs/vibecoding-standard-audit-2026-11-29 | `00d477a9` | main | Draft | Unknown | docs: audit GABAH against Vibecoding documentation standard |
| #368 | fix/startup-rbac-module-reliability-2026-11-29 | `42a85426` | main | Draft | Unknown | fix(auth/modules): refresh role sessions and bound module loading |
| #365 | fix/multi-role-owner-scope-union-2026-11-28 | `5f6c890e` | main | Draft | Unknown | fix(rbac): union owner scopes across assigned roles |
| #364 | fix/ga-license-menu-permission-scope-2026-11-28 | `8da66816` | main | Draft | Unknown | fix(rbac): remove default Software & SaaS menu access from GA |
| #363 | fix/ticket-category-filters-by-effective-scope-2026-11-28 | `53841cd6` | main | Draft | Unknown | fix(tickets): scope category filters to effective user role |
| #360 | fix/asset-initial-custodian-selection-stack-2026-11-28 | `ec9dc696` | fix/forms-preserve-input-on-save-failure-2026-11-28 | Draft | Unknown | fix(assets): persist the selected initial custodian |
| #359 | fix/forms-preserve-input-on-save-failure-2026-11-28 | `be461363` | main | Draft | Unknown | fix(forms): preserve form data and surface API failures |
| #358 | fix/staff-navigation-loan-return-capability-2026-11-28 | `ae8781c7` | main | Draft | Unknown | fix(navigation): keep own-loan return in employee staff persona |
| #357 | fix/admin-sidebar-permission-dependencies-2026-11-27 | `6fe702fe` | fix/authoritative-empty-list-refresh-2026-11-27 | Draft | Unknown | fix(rbac-ui): align sidebar menu toggles with composite permissions |
| #356 | fix/page-render-error-boundary-v2-2026-11-27 | `5f902009` | main | Draft | Unknown | fix(ui): keep navigation available when a page render crashes |
| #355 | audit/core-functionality-recovery-plan-2026-11-27 | `1a8b9ac0` | main | Draft | Unknown | docs: establish parallel core functionality recovery plan |
| #353 | test/menu-to-view-contract-2026-11-27 | `3ea67b53` | main | Draft | Unknown | test(navigation): enforce sidebar-to-page render coverage |
| #352 | fix/authoritative-empty-list-refresh-2026-11-27 | `f1a40dc8` | fix/login-module-status-init-race | Draft | Unknown | fix(data): clear stale seed rows on authoritative empty responses |
| #351 | fix/admin-rbac-assignment-reauth-message | `19302d58` | fix/admin-category-owner-options | Draft | Unknown | fix(admin): explain re-login after employee role assignment |
| #350 | fix/admin-category-owner-options | `bbdf4911` | fix/admin-master-fetch-cancellation | Draft | Unknown | fix(admin): remove SC and PIBC from new category owner choices |
| #349 | fix/admin-master-fetch-cancellation | `54bae4e6` | fix/admin-empty-organization-master-sync | Draft | Unknown | fix(admin): ignore stale asynchronous master-data responses |
| #348 | fix/admin-empty-organization-master-sync | `84dcc344` | fix/admin-empty-category-master-sync | Draft | Unknown | fix(admin): synchronize empty organization master responses |
| #347 | fix/admin-empty-category-master-sync | `3e93a617` | fix/admin-new-user-legacy-division-default | Draft | Unknown | fix(admin): trust empty category master instead of demo records |
| #346 | fix/admin-new-user-legacy-division-default | `226ac754` | fix/admin-empty-user-list-sync-2026-11-26 | Draft | Unknown | fix(admin): stop defaulting new employees to retired SC domain |
| #345 | fix/login-module-status-init-race | `91418ab3` | fix/postgres-skip-readonly-state-snapshot | Draft | Unknown | fix(auth): prevent stale session restore from clearing module state |
| #339 | fix/admin-empty-user-list-sync-2026-11-26 | `e7755f74` | fix/asset-dashboard-owner-scope-audit-2026-11-26 | Draft | Unknown | fix(admin): synchronize empty authoritative user lists |
| #338 | fix/allow-nonoverlap-reserved-loans-2026-11-26 | `27e4a172` | fix/loan-overdue-collision-guard-2026-11-26 | Draft | Unknown | fix(loans): allow non-overlapping reservations on reserved assets |
| #337 | fix/navigation-runtime-guard-2026-11-26 | `8e495935` | main | Draft | Unknown | test(navigation): protect runtime permission and module guards |
| #336 | fix/loan-overdue-collision-guard-2026-11-26 | `c6889048` | main | Draft | Unknown | fix(loans): keep overdue assets locked against schedule collisions |
| #335 | fix/dashboard-loan-status-counts-2026-11-26 | `d582466b` | main | Draft | Unknown | fix: correct dashboard pending and active loan counts |
| #334 | security/legacy-session-inventory-2026-11-26 | `bbeb2329` | main | Draft | Unknown | security: add read-only legacy session inventory for rehearsal DB |
| #333 | security/uat-user-reset-safety-2026-11-26 | `16a69375` | main | Draft | Unknown | security: retire destructive legacy UAT user reset utility |
| #332 | fix/asset-dashboard-owner-scope-audit-2026-11-26 | `efc16832` | fix/retire-legacy-owner-domains-2026-11-26 | Draft | Unknown | audit(assets): align asset, dashboard and contract owner scopes |
| #331 | fix/generic-readonly-policy-2026-11-26 | `bfb32c5c` | main | Ready | Unknown | docs(rbac): reconcile generic read-only policy evidence |
| #330 | fix/contract-owner-scope-options-2026-11-26 | `3dcb2f9c` | main | Ready | Unknown | fix(contracts): resolve create owner options from effective RBAC scopes |
| #329 | test/legacy-session-runtime-guard-2026-11-26 | `922cd528` | main | Ready | Unknown | test(auth): guard memory-only sessions against legacy table regressions |
| #328 | fix/retire-legacy-owner-domains-2026-11-26 | `884a2978` | main | Ready | Unknown | fix(owner-scope): retire SC/PIBC legacy owner domains safely |
| #245 | docs/refresh-security-rbac-ci-status-2026-11-23 | `7a686c6d` | main | Ready | Unknown | docs: refresh verified security and RBAC CI status |
| #213 | docs/refresh-audit-status-2026-11-22 | `3bebe93d` | main | Ready | Unknown | docs: refresh historical audit against verified main status |
| #135 | fix/ui-overflow-and-responsive-polish | `0df38087` | feat/gabah-visual-redesign-v2 | Draft | Unknown | fix(ui): prevent clipped tables and mobile workspace overflow |
| #134 | feat/gabah-visual-redesign-v2 | `8d0f5337` | main | Draft | Unknown | feat(ui): redesign GABAH enterprise workspace v2 |
| #125 | audit/asset-owner-domain-ui | `5c26e2a2` | audit/dynamic-rbac-full-sync | Ready | Unknown | fix(assets): separate owner-domain reporting from legacy location labels |
| #119 | audit/runtime-persistence-fail-closed | `62426920` | audit/fix-ticket-persistence-contract-document-audit | Draft | Unknown | fix(persistence): fail closed on runtime PostgreSQL outages |
| #118 | audit/fix-ticket-persistence-contract-document-audit | `4b1985c4` | audit/dynamic-rbac-full-sync | Draft | Unknown | Security hardening: ticket ownership, login lockout, and contract audit |
| #116 | audit/persistence-failure-hardening-2026-11-17 | `eed21d59` | audit/dynamic-rbac-full-sync | Draft | Unknown | WIP: Await authoritative persistence before mutation success |
| #115 | audit/dynamic-rbac-full-sync | `285ffba5` | main | Draft | Unknown | WIP: Dynamic RBAC navigation and CI numbering check |
| #41 | ai/gpt6/endpoint-agent-design | `5e8f7a24` | main | Draft | Unknown | docs: propose secure Windows/Linux endpoint inventory agent |
| #36 | fix/user-menu-location-rbac-audit | `91ac09e3` | main | Ready | Unknown | fix(rbac): audit user menus and permission-based actions |

## 5. 30 November delta — new PRs and refreshed exact-head evidence

| PR | Head branch | Head SHA | Base branch | Status | Exact-head CI | Notes |
|---:|---|---|---|---|---|---|
| #370 | `fix/ga-readonly-permission-frontend-2026-11-29` | `8da66816` | main | Draft | #46321092327 — SUCCESS 120/120 | Read-only persona frontend enforcement; browser UAT pending |
| #371 | `fix/retire-sc-pibc-owner-domains` | `213f106b` | #347 parent branch | Draft | #46325228148 — SUCCESS 124/124 | SC/PIBC owner domains inactive; RPC employee still sees IT loan pool asset |
| #372 | `fix/contract-owner-options-effective-scopes` | `42f0665d` | #371 | Draft | #46325267305 — SUCCESS 125/125 | Contract owner choices use union of effective scopes; multi-scope PostgreSQL test passes |
| #373 | `fix/legacy-user-sessions-inventory` | `9fc52344` | main | Draft | #46324656801 — SUCCESS 121/121 | Safe aggregate-only inventory; production inventory and owner approval pending |
| #374 | `test/rpc-borrower-it-pool-loan-flow` | `00676d39` | #338 | Draft | #46324553499 — SUCCESS 121/121 | RPC borrower → IT MacBook request/approval/non-overlap/overlap PostgreSQL flow |

PR #371/#372 are stacked on the Administration master-data chain (#347); PR #374 is stacked on loan PRs #338/#336. PR #373 is independent. None of these PRs was merged in this work. Browser UAT remains outstanding for all application flows; production database inventory remains outstanding for #373.

## 6. Integration hazards

- PRs whose base is not `main` are dependency-chain members, not standalone merge candidates. Their parent must be identified and integrated first, or the change must be safely replayed onto `main`.
- A PR marked mergeable by GitHub is not automatically correct, tested, or safe.
- A CI PASS is valid only for the exact current head SHA.
- Open PRs #134/#135 are a UI redesign + dependent overflow fix; neither is a substitute for workflow UAT.
- PRs #328–#331 are marked ready/non-draft in this snapshot; review their exact diffs and CI before considering integration.
- Old audit/security PRs #115/#116/#118/#119/#125 have non-main bases and require special review; do not merge as a group.
- The PR queue includes multiple admin/master-data chains (#345–#352), asset/loan fixes (#332/#335/#336/#338), and RBAC/navigation fixes (#353/#358/#365). Treat each dependency graph as a unit.

## 7. Branch cleanup limitation

At the time of this register, the connected GitHub action set exposes branch listing/creation/ref update and file operations, but **does not expose a branch-delete/delete-ref operation**. Therefore:
- duplicate PRs #361 and #367 were closed safely;
- their source branches are intentionally retained (not deleted);
- no branch is force-updated or deleted through an unsupported route;
- branch deletion must be completed later through an authorized GitHub UI or a Git client after this register identifies exact safe candidates.

## 8. Next audit sequence

1. Review every open PR's exact diff, base/head ancestry, and exact-head CI; classify KEEP / CONSOLIDATE / REBASE / HOLD / CLOSE.
2. Compare every branch with `main`; identify merged branches and branches with unique commits. Prioritize branches with duplicate suffixes (`-v2`, `-v3`, `mainline`) and old audit branches.
3. Preserve unique work by cherry-pick/port or keep its PR open; do not delete first and inspect later.
4. Retire only verified redundant branches; record exact branch name and SHA in this register.
5. Reduce the active queue to a small set of non-overlapping P0/P1 workstreams.

