# CURRENT DELIVERY CONTROL — 30 November 2026

> This section supersedes the dated 27 November snapshot below for programme direction and the 29 November queue inventory. Current PR counts were refreshed from GitHub on 30 November; branch count remains the 29 November observation. Refresh before each integration decision.

**Product direction:** [GABAH Product Charter](../GABAH-PRODUCT-CHARTER.md)  
**Documentation governance:** [Documentation Control](../GABAH-DOCUMENTATION-CONTROL.md)  
**Integration target:** `main` only. No merge/deploy without explicit owner approval.  
**Application status:** NOT COMPLETE.  
**Release status:** NOT APPROVED.

## 1. Immediate programme priorities

| Order | Gate | Priority | Work | Completion proof |
|---|---|---|---|---|
| 1 | G0 Control | P0 | Triage all open PRs and branches; identify duplicate, dependent, stale and unique work; establish one canonical integration queue | Branch/PR disposition register with SHAs and safe-retirement decisions |
| 2 | G1 Identity/RBAC | P0 | Verify employee profile, role assignments, permissions, owner scopes, backend enforcement and session behavior | API/DB regression plus persona UAT: Superadmin, IT, GA, Auditor, ordinary staff, Sekdir/Humas and ME where applicable |
| 3 | G2 Navigation | P0 | Verify every visible menu opens a real view; correct landing per persona; no blank pages or infinite loading | Sidebar-to-view contract tests and browser checks per persona |
| 4 | G3 Workflows | P0 | Verify asset, loan/BAST, ticket/SLA/routing, maintenance, room reservation and contract flows end-to-end | UI→API→service→PostgreSQL→notification/audit tests including denied/error paths |
| 5 | G4 Integrity/admin | P1 | Verify master data, imports, reports, numbering configuration, module lifecycle and audit trail | Migration/upgrade tests, integrity checks, authorization matrix |
| 6 | G5 Release readiness | P1 | Security, observability, backup/restore, deployment and operational runbooks | Exact-head CI, security review, restore/deployment rehearsal and owner sign-off |
| 7 | G6 Future | P2 | Windows/Linux endpoint inventory agent and optional integrations | Separate approved scope after G0–G5 |

## 2. GitHub queue observed at review time

- Open PRs: **48** on 30 November (27 target `main`, 21 target feature branches); query was refreshed after PRs #371–#374 were opened.
- Branch inventory: **392 branches** observed on 29 November; not refreshed on 30 November. Full register: [Branch & PR Cleanup Register](../ops/BRANCH-AND-PR-CLEANUP-REGISTER-2026-11-29.md).
- Several PRs are based on other feature branches rather than `main`; these form dependency chains and must not be treated as independent merge candidates.
- PR #367 was closed as superseded by #368; its documentation changes are reconciled in #369. PR #361 was also closed as superseded by #368. Their branches remain retained because the available GitHub connection does not expose safe branch deletion.
- PR #369 carries documentation alignment and this product charter. It remains separate from application-source integration.
- Other open PRs include old work from 17–29 November. Open does not mean current, valid, or safe to merge. Every PR requires base/head/mergeability/diff/CI/test review.
- PR #371/#372 are a dependency chain above PR #347; PR #372 must not be merged before #371 and #347.
- PR #374 is stacked above PR #338 and #336; it adds PostgreSQL proof for the RPC borrower / IT MacBook pool flow.
- PR #373 is independent of the application feature chain; it adds a safe read-only legacy-session inventory tool, not a production cleanup.
- No PR in this 30 November work was merged; no production database or employee assignment was changed.
- Branch count exceeds the open-PR count; branches without PRs must be compared to `main` before retirement. Never delete a branch solely because it is old or lacks a PR.

## 3. Current exact-head evidence (30 November 2026)

| PR | Scope / dependency | Exact-head CI | Remaining gate |
|---:|---|---|---|
| #368 | Startup, RBAC session refresh, bounded module loading; independent | #46283765261 — SUCCESS 123/123 | Browser UAT; multi-replica revocation store remains future architecture |
| #369 | Documentation alignment and governance | #46325141720 — SUCCESS 120/120 on head `449892c1` | This tracker refresh is a new docs commit and must pass its own exact-head CI |
| #370 | Read-only persona frontend enforcement | #46321092327 — SUCCESS 120/120 | Persona browser UAT and parent-chain reconciliation |
| #371 | Retire SC/PIBC as active owner domains; stacked on #347 | #46325228148 — SUCCESS 124/124 on head `213f106b` | Browser UAT; merge only after #347 |
| #372 | Contract owner choices from union of effective scopes; stacked on #371 | #46325267305 — SUCCESS 125/125 on head `42f0665d` | Browser UAT; merge only after #371/#347 |
| #373 | Legacy `user_sessions` aggregate-only inventory; independent | #46324656801 — SUCCESS 121/121 | Production inventory on isolated restored backup; owner-approved retirement decision |
| #374 | RPC borrower → IT MacBook pool loan lifecycle; stacked on #338/#336 | #46324553499 — SUCCESS 121/121 | Browser UAT with RPC borrower and IT approver |

