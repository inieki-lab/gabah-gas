# GABAH-V2 — Legacy Documentation Migration & Source Inventory

**Review date:** 30 November 2026  
**Reviewed source:** `inieki-lab/gabah-gas` `main` at `9bb7fbed8b693159ef88c100e86748099f518320`  
**Scope:** repository tree and selected authoritative documents; this is an inventory snapshot, not a full code/security audit.

## 1. Important finding

The legacy documentation is not uniformly obsolete. Several documents already encode useful and recent decisions (especially Dynamic RBAC, owner/location separation, PostgreSQL authority, security guardrails and test strategy). Copying all Markdown unchanged would reintroduce conflicting product scope and stale assumptions. Deleting all old documentation would discard valuable technical evidence.

**V2 policy:** migrate only after classification and rewrite. Preserve the legacy repository as historical evidence. Do not delete legacy files as part of V2 preparation.

## 2. Product terminology and scope corrections

The legacy PRD title expands GABAH as “General Asset, Business & Automated Helpdesk” and includes ticketing and meeting reservation as native workflows. V2's product definition is **General Asset & Business Administration Hub** and excludes native helpdesk, meeting reservation and vehicle booking unless a later owner-approved decision reintroduces them.

The V2 scope change does not remove all employees from the user base. All employees remain eligible accounts; employee self-service remains in scope.

## 3. Documentation disposition matrix

| Legacy source | V2 disposition | Required treatment |
|---|---|---|
| `PRD.md` | REWRITE | Replace product vision/scope; retain verified asset, loan, contract and audit requirements; remove native ticket/meeting/vehicle promises. |
| `PROJECT-RULES.md` | ADAPT | Keep engineering guardrails, server-authoritative rules and stack; update repo/product naming and V2 scope. |
| `README.md` | REWRITE | New V2 overview, setup, architecture links, environment separation and truthful status. |
| `CHANGELOG.md` | ARCHIVE | Keep legacy history; start a new V2 changelog rather than copying old releases as V2 releases. |
| `docs/GABAH-DOCUMENTATION-CONTROL.md` | ADAPT | Keep authority/status/evidence governance; update source-of-truth hierarchy for V2. |
| `docs/IMPLEMENTATION-TRUTH-REGISTER.md` | ARCHIVE + REBASELINE | Legacy baseline only; create a new V2 register after source copy and code audit. |
| `docs/PROJECT-CONTEXT.md` | ADAPT | Retain owner-approved organizational rules; remove superseded workflows and verify every dated decision. |
| `docs/PRIMARY-ROLE-AND-LOCATION-MAPPING.md` | REWRITE | Dynamic role model; location is not role; no closed business-role catalogue. |
| `docs/architecture/RBAC.md` | ADAPT | Preserve useful policy findings; redesign/verify dynamic grants, multiple roles, scope, category access and API enforcement. |
| `docs/architecture/MODULE-LIFECYCLE.md` | ADAPT | Retain global module lifecycle semantics; add per-role menu visibility and backend enforcement distinction. |
| `docs/architecture/ARCHITECTURE.md` | ADAPT | Retain modular monolith, stack and persistence decisions after source verification. |
| `docs/architecture/DATABASE-DESIGN.md` | REBASELINE | Derive from actual V2 migrations; do not treat legacy schema description as current truth. |
| `docs/architecture/API-DESIGN.md` | REBASELINE | Generate from retained V2 routes; exclude native ticket/meeting APIs. |
| `docs/architecture/DECISIONS.md` | ADAPT | Carry only decisions still valid; mark superseded and record V2 decision IDs. |
| `docs/product/REQUIREMENTS.md` | REWRITE | V2 requirements must match this PRD and explicit scope exclusions. |
| `docs/product/BUSINESS-RULES.md` | ADAPT | Preserve owner/location, asset, loan and contract rules; remove ticket/meeting-specific rules from active V2 scope. |
| `docs/asset/ASSET-NUMBERING.md` | ADAPT | Retain configurability/atomicity; corporate numbering standard remains pending formal confirmation. |
| `docs/design/DESIGN-SYSTEM.md` | RETAIN AFTER REVIEW | Keep if UI tokens/components remain in V2; verify against actual frontend. |
| `docs/testing/MASTER-TEST-STRATEGY.md` | ADAPT | Retain Docker/PG and test gates; remove ticket/meeting persona workflows and add V2 acceptance tests. |
| `docs/testing/UAT.md`, `UAT-DYNAMIC-RBAC-ADDENDUM.md` | ADAPT | Keep applicable asset, admin and RBAC scenarios; remove excluded workflows; add category/scope and module-negative tests. |
| `docs/audits/*` | ARCHIVE + REBASELINE | Historical evidence; do not claim findings remain current until re-run against V2 commit. |
| `docs/progress/*` | ARCHIVE | Keep chronology in legacy repo; create concise V2 worklog with exact commits and evidence. |
| `docs/security/*` | ADAPT + REVERIFY | Re-run checks against V2 dependencies, routes, headers, uploads, sessions and deployment. |
| `docs/ops/*` | ADAPT | Keep safe operational practices; rewrite names, compose project, DB/volumes, URLs and deployment instructions for isolation. |
| `.agents/skills/*`, `AGENTS.md` | REVIEW | Retain useful contributor rules only after removing stale scope and checking instructions for conflicts. |

