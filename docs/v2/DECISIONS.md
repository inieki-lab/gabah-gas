# GABAH-V2 — Architecture & Product Decision Log

Record date, decision, rationale, impact and superseding decision. New decisions must not silently contradict earlier approved decisions.

| ID | Date | Decision | Status |
|---|---|---|---|
| V2-001 | 2026-11-30 | GABAH-V2 is the successor product based on reviewed GABAH-GAS source, not a greenfield rewrite. | Proposed |
| V2-002 | 2026-11-30 | Keep React/TypeScript + Node.js/Express + PostgreSQL + Docker Compose for first V2 release; no full Rust rewrite. | Proposed |
| V2-003 | 2026-11-30 | Ticket/helpdesk, meeting reservation/documentation and vehicle booking are outside V2 native product scope unless re-approved. | Proposed |
| V2-004 | 2026-11-30 | All employees remain users; account profile, organization, role, permission and data scope are separate concepts. | Proposed |
| V2-005 | 2026-11-30 | Roles and menu/module access are dynamic and administrator-configurable; role names are not authorization logic. | Proposed |
| V2-006 | 2026-11-30 | Asset-category access for GA to IT assets is configurable. Initial default recommendation is read-only for IT laptops/desktops and no access to other categories until granted. | Proposed |
| V2-007 | 2026-11-30 | IT asset management scope spans all active locations; physical location does not determine owner domain. | Proposed |
| V2-008 | 2026-11-30 | V2 uses isolated database, secrets, volumes and deployment namespace; never share legacy production database. | Proposed |
| V2-009 | 2026-11-30 | No destructive legacy data deletion or migration without backup, retention decision, approval and tested rollback. | Proposed |
| V2-010 | 2026-11-30 | Production merge requires CI, automated security/RBAC regression and persona UAT evidence. | Proposed |

## Pending approvals and evidence
- Confirm official external ticketing, meeting and vehicle systems and their owners.
- Confirm which asset maintenance workflows remain native.
- Confirm retention and migration approach for legacy tickets and reservations.
- Confirm authoritative organizational/employee data source.
- Confirm asset numbering standard; no tentative pattern is hard-coded.
- Confirm Finance data visibility and approval boundaries.
- Confirm whether endpoint inventory collection is a later phase.
