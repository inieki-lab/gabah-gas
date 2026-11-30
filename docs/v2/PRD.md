# Product Requirements Document — GABAH-V2

**Version:** 0.1 (foundation draft)  
**Date:** 30 November 2026  
**Status:** Proposed product baseline; implementation and acceptance pending.

## 1. Product vision
Provide one reliable internal platform for asset governance and related business administration. The system must be usable by all employees while exposing operational functions only to people with the required dynamic assignments and data scope.

## 2. Goals
- Establish a trusted, auditable asset register across all active locations.
- Support the asset lifecycle from acquisition/registration through assignment, loan, maintenance, transfer and retirement.
- Give employees a clear view of assets assigned to them and self-service actions they are eligible to perform.
- Support vendor, contract and software-licence administration where GABAH is the approved system of record.
- Provide role- and scope-aware dashboards, reports and exports.
- Let authorized administrators change roles, permissions, menus, module activation and data scope without code changes.
- Enforce least privilege consistently in UI, API, queries, exports and background jobs.

## 3. Non-goals
- Native helpdesk/ticket workflow.
- Native meeting-room reservation and meeting-documentation workflow.
- Vehicle booking.
- Replacement of ERP/accounting systems or claims of automatic ERP synchronization without a verified interface.
- A Windows/Linux endpoint inventory agent in the first release. Such an agent may be a later, separately threat-modelled integration.

## 4. Users and personas
All employees may have an account. The account profile is not the same thing as a permission role.

| Persona / assignment example | Expected access (subject to assignment and scope) |
|---|---|
| Employee | Personal dashboard, own assigned assets, eligible loan request/acknowledgement |
| IT asset operator | IT asset lifecycle across locations; only assigned operations |
| GA asset operator | GA-owned asset lifecycle; configurable read access to selected IT asset categories |
| Finance | Financial fields, depreciation/reconciliation and reports only when explicitly granted |
| ME / maintenance operator | Assigned asset maintenance functions; not automatically a ticket queue |
| Auditor / SPI | Scoped read-only records and reports |
| Contract/vendor operator | Vendor and contract operations assigned to the user |
| GABAH administrator | User, role, permission, menu, module, master data and configuration administration |
| Superadmin | Protected system-level authority and recovery controls |

These are examples, not hard-coded role names. Administrators must be able to create equivalent or different roles.

## 5. Functional requirements

### FR-01 Identity and user administration
- Create, edit, suspend, reactivate and retire user accounts.
- Store employee profile and organizational references separately from authorization roles.
- Support multiple role assignments per user, with optional validity periods and scope constraints.
- Preserve audit history for assignment changes.
- Prevent deletion or deactivation that would orphan the last usable system administrator.

### FR-02 Dynamic role administration
- Create, rename, activate, deactivate and retire roles.
- Assign permissions to roles and roles to users.
- Support multiple simultaneous roles per user.
- Support permission overrides only through an explicit, audited policy; avoid silent privilege escalation.
- Prevent removal of mandatory recovery authority.
- Never derive permissions solely from display name, job title, department label or location.

### FR-03 Permission and scope administration
Each grant must be expressible as resource, action, data scope, location scope and optional conditions/validity. Suggested actions: read, create, update, delete, approve, reject, assign, transfer, export and administer. Deny by default applies when no matching grant exists. The backend must evaluate the same policy for direct API calls as the UI.

### FR-04 Module and menu lifecycle
- Activate/deactivate modules independently of user roles.
- Configure module/menu visibility by role and, where justified, user assignment.
- A hidden menu must not be treated as a revoked API permission; both are controlled independently.
- Disabled modules must not expose operational create/update endpoints.
- Keep system recovery and audit controls protected from accidental deactivation.
- Record who changed a module, when, and the previous/new state.

### FR-05 Asset register
- Register assets with category, owner domain, physical location, custodian, condition, status, acquisition details and supporting documents as applicable.
- Distinguish owner domain from physical location.
- Support category taxonomy and configurable fields where safe.
- Enforce unique asset identifiers and server-side numbering rules.
- Support search, filtering, history and export with permission-aware field filtering.

