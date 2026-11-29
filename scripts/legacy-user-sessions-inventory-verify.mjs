import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const runtimeFiles = [
  'server.ts',
  'server/auth.ts',
  'server/persistence.ts',
  'server/runtime-hardening.ts',
];
const runtimeSql = /\b(?:FROM|JOIN|INTO|UPDATE|DELETE\s+FROM|TRUNCATE\s+TABLE)\s+["']?user_sessions\b/i;
for (const path of runtimeFiles) {
  const source = read(path);
  assert.doesNotMatch(source, runtimeSql, path + ' must not read or write legacy user_sessions');
}

const inventory = read('scripts/legacy-user-sessions-inventory.mjs');
assert.match(inventory, /BEGIN READ ONLY/);
assert.match(inventory, /to_regclass\('public\.user_sessions'\)/);
assert.match(inventory, /COUNT\(\*\)/);
assert.match(inventory, /COUNT\(DISTINCT user_id\)/);
assert.match(inventory, /expired_rows/);
assert.match(inventory, /older_than_30_days/);
assert.doesNotMatch(inventory, /SELECT\s+token\b/i,
  'inventory must never select token values');
assert.doesNotMatch(inventory, /console\.(?:log|error)\([^\n]*token\s*[,)]/i,
  'inventory must never log token values');
assert.doesNotMatch(inventory, /\b(?:INSERT|UPDATE|DELETE|DROP|TRUNCATE)\s+(?:INTO\s+|FROM\s+|TABLE\s+)?user_sessions\b/i,
  'inventory must not mutate or drop the legacy table');
assert.match(inventory, /GABAH_INVENTORY_DATABASE_URL/,
  'inventory must require an explicit protected target, never a default database');

const migration = read('server/migrations/002_gabah_auth_hardening.sql');
assert.match(migration, /CREATE TABLE IF NOT EXISTS user_sessions/);
assert.match(migration, /token VARCHAR\(128\) NOT NULL UNIQUE/);

console.log('PASS | current runtime source has no user_sessions read/write dependency');
console.log('PASS | inventory is explicit-target, read-only, aggregate-only, and never selects token values');
console.log('PASS | legacy schema provenance remains migration 002; no cleanup/drop is implied');
