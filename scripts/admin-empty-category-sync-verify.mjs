import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import crypto from 'node:crypto';
import net from 'node:net';
import { spawn } from 'node:child_process';

const source = fs.readFileSync(new URL('../src/components/modals/AdministrationModal.tsx', import.meta.url), 'utf8');
const stateStart = source.indexOf('const [categories, setCategories] = useState<any[]>([]);');
assert.ok(stateStart >= 0, 'category state must start empty instead of containing demo records');

const fetchStart = source.indexOf('const fetchMasterData = async () => {');
const fetchEnd = source.indexOf('const handleAddCategorySubmit', fetchStart);
assert.ok(fetchStart >= 0 && fetchEnd > fetchStart, 'master-data fetch block must exist');
const fetchBlock = source.slice(fetchStart, fetchEnd);
assert.match(fetchBlock, /if \(Array\.isArray\(liveCats\)\)\s*\{\s*const mapped = liveCats\.map/,
  'an empty authoritative category array must still be mapped and synchronized');
assert.doesNotMatch(fetchBlock, /liveCats\.length\s*>\s*0/,
  'empty API results must not leave stale or fabricated category values in the UI');
assert.match(fetchBlock, /setCategories\(mapped\)/,
  'mapped server category list must replace local state');

console.log('PASS | Administration category list has no fabricated demo defaults');
console.log('PASS | empty server category list replaces local state with an empty list');
console.log('PASS | category list is populated only from the authoritative API response');

const server = fs.readFileSync(new URL('../server.ts', import.meta.url), 'utf8');
const categoryRouteStart = server.indexOf("app.get('/api/taxonomy/categories'");
const categoryRouteEnd = server.indexOf("app.post('/api/taxonomy/categories'", categoryRouteStart);
assert.ok(categoryRouteStart >= 0 && categoryRouteEnd > categoryRouteStart, 'category GET route must exist');
const categoryRoute = server.slice(categoryRouteStart, categoryRouteEnd);
assert.match(categoryRoute, /const source = Array\.isArray\(db\.categories\) \? db\.categories : \[\];/,
  'category GET must return the authoritative empty master instead of canonical demo fallback');
assert.doesNotMatch(categoryRoute, /CANONICAL_TAXONOMY/,
  'category GET must not substitute canonical demo records for an empty master');
const resolveRouteStart = server.indexOf("app.post('/api/taxonomy/resolve'");
const resolveRouteEnd = server.indexOf("app.get('/api/assets/create-options'", resolveRouteStart);
assert.ok(resolveRouteStart >= 0 && resolveRouteEnd > resolveRouteStart, 'taxonomy resolve route must exist');
const resolveRoute = server.slice(resolveRouteStart, resolveRouteEnd);
assert.match(resolveRoute, /if \(categoryCatalog\.length === 0\)[\s\S]*res\.status\(409\)/,
  'taxonomy resolve must fail closed when the authoritative category master is empty');
assert.doesNotMatch(resolveRoute, /CANONICAL_TAXONOMY/,
  'taxonomy resolve must not fall back to demo categories when the master is empty');

const persistence = fs.readFileSync(new URL('../server/persistence.ts', import.meta.url), 'utf8');
assert.match(persistence, /if \(Array\.isArray\(state\.categories\)\) db\.categories = state\.categories;/,
  'an explicitly persisted empty category master must survive hydration/restart');
assert.doesNotMatch(persistence, /if \(Array\.isArray\(state\.categories\) && state\.categories\.length > 0\)/,
  'empty persisted category master must not be ignored in favor of the bootstrap seed');

const taxonomy = fs.readFileSync(new URL('../server/taxonomy.ts', import.meta.url), 'utf8');
const normalizerStart = taxonomy.indexOf('export function normalizeCategoryMaster(');
const normalizerEnd = taxonomy.indexOf('export const CANONICAL_TAXONOMY', normalizerStart);
assert.ok(normalizerStart >= 0 && normalizerEnd > normalizerStart, 'category master normalizer must exist');
const normalizer = taxonomy.slice(normalizerStart, normalizerEnd);
assert.match(normalizer, /if \(!Array\.isArray\(list\)\) return CANONICAL_TAXONOMY/,
  'only missing/non-array legacy state may use bootstrap fallback');
assert.match(normalizer, /return out;/,
  'an explicit empty array must remain empty after normalization');
assert.doesNotMatch(normalizer, /out\.length > 0 \? out : CANONICAL_TAXONOMY/,
  'normalization must not repopulate an explicitly empty master');

console.log('PASS | category API returns [] when the authoritative master is empty');
console.log('PASS | explicitly empty category master survives persistence hydration');

const services = fs.readFileSync(new URL('../server/services.ts', import.meta.url), 'utf8');
const createAssetStart = services.indexOf('static async createAsset(');
const createAssetEnd = services.indexOf('// Enforce Corporate Rules:', createAssetStart);
assert.ok(createAssetStart >= 0 && createAssetEnd > createAssetStart, 'asset creation service must exist');
const createAsset = services.slice(createAssetStart, createAssetEnd);
assert.match(createAsset, /const categoryCatalog = Array\.isArray\(db\.categories\) \? db\.categories : \[\];/,
  'asset creation must use the authoritative category master without canonical fallback');
assert.match(createAsset, /if \(categoryCatalog\.length === 0\)[\s\S]*Master kategori aset masih kosong/,
  'asset creation must fail closed when the authoritative category master is empty');
assert.doesNotMatch(createAsset, /categoryCatalog = [\s\S]{0,180}CANONICAL_TAXONOMY/,
  'asset creation must not resurrect canonical categories after an intentional empty master');

console.log('PASS | new asset API fails closed when the authoritative category master is empty');

console.log('PASS | category normalizer distinguishes missing legacy state from explicit empty master');

console.log('PASS | taxonomy resolve API fails closed when the authoritative category master is empty');


// Disposable live HTTP/restart proof using file-store mode. The CI runner is
// isolated; preserve and restore its snapshot so this test cannot leak state.
async function availablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      if (!address || typeof address === 'string') {
        probe.close(() => reject(new Error('Unable to allocate a test port')));
        return;
      }
      probe.close(error => error ? reject(error) : resolve(address.port));
    });
  });
}
async function waitForServer(base, child, getLog) {
  for (let i = 0; i < 100; i++) {
    if (child.exitCode !== null) throw new Error('GABAH test server exited early: ' + getLog().slice(-2500));
    try {
      const response = await fetch(base + '/api/health', { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch { /* wait for boot */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('GABAH test server did not become healthy: ' + getLog().slice(-2500));
}
async function stopServer(child) {
  const hasExited = () => !child || child.exitCode !== null || child.signalCode !== null;
  if (hasExited()) return;
  child.kill('SIGTERM');
  await Promise.race([
    new Promise(resolve => child.once('exit', resolve)),
    new Promise(resolve => setTimeout(resolve, 5000)),
  ]);
  if (!hasExited()) {
    child.kill('SIGKILL');
    await Promise.race([
      new Promise(resolve => child.once('exit', resolve)),
      new Promise(resolve => setTimeout(resolve, 5000)),
    ]);
  }
}
async function liveRequest(base, method, route, { token, body } = {}) {
  const response = await fetch(base + route, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Cookie: token } : {}),
      ...(token && !['GET', 'HEAD', 'OPTIONS'].includes(method) ? { Origin: base } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  });
  let json = {};
  try { json = await response.json(); } catch { /* empty body */ }
  return { status: response.status, json, cookie: response.headers.get('set-cookie') || '' };
}

const stateFile = path.resolve('server/data/gabah_state.json');
fs.mkdirSync(path.dirname(stateFile), { recursive: true });
const originalSnapshot = fs.existsSync(stateFile) ? fs.readFileSync(stateFile, 'utf8') : null;
const testPassword = crypto.randomBytes(18).toString('base64url');
const testEnv = {
  ...process.env,
  NODE_ENV: 'development',
  DATABASE_URL: '',
  GABAH_APP_MODE: 'development',
  GABAH_INITIAL_ADMIN_PASSWORD: testPassword,
  GABAH_INITIAL_USER_PASSWORD: testPassword,
  GABAH_TEST_PASSWORD: '',
};
let child = null;
let logs = '';
try {
  fs.writeFileSync(stateFile, JSON.stringify({ categories: [] }), 'utf8');
  const port = await availablePort();
  const base = 'http://127.0.0.1:' + port;
  const boot = () => {
    logs = '';
    child = spawn(process.execPath, ['--import', 'tsx', 'server.ts'], {
      env: { ...testEnv, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', chunk => { logs += chunk.toString(); });
    child.stderr.on('data', chunk => { logs += chunk.toString(); });
    return waitForServer(base, child, () => logs);
  };
  await boot();
  const login = await liveRequest(base, 'POST', '/api/auth/login', {
    body: { email: 'admin@foodstation.co.id', password: testPassword },
  });
  assert.equal(login.status, 200, 'disposable Superadmin login must succeed');
  const token = login.cookie.split(';', 1)[0];
  assert.ok(token, 'login must issue an authenticated session cookie');

  const emptyMaster = await liveRequest(base, 'GET', '/api/taxonomy/categories', { token });
  assert.equal(emptyMaster.status, 200);
  assert.deepEqual(emptyMaster.json.data, [], 'GET must return the intentionally empty category master');

  const resolve = await liveRequest(base, 'POST', '/api/taxonomy/resolve', {
    token, body: { nameOrCode: 'HLT' },
  });
  assert.equal(resolve.status, 409, 'taxonomy resolve must not expose bootstrap fallback categories');

  const create = await liveRequest(base, 'POST', '/api/assets', {
    token, body: { category_name_or_code: 'HLT', name: 'Asset must not be created without category master' },
  });
  assert.equal(create.status, 409, 'asset create must fail closed while category master is empty');

  await stopServer(child);
  child = null;
  await boot();
  const loginAfterRestart = await liveRequest(base, 'POST', '/api/auth/login', {
    body: { email: 'admin@foodstation.co.id', password: testPassword },
  });
  assert.equal(loginAfterRestart.status, 200, 'Superadmin must be able to sign in after test restart');
  const tokenAfterRestart = loginAfterRestart.cookie.split(';', 1)[0];
  const afterRestart = await liveRequest(base, 'GET', '/api/taxonomy/categories', { token: tokenAfterRestart });
  assert.equal(afterRestart.status, 200);
  assert.deepEqual(afterRestart.json.data, [], 'explicitly empty category master must survive process restart');
  console.log('PASS | live HTTP category GET/resolve/asset-create behavior with an empty master');
  console.log('PASS | empty category master remains empty after a full application restart');
} finally {
  await stopServer(child);
  if (originalSnapshot !== null) fs.writeFileSync(stateFile, originalSnapshot, 'utf8');
  else if (fs.existsSync(stateFile)) fs.rmSync(stateFile, { force: true });
}
