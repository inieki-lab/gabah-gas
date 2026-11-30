# Administration Control Panel & Dynamic RBAC — GABAH-V2

**Status:** Target specification  
**Date:** 30 November 2026

## 1. Core model
Do not collapse these concepts into one role field:
1. User identity: employee account, authentication state and profile.
2. Organization: unit, job title/level and reporting relationship.
3. Role: reusable bundle of permissions, defined by administrators.
4. Assignment: which user has which role, optionally with validity and scope.
5. Permission: resource + action.
6. Data scope: which records/categories/domains can be accessed.
7. Location scope: where the permitted records physically belong.
8. Module lifecycle: whether a product module is operationally enabled.
9. Menu visibility: which navigation entries are shown to a user.

A location such as HO, PIBC, RPC/SC, Pangsub or Kantor Perawatan is not automatically a role or asset owner. Supply Chain naming must use the approved current name RPC where appropriate; legacy aliases must be reconciled, not silently reinterpreted.

## 2. Role lifecycle
Administrators can create roles with unique stable keys and editable names; edit descriptions/status; grant/revoke permissions; assign roles to multiple users; assign multiple roles to one user; set validity dates and optional scope; deactivate/retire roles without deleting audit history; and inspect affected users before retirement.

Role deletion is a controlled archival operation. A role referenced by historical audit events must not be physically erased. Role names are labels, not authorization logic. Never implement conditions such as checking whether a role display name equals GA as the sole access control.

## 3. Permission model
A permission grant is conceptually subject assignment + resource + action + scope + conditions.

Suggested actions: read, create, update, delete, approve, reject, assign, transfer, handover, return, export and administer.

Suggested resources are registered from product domains, not hard-coded in the UI. Examples: assets, asset_loans, maintenance, licenses, vendors, contracts, reports, users, roles and module_registry.

Do not expose wildcard grants casually. System-level grants require protected administrative policy and audit.

## 4. Scope model
Support independently:
- Own employee records/assets assigned to self.
- Records assigned to the user.
- Asset owner domain (IT, GA or another configured owner domain).
- Asset category (laptop, desktop, server, network device, printer, etc.).
- Physical location (one, several or all authorized locations).
- Explicit record scope where necessary.

A user may have a read grant for one category and a manage grant for a different category. Read access must not imply create/update/delete/approve/export.

### GA and IT baseline policy
- GA access to IT assets is configurable, not hard-coded.
- Initial recommended default: GA may read IT laptops and desktop PCs only.
- Other IT categories default to no access until an administrator grants a specific category.
- Admin may grant read or manage per category only where business policy approves it.
- IT manages IT-owned assets across all active locations.
- GA manages GA-owned assets when assigned.
- No rule should infer asset ownership from location alone.

This policy must be enforced on the server for list/detail/search, attachment download, dashboards, reports, exports and all mutations.

## 5. Menu and module controls
- Module activation is a product-wide lifecycle state.
- Menu visibility is a navigation preference derived from permission and module state.
- Action permissions remain authoritative on the backend.
- If a module is inactive, reject its operational API operations with a stable error response; do not only hide its menu.
- Preserve audit/history and administrative recovery paths.
- Avoid allowing the last administrator to disable the only recovery module.

## 6. Administration sections
Recommended groups:
- People & Access: Users, Roles, Permission Matrix, Assignments.
- Organization & Reference: Units, Job references, Locations, Asset Owner Domains, Asset Categories.
- Asset Governance: Numbering Rules, Asset Status/Condition, Loan Approval Policy, Maintenance Parameters.
- Platform Controls: Module Lifecycle, Menu Policy, Notifications, System Settings.
- Assurance: Audit Log, Export/Reconciliation, System Health, Backup/Restore Evidence.

This grouping can differ visually, but every capability needs an explicit owner, permission and test.

## 7. Authorization evaluation
- Deny by default.
- Resolve active user assignments and active role grants on the server.
- Intersect role grants with assignment scope and object/data scope.
- Apply explicit deny rules if supported; define precedence unambiguously.
- Do not trust client-supplied role, owner, location, category or user ID.
- Re-check authorization at mutation time inside the transaction where object state may change.
- Prevent IDOR by verifying object scope for every requested identifier.
- Filter fields as well as rows; a read grant to an asset must not expose restricted financial or personal fields.
- Cache only with reliable invalidation on role/assignment/permission changes.

## 8. Required security tests
- User with no grant cannot access module API directly.
- Hidden menu does not create an authorization bypass.
- Deactivated role loses effective access.
- Multiple roles combine only according to documented grant semantics.
- Scope intersection prevents cross-location and cross-category leakage.
- GA with laptop read grant cannot read server/network/software/license records.
- GA read grant cannot mutate, approve, transfer, delete or export unless separately granted.
- IT cannot mutate GA assets unless separately assigned.
- Employee cannot read another employee's assigned asset by changing an ID.
- Disabled module rejects direct API calls.
- Last Superadmin/recovery administrator cannot be accidentally removed.
- Every permission change is auditable.
