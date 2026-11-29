# Runbook — Legacy `user_sessions` Inventory and Retirement Gate

**Status:** inventory tooling and source-contract verification are implemented. No production inventory, row purge, or table drop has been performed. Issue #293 remains open pending a protected backup/restore rehearsal and owner approval.

## Purpose

Migration `002_gabah_auth_hardening.sql` created `public.user_sessions` with a raw `token` column. The current application keeps active sessions in process memory and does not read/write this legacy table. Existing databases may still contain rows from older releases.

## Safety rules

- Never inspect, export, print, copy, or attach token values.
- Never run the inventory against a live production database.
- First restore an encrypted, access-controlled backup into an isolated rehearsal database.
- Restrict access to the rehearsal database and its logs/artifacts; do not enable external integrations.
- Do not update, delete, truncate, rename, or drop the table until the backup/restore rehearsal, rollback assessment, deployment compatibility review, and explicit owner approval are recorded.
- No automatic migration purges or drops this table.

## Read-only inventory

Run only against the isolated restored database:

```bash
GABAH_INVENTORY_DATABASE_URL='postgresql://<rehearsal-user>:<password>@<isolated-host>:5432/<restored-db>' npm run inventory:legacy-user-sessions
```

The script:
- requires an explicit `GABAH_INVENTORY_DATABASE_URL` (no default target);
- opens a read-only transaction with statement and lock timeouts;
- checks table existence and expected column names;
- reports aggregate row counts, distinct-user count, expired/unexpired counts, age buckets, and created/expiry time ranges;
- never selects token values, user IDs, IP addresses, or user-agent strings;
- performs no database writes.

Record only the aggregate JSON output in the controlled change record. Do not include connection strings or credentials.

## Runtime dependency verification

CI runs `npm run test:legacy-user-sessions-inventory` to ensure current runtime source has no SQL read/write dependency on `user_sessions` and the inventory tool remains read-only and aggregate-only.

CR-04/CR-05 PostgreSQL integration also verifies:
- migration 002 creates the legacy schema;
- normal cookie login succeeds;
- the current runtime leaves `user_sessions` row count at zero in a fresh database.

## Retirement decision gate

Before any cleanup:
1. Complete and record the protected backup/restore rehearsal.
2. Review inventory counts and timestamp ranges without token values.
3. Confirm all supported deployments and rollback releases use memory-only sessions and do not depend on `user_sessions`.
4. Confirm session invalidation/re-authentication behavior and the documented restart behavior.
5. Obtain explicit owner approval for a bounded expiry/revocation and removal plan.
6. Test the proposed cleanup on the rehearsal database, including restore/rollback.
7. Only then prepare a separate reviewed migration/operational change. This PR does not perform the cleanup.

## Current disposition

The legacy table is retained. The CI test database is disposable and contains no production records. Production row inventory and any purge/drop decision remain outstanding under issue #293.
