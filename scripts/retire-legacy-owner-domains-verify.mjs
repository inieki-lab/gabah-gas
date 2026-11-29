import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const db = read('server/db.ts');
const persistence = read('server/persistence.ts');
const taxonomy = read('server/taxonomy.ts');
const contracts = read('server/contracts.ts');
const server = read('server.ts');
const contractUi = read('src/components/modals/CreateContractModal.tsx');
const assetOptionsRoute = server.slice(server.indexOf("app.get('/api/assets/create-options'"), server.indexOf("app.get('/api/assets/:id'"));
const migration = read('server/migrations/051_retire_sc_pibc_owner_domains.sql');

for (const code of ['SC', 'PIBC']) {
  const seed = db.match(new RegExp("\\{ code: '" + code + "',[^\\n]+\\}"));
  assert.ok(seed, code + ' legacy owner seed must remain present for history');
  assert.match(seed[0], /is_active: false/,
    code + ' must be seeded as an inactive legacy owner domain');
}
assert.match(persistence, /code === 'SC' \|\| code === 'PIBC'[\s\S]*is_active: false/,
  'older persisted snapshots must not reactivate legacy location-owner codes');
assert.match(taxonomy, /is_active: raw\.is_active !== false && !\['SC', 'PIBC'\]\.includes/,
  'legacy owner categories remain readable but are inactive for new assets');
assert.match(migration, /UPDATE divisions[\s\S]*UPPER\(BTRIM\(code\)\) IN \('SC', 'PIBC'\)[\s\S]*is_active = FALSE/);
assert.match(migration, /UPDATE asset_categories AS category[\s\S]*category\.owner_division_id = owner_division\.id[\s\S]*UPPER\(BTRIM\(owner_division\.code\)\) IN \('SC', 'PIBC'\)[\s\S]*category\.is_active IS DISTINCT FROM FALSE/);
assert.doesNotMatch(migration, /DELETE\s+FROM|UPDATE\s+(assets|contracts|users)\b/i,
  'retirement migration must not delete or rewrite historical business records');

assert.match(contracts, /ownerDivision === 'SC' \|\| ownerDivision === 'PIBC'[\s\S]*statusCode: 409/,
  'direct contract creation must reject legacy location owner codes');
assert.match(server, /normCode === 'SC' \|\| normCode === 'PIBC'[\s\S]*status\(409\)/,
  'division API must not recreate SC/PIBC as new owner domains');
const deleteStart = server.indexOf("app.delete('/api/master/divisions/:code'");
const deleteEnd = server.indexOf("\n  });", deleteStart);
assert.ok(deleteStart >= 0 && deleteEnd > deleteStart, 'division delete route must exist');
assert.match(server.slice(deleteStart, deleteEnd), /code === 'SC' \|\| code === 'PIBC'[\s\S]*status\(409\)/,
  'legacy location owner records must be retained, not deleted');
const contractOwnerPickerUsesServerScopes = contractUi.includes('gabahApi.getContractCreateOptions()')
  && contracts.includes('division.is_active === false')
  && contracts.includes("code === 'SC' || code === 'PIBC'");
assert.ok(contractUi.includes('row.is_active !== false') || contractOwnerPickerUsesServerScopes,
  'contract owner picker must hide inactive legacy owners either locally or through the scoped server endpoint');
assert.match(assetOptionsRoute, /owner\.is_active !== false/,
  'asset owner create-options must hide inactive legacy owner domains');

console.log('PASS | SC/PIBC remain stored but inactive as owner domains');
console.log('PASS | legacy snapshots cannot reactivate SC/PIBC');
console.log('PASS | SC/PIBC-owned taxonomy categories are inactive for new assets');
console.log('PASS | migration preserves historical assets/contracts/users and only retires master choices');
console.log('PASS | direct contract and division APIs reject legacy location owner codes');
console.log('PASS | contract and asset owner pickers use active owner masters');
