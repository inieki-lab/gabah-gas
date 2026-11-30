# GABAH-V2 — Architecture Decision & Target Design

**Status:** Proposed; validate against source before implementation  
**Date:** 30 November 2026

## 1. Technology decision
Keep the current TypeScript stack for V2's first production release:
- React + TypeScript + Vite frontend.
- Node.js + TypeScript + Express API and domain services.
- PostgreSQL as authoritative database.
- Docker Compose as the consistent app/database runtime.

### Why not Rust now?
Rust is a strong systems language, but replacing the existing full-stack TypeScript application would require rewriting authentication, API, domain logic, migrations, tests, deployment and operational tooling. It does not inherently solve dynamic RBAC, product scope drift, inconsistent menus or missing regression coverage.

A rewrite would increase delivery and migration risk. Keep Rust as a possible future choice for an isolated agent/collector or performance-critical service only after profiling demonstrates a need and the service boundary is defined.

## 2. Target logical architecture
- Presentation: React pages, navigation and forms. UI derives visibility from effective permissions but is never the security boundary.
- API: Express routes with authentication, request validation, authorization middleware and stable error contracts.
- Application/domain services: asset lifecycle, loans, maintenance, licenses, contracts, reporting and administration.
- Authorization service: central policy evaluator for resource/action/scope and field-level filtering.
- Persistence: PostgreSQL migrations, constraints, transactions and indexes.
- Audit/observability: structured logs, security events, audit records, health checks.
- Runtime: isolated Docker Compose environment per stage.

Avoid a large rewrite into microservices. Start with a modular monolith and clear domain boundaries; split a service only when operational or scaling evidence justifies it.

## 3. Data and security boundaries
- V2 must have its own database, credentials, Docker volumes and deployment namespace.
- No V2 development or UAT environment may connect to legacy production data.
- Secrets must not be committed.
- PostgreSQL is authoritative; production must fail visibly when persistence or migrations fail.
- All object access must be authorized server-side.
- Attachments and exports require the same scope enforcement as records.
- Use transactions for loan availability, approvals and lifecycle state transitions.
- Migrations must be additive/reversible where feasible and tested against a disposable copy.

## 4. Domain boundaries
Initial domains: Identity and access administration; Asset register and lifecycle; Employee self-service; Asset loans and handover; Asset maintenance; Software licences; Vendors and contracts; Reports and audit.

Ticket/helpdesk, meeting reservation and vehicle booking are not V2-owned domains. Legacy data must be handled under a separate retention/migration decision. Do not delete historical tables as a shortcut to removing a menu.

## 5. Integration boundary
No external system name, URL, SSO, API or deep link may be invented. For every approved integration document system owner, process owner, authoritative data source, authentication, API contract, failure behavior, data classification, retention, audit and manual fallback. Until verified, describe a system as external/unintegrated.

## 6. Deployment and operations
- Docker Compose with distinct project name, app service, PostgreSQL service, network and persistent volumes.
- Separate environment files per stage; never reuse production secrets in development/UAT.
- Health/readiness checks distinguish app readiness from DB readiness.
- Backup schedule, retention and restore test evidence are mandatory before production.
- Container runs non-root with least privilege and bounded writable paths where supported.
- No destructive down-with-volumes in operational instructions.
- CI: install, lint, typecheck, unit tests, integration tests, build, migration checks and security checks.

## 7. Architecture quality gates
- No hidden client-only authorization.
- No direct SQL/data access in UI.
- No business permission based only on role display string.
- No module route without backend permission tests.
- No migration without upgrade and rollback/recovery strategy.
- No production cutover without restore rehearsal.
