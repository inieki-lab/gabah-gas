import fs from 'node:fs';
import assert from 'node:assert/strict';
const source = fs.readFileSync('src/services/gabahService.ts', 'utf8');
const header = fs.readFileSync('src/components/HeaderNavbar.tsx', 'utf8');
assert.ok(source.includes('static isSuperAdmin(user?: UserProfile): boolean'));
assert.ok(source.includes("user.is_superadmin === true"));
assert.ok(source.includes("user.role_keys?.includes('superadmin') === true"));
assert.ok(source.includes("user.permission_keys.includes('*') || user.permission_keys.includes(permission)"));
assert.ok(source.includes("this.hasEffectivePermission(user, 'assets.update')"));
assert.ok(source.includes("this.hasEffectivePermission(user, 'loans.approve')"));
assert.ok(source.includes("this.hasEffectivePermission(user, key)"));
const auditor = source.indexOf('static canApproveLoan(');
assert.ok(source.slice(auditor, auditor + 220).includes('this.isReadOnly(user)'), 'Auditor remains deny-write');
assert.match(header, /isSuperadmin \? \(/, 'Account directory must only render for Superadmin');
assert.match(header, /Direktori akun hanya dapat diakses Superadmin/, 'Non-Superadmin receives a privacy-safe account menu state');
assert.match(header, /\{\(allUsers \|\| \[\]\)\.map\(user =>/, 'Registered account list remains available inside the Superadmin-only branch');
console.log('PASS: Superadmin and wildcard permissions are consistent; account directory is hidden from non-Superadmin users.');
const app = fs.readFileSync('src/App.tsx', 'utf8');
assert.match(app, /useRef/);
assert.match(app, /const dataRefreshGeneration = useRef\(0\)/);
assert.match(app, /const generation = dataRefreshGeneration\.current/);
assert.match(app, /generation !== dataRefreshGeneration\.current/);
assert.match(app, /if \(generation === dataRefreshGeneration\.current\) setIsLoading\(false\)/);
assert.match(app, /const results = await Promise\.allSettled\(\[[\s\S]*?gabahApi\.getUsers\(\)[\s\S]*?gabahApi\.getMovements\(\)/, 'Authenticated collections load independently without converting failures into empty arrays');
assert.match(app, /const unauthorized = results\.find\(result =>[\s\S]*?result\.reason as any\)\?\.status === 401[\s\S]*?throw unauthorized\.reason/, 'Any unauthorized collection response expires the authenticated view before other data is committed');
assert.match(app, /const recoverDataRequestFailure = \(error: any\) => \{\s*if \(error\?\.status === 401\) throw error;/);
assert.match(app, /const handleSessionExpired = \(\) => \{[\s\S]*setCurrentUser\(null\)[\s\S]*setViewMode\('login'\)/);
assert.match(app, /const \[allUsers, setAllUsers\] = useState<UserProfile\[]>\(\[\]\)/);
assert.match(app, /dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(targetUser\)/);
assert.match(app, /onLoginSuccess=\{\(u\) => \{\s*(?:sessionExpiredHandled\.current = false;\s*)?dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(u\)/);
assert.match(app, /if \(me\) \{\s*(?:sessionExpiredHandled\.current = false;\s*)?dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(me\)/);
assert.ok(app.includes('setActiveModuleKeys(null)'));
assert.ok(app.includes('setModuleStatusLoadFailed(false)'));
assert.match(app, /dataRefreshGeneration\.current \+= 1;\s*clearRoleScopedData\(\);\s*setCurrentUser\(null\)/);
for (const state of ['setAssets([])', 'setLoans([])', 'setTickets([])', 'setAuditLogs([])', 'setAllUsers([])', 'setVendors([])', 'setKnowledgeBase([])', 'setMaintenanceSchedules([])', 'setMeetingRooms([])', 'setRoomReservations([])', 'setContracts([])', 'setMovements([])']) {
  assert.ok(app.includes(state), `Identity reset must clear ${state}`);
}
for (const transient of ["setSelectedAssetForDetail(null)","setSelectedAssetForEdit(null)","setSelectedAssetForQr(null)","setSelectedLoanForBast(null)","setPreselectedTicketAssetId(undefined)","setContractForLinkedTicket(null)","setLinkedTicketContractId(undefined)","setIsCreateAssetModalOpen(false)","setIsCreateLoanModalOpen(false)","setIsCreateTicketModalOpen(false)","setIsCreateContractModalOpen(false)","setIsChangePasswordOpen(false)","setIsAssetImportOpen(false)","setIsScannerModalOpen(false)","setIsGlobalSearchOpen(false)","setIsAdministrationModalOpen(false)"]) {
  assert.ok(app.includes(transient), `Identity reset must clear transient state ${transient}`);
}
console.log('PASS: role switch, login, and logout clear role-scoped data and invalidate stale in-flight refreshes.');
