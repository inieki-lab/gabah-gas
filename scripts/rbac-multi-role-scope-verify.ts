import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveDivisionScopeAuthority, type UserRbacPolicy } from '../server/rbac-policy';

const policy = (roleKey: string, scopes: UserRbacPolicy['scopes']): UserRbacPolicy => ({
  roleKey,
  roleName: roleKey,
  isSuperadmin: false,
  permissions: new Set(['assets.read', 'assets.update']),
  scopes,
});
const scope = (type: UserRbacPolicy['scopes'][number]['type'], value: string | null, module: string | null = 'assets') => ({
  type,
  value,
  module,
});

const itExcept = policy('role_it_except', [scope('all', null), scope('division_except', 'IT')]);
const gaExcept = policy('role_ga_except', [scope('all', null), scope('division_except', 'GA')]);
const union = resolveDivisionScopeAuthority([itExcept, gaExcept], 'assets');
assert.equal(union.all, true);
assert.equal(union.excludedDivisions.size, 0,
  'two roles excluding different owners collectively grant both through the other role');
assert.equal(union.divisions.has('IT'), false);
assert.equal(union.divisions.has('GA'), false);

const itOnlyExcluded = resolveDivisionScopeAuthority([itExcept], 'assets');
assert.equal(itOnlyExcluded.all, true);
assert.deepEqual([...itOnlyExcluded.excludedDivisions], ['IT']);

const explicitOverride = resolveDivisionScopeAuthority([
  itExcept,
  policy('role_it_explicit', [scope('division', 'it')]),
], 'assets');
assert.equal(explicitOverride.all, true);
assert.equal(explicitOverride.divisions.has('IT'), true);
assert.equal(explicitOverride.excludedDivisions.has('IT'), false,
  'an explicit owner grant overrides an exclusion');

const unrestrictedPlusRestricted = resolveDivisionScopeAuthority([
  itExcept,
  policy('role_unrestricted', [scope('all', null)]),
], 'assets');
assert.equal(unrestrictedPlusRestricted.excludedDivisions.size, 0,
  'an unrestricted role must not inherit another role\'s exclusion');

const moduleIsolated = resolveDivisionScopeAuthority([
  policy('role_contracts_only', [scope('all', null, 'contracts'), scope('division_except', 'IT', 'contracts')]),
], 'assets');
assert.equal(moduleIsolated.all, false, 'contracts scope must not leak into assets');

const globalModuleScope = resolveDivisionScopeAuthority([
  policy('role_global_scope', [scope('all', null, null)]),
], 'assets');
assert.equal(globalModuleScope.all, true, 'null module scope remains a global grant');

const divisionOnly = resolveDivisionScopeAuthority([
  policy('role_ga', [scope('division', 'ga')]),
], 'assets');
assert.equal(divisionOnly.all, false);
assert.deepEqual([...divisionOnly.divisions], ['GA']);

const policySource = fs.readFileSync('server/rbac-policy.ts', 'utf8');
const servicesSource = fs.readFileSync('server/services.ts', 'utf8');
assert.match(policySource, /if \(type === 'division'\)[\s\S]*resolveDivisionScopeAuthority\(policies, module\)/,
  'hasRbacScope must use the shared per-role union resolver');
assert.match(servicesSource, /export function assetVisibleUnderDynamicScopes[\s\S]*resolveDivisionScopeAuthority\(policies, 'assets'\)/,
  'asset read visibility must use the same per-role owner-scope union');
assert.match(servicesSource, /export function getDynamicAssetWriteAuthority[\s\S]*resolveDivisionScopeAuthority\(getUserRbacPolicies\(String\(user\.id\)\), 'assets'\)/,
  'asset write authority must use the same per-role owner-scope union');

console.log('Multi-role owner-scope union: PASS');
