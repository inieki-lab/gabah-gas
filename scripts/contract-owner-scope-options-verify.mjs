import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const contracts = read('server/contracts.ts');
const server = read('server.ts');
const api = read('src/services/gabahApi.ts');
const modal = read('src/components/modals/CreateContractModal.tsx');
const integration = read('scripts/cr04-cr05-verify.mjs');

const methodStart = contracts.indexOf('getCreateOptions(actor: ServerUser)');
const methodEnd = contracts.indexOf('listContracts(user: ServerUser)', methodStart);
assert.ok(methodStart >= 0 && methodEnd > methodStart, 'contract create-options service must exist');
const method = contracts.slice(methodStart, methodEnd);
assert.match(method, /canCreateContract\(actor\)/, 'create options require contracts.create');
assert.match(method, /division\.is_active === false/, 'inactive owner domains must be excluded');
assert.match(method, /code === 'SC' \|\| code === 'PIBC'/, 'legacy location codes must be excluded');
assert.match(method, /isSuperadminActor\(actor\)/, 'Superadmin may select all active owner domains');
assert.match(method, /hasRbacScope\(String\(actor\.id\), 'division', code, 'contracts'\)/,
  'PostgreSQL owner options must use effective contracts division scopes');
assert.match(method, /hasLegacyContractDivisionScope\(actor, code\)/,
  'file-store compatibility must remain fail-closed to the actor division');

const routeStart = server.indexOf("app.get('/api/contracts/create-options'");
const routeEnd = server.indexOf("app.get('/api/contracts'", routeStart);
assert.ok(routeStart >= 0 && routeEnd > routeStart, 'scoped create-options route must precede contract ID route');
const route = server.slice(routeStart, routeEnd);
assert.match(route, /requireRbacPermission\(req, res, 'contracts\.create'\)/);
assert.match(route, /ContractDomainService\.getCreateOptions\(actor\)/);
assert.match(api, /getContractCreateOptions\(\)[\s\S]*\/api\/contracts\/create-options/);
assert.match(modal, /gabahApi\.getContractCreateOptions\(\)/,
  'contract form must use the server-authoritative scoped owner endpoint');
assert.doesNotMatch(modal, /gabahApi\.getDivisions\(\)/,
  'contract form must not treat the full organization master as the actor owner choices');
assert.match(modal, /disabled=\{ownerDomainsLoading \|\| ownerDomains\.length <= 1\}/,
  'non-admin users with multiple explicit scopes must be able to select among them');
assert.match(modal, /options\.length === 1 \? options\[0\]\.code : ''/,
  'multiple allowed owners require explicit selection if the current division is not among them');
assert.match(modal, /Daftar pilihan dibatasi oleh permission dan scope owner efektif akun ini/);
assert.match(integration, /multiScopeCodes\.join\(','\) === 'GA,IT'/);

console.log('PASS | contract create-options are filtered by effective owner scopes');
console.log('PASS | API requires contracts.create and returns server-authoritative owner choices');
console.log('PASS | contract UI supports all explicitly granted owner scopes, not only currentUser.division');
console.log('PASS | PostgreSQL integration covers a user with multiple contract owner scopes');