**Current documentation refresh:** the preceding PR #369 head `449892c1` passed 120/120; this commit updates PR #371/#372 evidence and therefore requires a new exact-head CI run.

**Evidence boundary:** CI PASS proves the exact tested commit and disposable CI environment only. It does not prove browser UAT, production data inventory, deployment readiness, or permission correctness for every real employee account.

## 4. Hard blockers / known evidence gaps

1. API design remains a baseline, not a verified endpoint catalogue; route-by-route auth/permission/scope reconciliation is open.
2. Database design remains a baseline; migration-by-migration and existing-database upgrade reconciliation is open.
3. Browser UAT across real personas is not evidenced as complete.
4. A CI PASS on an earlier commit does not validate a newer PR head.
5. UI menu presence is not proof of working route, API access or workflow completion.
6. Production readiness is not established; no production deployment or data migration is authorized by this tracker.

## 5. Integration discipline

- One logical change = one canonical PR.
- Dependent PRs must declare dependency/base and merge order; do not merge a child before its parent.
- Before merge: inspect exact diff, confirm no duplicate/conflicting implementation, run exact-head CI, verify tests cover behavior, and check documentation.
- Keep all branches with unique unmerged work until it is ported or explicitly abandoned.
- Do not delete open PRs/branches, merge to `main`, or deploy without owner approval.

## 6. Status vocabulary

- **DONE** — acceptance criteria and exact-commit evidence complete.
- **IN PROGRESS** — implementation or validation actively underway.
- **BLOCKED** — waiting on a dependency, decision or evidence.
- **NOT STARTED** — no verified work yet.
- **NOT VERIFIED** — claimed or expected behavior has not been tested.
- **HISTORICAL** — retained for traceability only; not a current status assertion.

---

## Historical completion evidence (27 November baseline)

> **HISTORICAL SNAPSHOT — 27 November 2026.** This tracker reflects the mainline state and evidence recorded on that date. It is not a live status dashboard; re-fetch current `main`, open PRs, exact-head CI, and UAT before relying on any item as current.

Updated: 2026-11-27
Integration branch: `main`

## Recently merged to main

### PR #341 — Vendor and Knowledge Base Dynamic RBAC
- Merge commit: `20c6e82e9e69f1d8f8fef713a047588bf1dc6bd7`
- Exact-head CI: PASS, run [45909210166](https://github.com/inieki-lab/gabah-gas/actions/runs/45909210166).
- Vendor create/update and Knowledge Base create/update use Dynamic RBAC permissions in PostgreSQL mode.
- Vendor owner scopes are checked for both existing and requested owner.
- Development file-store retains only its bounded legacy allowlist; production startup fails if PostgreSQL is unavailable.

### PR #344 — Asset owner authority and multi-asset loan preflight
- Merge commit: `040d30288fc4c912294c379a83c680f6ac540f1f`
- Exact-head CI: PASS, run [45910357029](https://github.com/inieki-lab/gabah-gas/actions/runs/45910357029).
- New asset owner is taken from resolved category taxonomy; caller input is not copied directly to the final owner.
- Shared categories retain supported resolver hints, while final ownership remains taxonomy-derived.
- Multi-asset loan requests preflight every asset before the first loan, notification, audit entry, or sequence allocation.
- Existing route-level rollback remains as a second safeguard.
- Runtime loan authorization and asset managing-unit regressions passed.

## Known limitations and outstanding work

1. **Loan concurrency across multiple app instances:** the preflight prevents partial mutations within one application process. PostgreSQL transaction-level locking/constraint behavior for simultaneous overlapping loan requests still needs a dedicated integration test.
2. **User and role administration:** continue endpoint audit for profile updates, bulk import, role assignments, and session revocation.
3. **Role-by-role UAT:** manual browser testing for Superadmin, IT, GA, Auditor, and ordinary staff remains pending.
4. **Numbering standard:** server-managed numbering rules and sequence CRUD are present. Do not impose a final corporate number format until the company standard is confirmed.
5. **Production deployment:** no production data changes or deployment have been performed.

## Verification baseline

- TypeScript/lint: PASS on PR #341 and PR #344 exact-head runs.
- Production build: PASS on PR #344.
- Docker image build and runtime smoke (Node 22 + PostgreSQL 17): PASS on PR #344.
- PostgreSQL fresh-database/persistence integration: PASS on PR #344.
- Loan authorization and state-transition runtime suite: PASS on PR #344.
- Asset managing-unit regression: PASS on PR #344.
- Manual local UAT by the user: pending.

## Next actions

- Add PostgreSQL concurrency protection/verification for overlapping loan requests.
- Continue auditing user administration and remaining API read/export/search/aggregate endpoints.
- Complete role-by-role UAT after the user pulls this `main` commit.
