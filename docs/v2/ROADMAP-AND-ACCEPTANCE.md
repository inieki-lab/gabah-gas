# GABAH-V2 — Roadmap, Delivery Gates & Acceptance

**Status:** Proposed sequencing  
**Date:** 30 November 2026

## Phase 0 — Establish successor safely
- [ ] Create successor repository inieki-lab/gabah-v2 from a reviewed copy of the legacy source.
- [ ] Keep legacy repository unchanged and available for reference.
- [ ] Review source for secrets, personal data, local artifacts, test credentials and generated files before publishing/copying.
- [ ] Copy this V2 documentation set and make it the successor's documentation authority.
- [ ] Set up separate database, secrets, volumes, CI and Docker Compose project name.

## Phase 1 — Source and product inventory
- [ ] Inventory all routes, pages, forms, APIs, services, migrations, tables and background jobs.
- [ ] Classify each feature as retain, refactor, disable, external integration candidate or archive.
- [ ] Remove ticket, meeting and vehicle workflows from the V2 product surface only after dependencies and retention requirements are mapped.
- [ ] Preserve legacy records; no destructive data cleanup in this phase.
- [ ] Verify all docs against source and label obsolete documents rather than blindly copying them.

## Phase 2 — Identity, administration and Dynamic RBAC
- [ ] Establish identity, organizational references, dynamic roles, assignments, permissions and data scopes.
- [ ] Build module/menu lifecycle and administration UI.
- [ ] Implement central backend authorization and field/row filtering.
- [ ] Test GA category-specific read/manage access, IT cross-location scope and employee self-service.
- [ ] Test direct API, exports, attachments, reports and IDOR negative cases.

## Phase 3 — Core asset operations
- [ ] Asset register and taxonomy.
- [ ] Asset assignment, transfer, status and lifecycle history.
- [ ] Asset loan request, approval, conflict prevention, handover/BAST and return.
- [ ] Maintenance register and scheduling if confirmed in product scope.
- [ ] Software licence, vendor and contract registers.

## Phase 4 — Reporting and operational readiness
- [ ] Role-aware dashboards, reports and exports.
- [ ] Audit log, notifications, health and security views.
- [ ] Performance, accessibility and security review.
- [ ] Backup/restore rehearsal and migration rehearsal.

## Phase 5 — UAT and production
- [ ] UAT with employee, IT, GA, Finance, ME (if assigned), Auditor, Admin and Superadmin test personas.
- [ ] All critical CI checks pass on exact commit.
- [ ] No unresolved critical/high security findings.
- [ ] Data migration reconciliation signed off.
- [ ] Production runbook, rollback and monitoring prepared.
- [ ] Production cutover approved.

## Merge and release rule
Never merge a release into the production branch solely because it compiles. Require CI green on exact commit; automated RBAC/API regression green; persona UAT evidence; database migration and restore evidence; security and operational review; and product owner approval.

## Status reporting
Every progress report must include repository and branch, commit SHA, files/code changed, tests actually run and results, known failures/blockers, and next concrete work. Do not report a phase complete based only on documentation or code comments.
