# GABAH — Legacy user_sessions Inventory and Retirement Gate

- Date: 30 November 2026
- Related issue: #293
- Base: `main`
- Branch: `fix/legacy-user-sessions-inventory`
- Status: read-only inventory tool, source-contract regression, disposable PostgreSQL integration, and runbook added; exact-head CI pending.

## Confirmed state

- Migration 002 created `public.user_sessions` with a raw `token` column and indexes.
- Current runtime sessions are process-memory only. Current source does not read/write this table.
- Existing production databases may still contain rows from older releases; no production inventory has been run.
- No purge, truncate, table rename, or drop is included in this work.

## Changes

- Add `npm run inventory:legacy-user-sessions`, requiring an explicit `GABAH_INVENTORY_DATABASE_URL`.
- Inventory uses a read-only transaction and reports only table existence, aggregate row counts, distinct-user count, expiry counts, age buckets, and timestamp ranges.
- It never selects or logs token values, user IDs, IP addresses, or user-agent strings.
- Add source-contract regression that prevents runtime SQL read/write references to `user_sessions`.
- Extend CR-04/CR-05 to run the inventory against its disposable PostgreSQL database and verify login leaves the legacy table empty.
- Add runbook with backup/restore, rollback, and owner-approval gates.
- Update Database Design, Decisions, Implementation Truth Register, and Changelog.

## Safety boundary

- No live production token or database was accessed.
- No legacy row was read individually or copied.
- No data was deleted, expired, updated, or dropped.
- Production inventory remains an operator-controlled step on an isolated restored backup.
- Cleanup/table removal remains a separate change requiring explicit owner approval and rollback rehearsal.

## Validation

- Static source contract and inventory-script safety checks are registered in CI.
- PostgreSQL integration executes the actual inventory CLI against the disposable test database.
- Exact-head CI pending.
- Login/logout, Bearer, restart re-authentication, and revocation regressions remain required CI gates.
