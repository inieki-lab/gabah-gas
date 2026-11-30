# GABAH-V2 — Product Foundation

**Status:** Foundation specification / pre-implementation  
**Date:** 30 November 2026  
**Source baseline:** inieki-lab/gabah-gas, branch main  
**Successor repository target:** inieki-lab/gabah-v2 (not yet created)

## Purpose
GABAH-V2 is the successor product for asset governance and business administration at PT Food Station Tjipinang Jaya (Perseroda). It is based on the existing GABAH-GAS source, but its product scope, documentation, menus, permissions, data model and deployment boundaries must be deliberately cleaned up.

This directory is the V2 product source of truth while the successor repository is being prepared. It does not claim that the V2 codebase or repository has already been created.

## Product boundary
GABAH-V2 is intended to own:
- Asset register and lifecycle, including assignment, transfer, condition and disposal workflows as approved.
- Employee self-service for viewing assigned assets and eligible asset-loan requests/acknowledgements.
- Asset loan, approval, handover evidence/BAST and return.
- Asset maintenance register, schedules, history and costs where GABAH is the approved system of record.
- Software licence inventory and renewal tracking where no other authoritative register exists.
- Vendor and contract administration.
- Asset, financial and operational reports subject to data scope.
- Dynamic administration: users, roles, permissions, menus, modules, locations, organizational references, numbering rules, notifications, audit and system health.

Out of scope for V2 unless formally re-approved:
- Helpdesk ticket intake/queue/SLA workflow.
- Meeting-room booking and meeting documentation workflow.
- Vehicle booking workflow.
- Rebuilding external applications inside GABAH or pretending that integrations exist before they are verified.

All employees remain eligible GABAH users. Ordinary employees are not removed merely because ticketing or meeting workflows move elsewhere.

## Non-negotiable product principles
1. Preserve and improve the existing product; do not rewrite from zero without evidence that a subsystem must be replaced.
2. Dynamic roles: administrators can create, rename, activate/deactivate and retire roles without code changes.
3. Dynamic permissions: separate module/menu visibility, actions, data scope and location scope.
4. Authorization is enforced by the backend on every protected operation; hiding a menu is not security.
5. A user may have multiple role assignments and explicit scoped assignments.
6. Organization, job title, role, asset owner domain and physical location are distinct concepts.
7. GA access to IT assets is configurable by asset category and scope; the initial baseline can be read-only for laptops and desktops, but is not a hard-coded permanent limitation.
8. IT asset custodianship spans all active company locations. Location does not determine asset ownership.
9. No production data deletion or destructive migration without backup, retention decision, approval and tested rollback.
10. No merge to the production branch until CI and role-based UAT pass.

## Technology decision
Retain the existing stack for the first V2 delivery:
- Frontend: React + TypeScript + Vite.
- Backend: Node.js + TypeScript + Express (existing service boundary).
- Database: PostgreSQL.
- Runtime: Docker Compose for consistent development, UAT and deployment.

Do not migrate the application to Rust as part of the V2 foundation. Rust would add a full rewrite/migration burden without addressing the current product and authorization gaps. Reconsider Rust only for a separately measured performance-critical component with a clear operational benefit.

## Repository and environment boundary
The intended successor repository is inieki-lab/gabah-v2. The legacy repository must remain intact as a reference until V2 has passed acceptance. V2 must use a separate database, secrets, volumes, deployment project name and environment configuration. Never point V2 at the legacy production database during development.

Repository creation is pending because the connected GitHub operations currently available in this session do not expose a repository-create or fork action. These documents are being prepared on a dedicated branch in the source repository and must be copied into the successor repository when it is created.

## Delivery gates
- G0: product scope and repository boundary approved.
- G1: source inventory, sensitive-data review, dependency and license review.
- G2: clean V2 baseline builds and runs in isolated Docker environment.
- G3: dynamic RBAC and administration pass automated security tests.
- G4: asset, loan, maintenance, contract and reporting workflows pass persona UAT.
- G5: migration rehearsal, backup/restore, security review and production readiness.
- G6: production deployment and monitored cutover.

No gate is considered passed without a commit SHA and recorded test evidence.

## Preparation evidence

- [Legacy source baseline and conflict register](./SOURCE-BASELINE-AND-CONFLICT-REGISTER.md) — concrete source-tree evidence, excluded-workflow dependencies, documentation freshness risks, extraction sequence and review limitations.
- [Legacy documentation migration map](./LEGACY-DOCUMENTATION-MIGRATION-MAP.md) — disposition of existing documentation before V2 migration.