## 4. Source-level product inventory observed

The repository tree contains:
- React/TypeScript/Vite frontend and Express/TypeScript backend.
- PostgreSQL/Docker Compose runtime and migration/test scripts.
- Native ticket route group and meeting-room/room-reservation route groups in the legacy server.
- Asset, loan, maintenance, licence, vendor, contract, reports and administration domains.
- A substantial existing automated verification catalogue, including asset scope, dynamic RBAC, module lifecycle, user administration, loans, contracts, dashboard scope and ticket-specific checks.

This confirms that ticketing and meeting booking are not merely menu links in the legacy code. Their route/service/permission/notification/test dependencies must be inventoried before removing them from the V2 source. Hiding navigation alone is not an adequate extraction.

## 5. V2 exclusion/removal checklist

Before removing an excluded domain from V2 source:
- [ ] Identify frontend pages, navigation entries, lazy imports and dashboard widgets.
- [ ] Identify API route mounts, controllers, service methods, schemas and validators.
- [ ] Identify database tables, migrations, foreign keys, triggers and seed data.
- [ ] Identify notifications, scheduler jobs, templates, email/Telegram integrations and audit event types.
- [ ] Identify cross-domain references (for example contract-to-ticket links).
- [ ] Identify permissions, role templates, module registry entries and feature flags.
- [ ] Identify tests, scripts, fixtures, demo data and documentation references.
- [ ] Decide data retention/export separately; do not drop tables or delete historical data by default.
- [ ] Run dependency/build checks after removal and add tests proving excluded routes are not mounted.
- [ ] Verify reports and dashboard aggregates no longer imply native excluded workflows.

## 6. Repository hygiene before copying

Never copy blindly:
- `.env` files, secrets, API tokens, private keys, production database dumps or session material.
- User uploads, generated state snapshots, local databases, logs or test credentials.
- Build output, `node_modules`, caches or local editor state.
- Unreviewed GitHub Actions secrets/configuration assumptions.

Review `.gitignore`, `.dockerignore`, Docker Compose volumes, deployment scripts, CI workflows and environment variable defaults. Preserve `.env.example` only after checking it contains placeholders and safe defaults.

## 7. Limits of this review

This review inspected the source tree and selected documents from the legacy main branch. It did not run the code, CI, database migrations, browser UAT or a full dependency/security scan. It does not certify that any V2 code path is implemented or production-ready.

## 8. Next audit work

1. Copy reviewed source into the new successor repository when repository creation is available.
2. Generate exact route/page/service/schema/test inventories from that copy.
3. Build a dependency graph for ticket and meeting removal.
4. Rebaseline dynamic RBAC from source and tests, including GA category-level configurable access.
5. Establish a clean V2 build and Docker/PostgreSQL smoke test before feature changes.
