#!/usr/bin/env node
/**
 * Read-only inventory of the legacy user_sessions table.
 *
 * Run only against an isolated, protected backup/restore rehearsal database:
 *   GABAH_INVENTORY_DATABASE_URL='postgres://...' npm run inventory:legacy-user-sessions
 *
 * This script never selects, logs, exports, or copies token values, user IDs,
 * IP addresses, or user-agent strings. It performs no writes.
 */
import pg from 'pg';

const connectionString = process.env.GABAH_INVENTORY_DATABASE_URL;
if (!connectionString) {
  console.error('Set GABAH_INVENTORY_DATABASE_URL to an isolated backup/restore rehearsal database. No default/live target is used.');
  process.exit(2);
}

const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
let inTransaction = false;

try {
  await client.connect();
  await client.query('BEGIN READ ONLY');
  inTransaction = true;
  await client.query("SET LOCAL statement_timeout = '10s'");
  await client.query("SET LOCAL lock_timeout = '3s'");

  const tableResult = await client.query(
    "SELECT to_regclass('public.user_sessions') IS NOT NULL AS table_exists",
  );
  const tableExists = tableResult.rows[0]?.table_exists === true;

  if (!tableExists) {
    await client.query('COMMIT');
    inTransaction = false;
    console.log(JSON.stringify({
      table: 'public.user_sessions',
      table_exists: false,
      token_values_read: false,
      database_mutated: false,
      note: 'Legacy table is absent in this database.',
    }, null, 2));
  } else {
    const columnResult = await client.query(
      "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'user_sessions' ORDER BY ordinal_position",
    );
    const columns = columnResult.rows.map(row => row.column_name);
    const required = ['user_id', 'created_at', 'expires_at'];
    const missing = required.filter(name => !columns.includes(name));

    if (missing.length) {
      await client.query('ROLLBACK');
      inTransaction = false;
      console.log(JSON.stringify({
        table: 'public.user_sessions',
        table_exists: true,
        schema_status: 'unexpected',
        missing_columns: missing,
        token_values_read: false,
        database_mutated: false,
      }, null, 2));
      process.exitCode = 3;
    } else {
      const stats = await client.query(`
        SELECT
          COUNT(*)::bigint AS row_count,
          COUNT(DISTINCT user_id)::bigint AS distinct_user_count,
          COUNT(*) FILTER (WHERE expires_at <= NOW())::bigint AS expired_rows,
          COUNT(*) FILTER (WHERE expires_at > NOW())::bigint AS unexpired_rows,
          COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '7 days')::bigint AS older_than_7_days,
          COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '30 days')::bigint AS older_than_30_days,
          COUNT(*) FILTER (WHERE created_at < NOW() - INTERVAL '90 days')::bigint AS older_than_90_days,
          MIN(created_at) AS oldest_created_at,
          MAX(created_at) AS newest_created_at,
          MIN(expires_at) AS earliest_expiry,
          MAX(expires_at) AS latest_expiry
        FROM public.user_sessions
      `);
      const row = stats.rows[0];
      await client.query('COMMIT');
      inTransaction = false;
      console.log(JSON.stringify({
        table: 'public.user_sessions',
        table_exists: true,
        schema_status: 'recognized',
        columns,
        row_count: Number(row.row_count),
        distinct_user_count: Number(row.distinct_user_count),
        expired_rows: Number(row.expired_rows),
        unexpired_rows: Number(row.unexpired_rows),
        older_than_7_days: Number(row.older_than_7_days),
        older_than_30_days: Number(row.older_than_30_days),
        older_than_90_days: Number(row.older_than_90_days),
        oldest_created_at: row.oldest_created_at,
        newest_created_at: row.newest_created_at,
        earliest_expiry: row.earliest_expiry,
        latest_expiry: row.latest_expiry,
        token_values_read: false,
        database_mutated: false,
        next_step: 'Review only on a protected backup/restore rehearsal database; do not purge/drop until backup, restore rehearsal, rollback review, and owner approval are recorded.',
      }, null, 2));
    }
  }
} catch (error) {
  if (inTransaction) await client.query('ROLLBACK').catch(() => {});
  console.error('Legacy session inventory failed. Token values and query parameters were not logged.');
  if (error?.code) console.error('PostgreSQL error code:', error.code);
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}
