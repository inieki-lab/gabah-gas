import assert from 'node:assert/strict';
import fs from 'node:fs';

const app = fs.readFileSync('src/App.tsx', 'utf8');
const api = fs.readFileSync('src/services/gabahApi.ts', 'utf8');

assert.doesNotMatch(app, /from '\.\/data\/mockData'/,
  'authoritative API collections must not start from mock/demo datasets');
assert.match(app, /useState<Vendor\[]>\(\[\]\)/,
  'vendor collection must start empty until the backend responds');
assert.match(app, /useState<KnowledgeArticle\[]>\(\[\]\)/,
  'knowledge base must start empty until the backend responds');
assert.match(app, /useState<MaintenanceSchedule\[]>\(\[\]\)/,
  'maintenance collection must start empty until the backend responds');

const start = app.indexOf('const refreshData = useCallback(async () => {');
const end = app.indexOf('\n  }, []);', start);
assert.ok(start >= 0 && end > start, 'refreshData must exist');
const refresh = app.slice(start, end);

assert.match(refresh, /Promise\.allSettled\(/,
  'collection requests must be isolated so one failed endpoint does not discard all successful responses');
assert.doesNotMatch(refresh, /\.catch\(\(\) => \[\]\)/,
  'network/server failures must not be converted into successful empty collections');
assert.match(refresh, /status === 401[\s\S]*handleSessionExpired/,
  '401 must invalidate the authenticated view');
assert.match(refresh, /status === 403[\s\S]*setter\(\[\]\)/,
  '403 must clear data that the current persona is not allowed to see');
assert.match(refresh, /setter\(result\.value\)/,
  'a successful empty API response must replace stale values with the authoritative empty list');
assert.match(refresh, /failedSources\.push\(label\)/,
  'non-authorization failures must be reported instead of silently appearing empty');
assert.match(app, /Sebagian data belum berhasil dimuat/,
  'the portal must show a persistent data-loading warning');
assert.match(app, /onClick=\{\(\) => void refreshData\(\)\}/,
  'the data-loading warning must offer a working retry action');

assert.match(api, /setTimeout\(\(\) => controller\.abort\(\), 15_000\)/,
  'every standard API request must have a finite 15-second timeout');
assert.match(api, /signal: options\.signal \|\| controller\.signal/,
  'per-call abort signals must be preserved while standard requests receive a timeout');
assert.match(api, /timeoutError\.code = 'REQUEST_TIMEOUT'/,
  'API timeout must have an explicit error code for diagnosis');
assert.match(api, /finally \{\s*clearTimeout\(timeoutId\);\s*\}/,
  'API timeout timer must always be cleaned up');

console.log('Authoritative collection loading: PASS (no demo fallback, isolated failures, visible retry, bounded API requests).');
