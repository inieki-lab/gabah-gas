import fs from 'node:fs';
import assert from 'node:assert/strict';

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
