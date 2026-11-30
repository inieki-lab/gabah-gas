# GABAH V2 — Source Baseline & Conflict Register

**Review date:** 30 November 2026  
**Legacy source:** `inieki-lab/gabah-gas` branch `main`  
**Source SHA:** `9bb7fbed8b693159ef88c100e86748099f518320`  
**V2 preparation branch:** `v2/foundation-docs`  
**Status:** Inventory from Git tree and selected document inspection. No code execution, build, migration run, or browser test was performed for this review.

## 1. Why this register exists

The legacy repository is a useful source for V2, but it is not a clean V2 implementation. Product scope, frontend navigation, backend routes, SQL migrations, notifications, tests, and documentation must be reconciled together. This register records concrete source evidence so that future cleanup is not based on assumptions.

## 2. Repository baseline observed

The source tree contains:
- Frontend entry and application shell: `src/App.tsx`, `src/main.tsx`, `src/components/Sidebar.tsx`, `src/navigation/roleNavigation.ts`.
- Domain views for assets, personal assets, loans, maintenance, licences, vendors, contracts, knowledge base, reports, dashboard, tickets and meeting rooms.
- Backend domain services and policy modules including `server/services.ts`, `server/rbac-policy.ts`, `server/role-capabilities.ts`, `server/persistence.ts`, `server/numbering.ts`, authentication, notifications and runtime hardening.
- SQL migrations under `server/migrations/`, including asset, loan, contracts, dynamic RBAC, module lifecycle, room reservation, ticket-related and audit/security changes.
- A substantial verification suite under `scripts/`, covering asset lifecycle, RBAC, module lifecycle, dashboard scope, loans, contracts, notifications, user administration, tickets, and meeting-room reservations.

This is a source-tree inventory only. Presence of a file or route does not prove that the workflow is correct, secure, or production-tested.

## 3. Confirmed V2 exclusion dependencies

The following legacy artifacts prove that excluded workflows are implemented beyond navigation and therefore require dependency-led removal from V2:

| Domain | Frontend evidence | Migration / test evidence | V2 action |
|---|---|---|---|
| Helpdesk tickets | `TicketsView.tsx`, `CreateTicketModal.tsx`, ticket-related actions/components | `036_dynamic_rbac_auditor_ticket_create_deny.sql`, `044_pibc_me_helpdesk_queue.sql`, `046_dynamic_me_queue_capability.sql`, `047_me_ticket_assignment_permission.sql`; multiple `ticket-*-verify` scripts | Exclude native ticket intake, queue, assignment, SLA and ticket notifications; inspect cross-domain references before removing |
| Meeting / room reservation | `MeetingRoomsView.tsx`, `CreateRoomReservationModal.tsx`, `MeetingMasterSettingsModal.tsx`, reservation slip UI | `015_room_reservations.sql`, `034_dynamic_rbac_room_reservation_capabilities.sql`, `099_room_reservation_collision_lock.sql`, `105_room_reservation_exclusion_constraint.sql`; room/reservation verification scripts | Exclude native meeting booking and meeting documentation; preserve legacy records separately |
| Ticket-linked contract action | `ContractsView.tsx` is a known cross-domain integration point from prior source inspection | Contract domain and ticket domain coexist | Remove ticket action from contract UI/service only after exact reference and tests are inventoried |

The source also contains `SlaTimer.tsx`. Do not delete SLA-related code solely by filename: determine whether it is exclusively helpdesk SLA or shared with asset/maintenance service commitments.

## 4. Important documentation conflicts / freshness risks

1. **Legacy PRD is not the V2 product definition.** It includes “Automated Helpdesk” and native ticket/meeting scope. V2 PRD must remain authoritative for the successor.
2. **Legacy implementation truth register is historical.** Its stated baseline is 24 November 2026 at `57b69b3`, while the reviewed current legacy main tree is 30 November 2026 at `9bb7fbed`. Do not treat the old register as the current implementation truth for V2.
3. **Chronological worklogs are not current specifications.** Keep them for traceability in the legacy repository; summarize only verified and still-applicable decisions into V2 docs.
4. **Old route/schema documentation must be regenerated from retained V2 source.** Do not copy legacy API or DB documentation as if it describes V2.
5. **Numbering standard remains a decision.** Preserve current/historical numbering evidence; do not hard-code tentative company patterns.
6. **Role names and job labels must not become authorization constants.** The V2 design requires dynamic roles, permissions and scopes; inspect and isolate legacy compatibility code rather than copying it as the new policy.

## 5. Required extraction sequence

Do not remove a workflow by deleting only its menu entry. For each excluded domain, complete this sequence:

1. Build a symbol-level dependency inventory: frontend routes/views/modals, API route mounts, controllers, service methods, validators, permission keys and notification templates.
2. Identify database tables, constraints, triggers, migrations and cross-domain foreign keys/references. Preserve migration history; do not rewrite or delete historical migrations.
3. Identify dashboard/report aggregates, search indexing, global search, audit event types, scheduled jobs, email/Telegram notifications and external integrations.
4. Identify tests, scripts, fixtures, seeds, demo records and documentation references.
5. Decide separately whether legacy data is retained in the old repository, exported, or migrated. No destructive deletion by default.
6. Remove the domain from the V2 working tree in a controlled branch and add negative tests proving its API routes and menu entries are absent.
7. Run fresh-install and upgrade migration tests, build, security checks and role-based browser UAT.

## 6. V2 scope guardrails reaffirmed

- In scope: asset register/lifecycle, employee asset self-service, asset loans and BAST, approved maintenance register, licence inventory, vendors/contracts, scoped reports, dynamic administration and audit.
- Out of scope: native helpdesk/ticketing, meeting-room booking/documentation and vehicle booking.
- All employees may remain GABAH users; removing a workflow does not remove employee accounts.
- A role is dynamic and distinct from job title, organizational unit, physical location and asset owner.
- IT/GA category visibility is configurable by role and category. Initial defaults are proposals, not hard-coded permanent rules.
- The company asset-numbering standard is still pending formal confirmation.
- Legacy production data and the legacy repository remain protected; V2 must use isolated database, secrets, volumes and deployment resources.

## 7. Evidence and limitations

- Evidence source: GitHub recursive tree for legacy `main` at the SHA above and selected V2/legacy documentation reads.
- No source files were changed by this review.
- No CI run, build, typecheck, test script, database migration, Docker startup or browser UAT was executed.
- This register is an inventory and risk map, not a security certification or production-readiness claim.

## 8. Next work items

- [ ] Inspect actual route mount table and map every route to auth middleware, permission checks and service authorization.
- [ ] Inspect schema migration inventory and classify ticket/meeting dependencies versus shared infrastructure.
- [ ] Inspect frontend menu registry and dashboard routing against the V2 scope.
- [ ] Build role/persona × module × action × data-scope acceptance matrix.
- [ ] Prepare a source-copy manifest that excludes secrets, generated state, local DBs, uploads and build artifacts.
- [ ] Move the reviewed source into the successor repository once repository creation is available; keep this preparation branch as the audit record.
