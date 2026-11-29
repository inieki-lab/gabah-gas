# GABAH — Product Charter & Delivery North Star

**Status:** OWNER-APPROVED PRODUCT DIRECTION; implementation and acceptance remain incomplete until evidenced.
**Owner:** PT Food Station Tjipinang Jaya (Perseroda)
**Last reviewed:** 29 November 2026
**Applies to:** Every developer, AI agent, branch, pull request, and release.

> This is the single product-direction document. It tells the team what GABAH is, what matters first, what is out of scope, and what “done” means. It does not override newer explicit owner decisions, source code evidence, or test results. Conflicts must be recorded and resolved, never hidden.

## 1. Product mission

Complete the existing GABAH application as the company's dependable internal hub for asset administration, business/facility workflows, service desk, and operational accountability. **Rescue and finish the existing application; do not restart or rewrite it.**

The product is successful when employees can complete their real work end-to-end, each person sees only the functions and records they are authorized to see, actions persist reliably, approvals and handovers are auditable, and administrators can configure roles/modules without code changes.

A page rendering, a visible menu, a passing typecheck, or a successful Superadmin login is not proof that a business workflow is complete.

## 2. Product boundaries

### In scope — core product
1. Employee identity, account lifecycle, dynamic role/capability assignment, permission and data scope.
2. Role-appropriate navigation, landing pages and dashboards.
3. Asset register, taxonomy, ownership, custodian, physical location, assignment/movement, lifecycle and QR.
4. Asset loans, schedule conflict prevention, approvals, handover/return and BAST.
5. Helpdesk tickets, category routing, SLA, assignment, resolution and notification.
6. Preventive maintenance, including relevant ME/Perawatan workflows.
7. Meeting-room reservations and narrowly scoped facility coordination.
8. Contract register, documents, renewal decisions and reminders.
9. Master data, module lifecycle, audit trail, reports and operational administration.

### Later / only after the core is stable
- Windows/Linux endpoint inventory agent.
- Additional mobile/native clients.
- New integrations and optional modules beyond the workflows already approved.
- Large visual redesign that does not directly unblock usability or workflow completion.

These future items must not delay identity/RBAC, core workflows, persistence, security, or UAT.

### Explicit non-goals
- Rebuilding GABAH from scratch.
- Treating RPC/SC or PIBC as application roles or automatic asset-owner domains.
- Hard-coding job titles, locations, or a fixed catalogue of functional roles into permission logic.
- Inventing the company's final asset-number format before an official standard is approved.
- Merging unfinished work or deploying to production merely because CI passes.

## 3. Non-negotiable business model

- Primary account profiles: **Admin GABAH** and **Karyawan**.
- Functional roles/capabilities (IT, GA, Auditor, Sekretariat Direksi, Humas, ME Admin, and future functions) are dynamic assignments, not hard-coded primary profiles.
- RPC/SC and PIBC are location/operational contexts, not roles and not automatic asset owners. Active location baseline: HO, PIBC, RPC/SC, Pangsub and Kantor Perawatan; Subang is historical/inactive.
- Employee identity, job level, organization unit, work location, functional role, permission, data scope, asset owner, physical location and custodian are separate dimensions.
- IT manages IT assets across all locations. GA manages GA-owned assets across all locations. GA may receive configurable read-only visibility to IT laptops/PCs only; this never grants mutation or approval rights over IT assets.
- Superadmin has global administration rights. Auditor/read-only behavior must be explicit and must not accidentally broaden data visibility.
- IT tickets route directly to the designated IT Support person in the current workflow. ME/GA routing follows approved configurable responsibility. Sekdir and Humas remain ordinary employees with narrowly scoped capabilities.
- Module activation and access are configurable by role/user. IT ticketing is a core service; optional workflows may be enabled where needed.
- Asset numbering remains configurable; final corporate format is DECISION REQUIRED until formally confirmed.

Detailed approved context lives in `docs/PROJECT-CONTEXT.md` and `docs/product/BUSINESS-RULES.md`. If this charter and those records disagree, record the conflict and obtain owner clarification.

## 4. Delivery order — one programme, sequential gates

Work may be parallelized only when tasks have explicit boundaries and do not modify the same contract/files concurrently. Integration is sequential through the gates below.