### FR-06 Asset access by category
- Configure access for each role and asset category: no access, read, or manage (with granular actions).
- GA's IT asset visibility is configurable. Initial recommended baseline: read-only for IT laptops and desktop PCs; other IT categories default to no access until explicitly granted.
- IT's asset management scope covers IT-owned assets across all active locations.
- GA manages GA-owned assets only when assigned.
- A grant to view one IT category must not reveal other IT categories, documents, financial fields or records outside scope.
- Enforce this policy in list, detail, search, dashboard, report, export, attachment download and API routes.

### FR-07 Asset loans and handover
- Employees can request loans only for eligible assets.
- Prevent overlapping reservations/loans with transactional server-side validation.
- Approval routing follows the current owner domain and configured approval policy.
- Record handover and return evidence, including BAST where required.
- Do not rely on client-side availability checks as the authority.

### FR-08 Maintenance
- Maintain schedules, service history, work performed, costs, attachments and next-due dates for assets.
- Maintenance permissions are independent of ticket/helpdesk permissions.
- Maintenance workflows may be enabled per module and assignment.

### FR-09 Vendor and contract administration
- Maintain vendor records, contract terms, dates, values, documents, renewal alerts and links to relevant assets.
- Do not retain a native “create helpdesk ticket” action in V2.
- External application references may be stored only after an official target URL/identifier and ownership are confirmed.

### FR-10 Reports and dashboards
- Build dashboards from authorized data only.
- Remove ticket/meeting/vehicle metrics unless a verified integration is approved.
- Apply identical data scope to exports and downloadable reports.
- Record sensitive exports in audit logs.

### FR-11 Administration Control Panel
Provide sections for users; roles and permission matrix; user-role assignments; module/menu lifecycle; organizational units and job references; locations; asset owner domains and categories; asset numbering rules; notifications; audit log; export/reconciliation; system health/security; company/system settings; and backup/restore status. The final navigation may group sections, but every capability must be discoverable, permissioned and tested.

### FR-12 Auditability
Record actor, timestamp, action, target, previous/new values where appropriate, request correlation ID and outcome. Protect audit records from ordinary mutation.

## 6. Non-functional requirements
- Security: least privilege, secure session handling, CSRF protection where applicable, rate limiting, input validation, secrets outside source control.
- Reliability: PostgreSQL is authoritative; migrations are versioned and tested; no silent fallback that masks database failure in production.
- Performance: paginated queries, indexed scope predicates, bounded exports, measured response budgets.
- Accessibility/usability: responsive interface, clear empty/error/loading states, keyboard-accessible controls.
- Maintainability: TypeScript strictness where feasible, modular domain services, documented APIs and migrations.
- Operability: Docker Compose parity, health checks, structured logs, backup/restore runbooks.
- Privacy: collect only necessary employee information; apply retention and access controls to attachments and exports.

## 7. Acceptance criteria
- An administrator can create a new role without code changes and assign it to a user.
- A user can hold multiple roles with non-overlapping scopes.
- Deactivating a role/menu/module removes its effective access without leaving an API bypass.
- A GA test account sees only explicitly granted IT asset categories; category grants do not leak into search, reports or exports.
- IT test account can manage IT assets across locations but cannot automatically manage GA-owned assets.
- Employee account sees own assets and only eligible self-service functions.
- Finance, ME and Auditor permissions are independently configurable.
- Direct API tests confirm deny-by-default and object-level scope.
- Database migrations, backup and restore are rehearsed in an isolated environment.
- All acceptance results are tied to commit SHA and test run.

## 8. Open decisions
- Official names and owners of external ticketing, meeting and vehicle systems.
- Whether maintenance remains a GABAH system of record and exact scope.
- Authoritative employee/organizational data source and synchronization method.
- Official asset numbering standard (do not hard-code tentative formats).
- Retention and migration treatment for legacy ticket/meeting records.
- Approved financial reporting fields and Finance data scope.
- Whether and when endpoint inventory agent becomes a separate phase.