| Gate | Priority | Required outcome | Exit evidence |
|---|---|---|---|
| G0 — Control the work | P0 | One canonical direction, branch/PR inventory, duplicate retirement, trustworthy docs and status | This charter, current tracker, branch/PR disposition register, links and exact SHAs |
| G1 — Identity & RBAC | P0 | Correct account profile, role assignments, effective permissions, owner/data scope, safe session behavior | API + DB tests and browser UAT for Superadmin, IT, GA, Auditor, staff, Sekdir/Humas and ME as applicable |
| G2 — Navigation & landing | P0 | Every authorized menu opens a working page; forbidden menus/actions stay unavailable; correct role landing | Sidebar-to-view coverage, persona browser checks, no blank/loading forever |
| G3 — Core workflows | P0 | Asset create/edit/assign/move/lifecycle; loan/approval/BAST/return; tickets/routing/SLA; maintenance; reservations; contracts | Each workflow tested from UI through API, service, DB, notification/audit and failure path |
| G4 — Data integrity & administration | P1 | Master data, numbering configuration, imports, reports, module lifecycle, audit trail | Migration/upgrade tests, authorization matrix, data integrity and rollback evidence |
| G5 — Production readiness | P1 | Secure deployment, observability, backup/restore, performance, operational runbooks | Security review, restore rehearsal, deployment rehearsal, owner acceptance and signed release checklist |
| G6 — Future extensions | P2 | Endpoint agent and optional integrations | Separate approved scope after G0–G5 acceptance |

Do not mark a gate complete because one PR or one test suite passed. Record partial completion by capability and persona.

## 5. Definition of done for every feature

A feature is DONE only when all applicable items pass:
1. Business rule and acceptance criteria are documented and approved.
2. Correct navigation, empty/loading/error/success states and responsive behavior exist.
3. Frontend calls the intended API; no mock/demo data silently replaces authoritative empty/error responses.
4. Backend authenticates the caller and enforces permission plus record-level data scope on list, detail, create, update, delete, export, aggregate and related actions.
5. PostgreSQL persistence, constraints, transaction behavior and existing-database migration path are correct.
6. Notifications and audit records are emitted only after authoritative success; failures are surfaced honestly.
7. Automated unit/contract/integration/regression tests cover success, denial, invalid input, concurrency and persistence failure as applicable.
8. Browser UAT passes for every affected persona, not only Superadmin.
9. Exact commit SHA, CI run, tests, screenshots/notes where useful, known limitations and rollback are recorded.
10. Documentation, changelog/worklog and traceability are updated in the same PR.

## 6. Release and repository rules

- `main` is the only integration/release branch. Feature branches must be based on current `main`, unless an explicit dependent PR chain is declared and justified.
- One logical change has one canonical PR. Do not keep duplicate PRs for the same source diff. Dependent PRs must state their base and merge order.
- Keep PRs small enough to review; avoid multiple agents editing the same files concurrently.
- Never merge to `main`, deploy, run destructive data changes, or delete a branch containing unique unmerged work without explicit owner approval.
- A branch with no open PR is not automatically obsolete. Compare its commits to `main`, inspect whether its work is superseded, and preserve unique work before deletion.
- CI must pass on the exact PR head SHA. A PASS on an earlier commit is not current evidence.
- Keep production data and credentials out of test fixtures, logs and repository files.

## 7. Canonical documentation map

| Need | Canonical document |
|---|---|
| Product direction and delivery order | `docs/GABAH-PRODUCT-CHARTER.md` (this file) |
| Owner context and non-negotiable decisions | `docs/PROJECT-CONTEXT.md` |
| Document authority and AI handoff | `docs/GABAH-DOCUMENTATION-CONTROL.md` |
| What is actually implemented vs desired | `docs/IMPLEMENTATION-TRUTH-REGISTER.md` |
| Functional requirements | `docs/product/REQUIREMENTS.md` and `PRD.md` |
| Business rules | `docs/product/BUSINESS-RULES.md` |
| Architecture/API/DB/RBAC | `docs/architecture/` |
| Test strategy and persona UAT | `docs/testing/` |
| Current execution, blockers and evidence | `docs/progress/GABAH-MASTER-COMPLETION-TRACKER.md` |
| Chronological history | `CHANGELOG.md` and dated worklogs/audits |

Historical audit reports and per-task worklogs are retained as evidence, not used as the current roadmap. Superseded or duplicate documents may be archived/deleted only after references and unique information are checked.

## 8. Current status — 29 November 2026

- Product direction: documented here; still needs cross-document traceability validation.
- Application completion: **NOT COMPLETE**.
- Role-by-role browser UAT: **NOT VERIFIED / pending**.
- API and database specifications: baseline documents; route-by-route and migration-by-migration reconciliation remain open.
- Open PR queue: excessive and includes overlapping/dependent work; triage is mandatory before more parallel implementation.
- Production release: **NOT APPROVED**.

This status must be updated from current GitHub state and exact-head test evidence; never convert a planned task into a completed claim.
