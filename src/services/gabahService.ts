import { Asset, AssetStatus, AssetCondition, Loan, Ticket, UserProfile, UserRole, RoomReservation, MeetingFacilityItem } from '../types';
import { parseLoanDateTimestamp } from '../../shared/loan-datetime';

/**
 * Currency Formatter (IDR)
 */
export function formatRupiah(amount: number): string {
  if (isNaN(amount)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/**
 * Date Formatter
 */
export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

/**
 * DateTime Formatter
 */
export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return '-';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return dateString;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Calculate Remaining Days until Expiry
 */
export function calculateDaysRemaining(expiryDate: string | null | undefined): number {
  if (!expiryDate) return 0;
  const diff = new Date(expiryDate).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

/**
 * Asset Depreciation Calculator (Straight-Line Method)
 * Supports passing either an Asset object or individual numerical parameters.
 */
export function calculateDepreciation(
  assetOrPrice: number | Partial<Asset>,
  purchaseDateArg?: string,
  usefulLifeYearsArg?: number
) {
  let price = 0;
  let purchaseDateStr = new Date().toISOString();
  let usefulLifeYears = 4;

  if (typeof assetOrPrice === 'object' && assetOrPrice !== null) {
    price = assetOrPrice.purchase_price || assetOrPrice.price || 0;
    purchaseDateStr = assetOrPrice.purchase_date || new Date().toISOString();
    if (assetOrPrice.category_type === 'GA' || assetOrPrice.owner_division === 'GA') {
      usefulLifeYears = 8; // Vehicles and furniture typical life
    } else {
      usefulLifeYears = 4; // IT equipment typical life
    }
  } else {
    price = Number(assetOrPrice) || 0;
    purchaseDateStr = purchaseDateArg || new Date().toISOString();
    usefulLifeYears = usefulLifeYearsArg || 4;
  }

  const start = purchaseDateStr ? new Date(purchaseDateStr) : new Date();
  const now = new Date();
  const elapsedMonths = Math.max(0, (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth()));
  const usefulLifeMonths = Math.max(1, usefulLifeYears * 12);
  const monthlyDepreciation = price / usefulLifeMonths;
  const accumulatedDepreciation = Math.min(price, monthlyDepreciation * elapsedMonths);
  const netBookValue = Math.max(0, price - accumulatedDepreciation);
  const remainingMonths = Math.max(0, usefulLifeMonths - elapsedMonths);
  const depreciationPercentage = price > 0 ? Math.min(100, Math.round((accumulatedDepreciation / price) * 100)) : 0;

  return {
    netBookValue,
    currentValue: netBookValue,
    accumulatedDepreciation,
    monthlyDepreciation,
    elapsedMonths,
    ageMonths: elapsedMonths,
    remainingMonths,
    usefulLifeYears,
    usefulLifeMonths,
    depreciationPercentage,
  };
}

/**
 * CSV Exporters
 */

/**
 * Trigger a client-side CSV file download.
 * Uses UTF-8 BOM (\uFEFF) + CRLF so the file opens correctly in
 * Microsoft Excel (including koma-desimal lokal) tanpa import wizard.
 */
export function downloadCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (v: string | number | null | undefined) => {
    const s = String(v ?? '');
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.map(escapeCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Minimal RFC-4180 CSV parser (menangani quoted cell, "," di dalam nilai,
 * dan \r\n / \n line ending) untuk fitur IMPORT data dari Excel/CSV.
 */
export function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; }
        else { inQuotes = false; }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      cell = '';
      if (row.some(c => c.trim() !== '')) rows.push(row);
      row = [];
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some(c => c.trim() !== '')) rows.push(row);
  return rows;
}

export function exportAssetsToCsv(assets: Asset[]) {
  downloadCsv(
    `gabah_assets_${new Date().toISOString().split('T')[0]}.csv`,
    ['Nomor Aset', 'Nomor Accurate', 'Nama Aset', 'Divisi Pemilik', 'Kategori', 'Kondisi', 'Status', 'Lokasi', 'Penanggung Jawab', 'Harga Beli'],
    assets.map(a => [
      a.asset_number,
      a.corporate_asset_number || '-',
      a.name,
      a.owner_division,
      a.category_type,
      a.condition,
      a.status,
      a.location,
      a.assigned_to?.name || '-',
      a.purchase_price || 0,
    ])
  );
}

export function exportLoansToCsv(loans: Loan[]) {
  downloadCsv(
    `gabah_loans_${new Date().toISOString().split('T')[0]}.csv`,
    ['Nomor Peminjaman', 'Nomor Aset', 'Nama Aset', 'Peminjam', 'Divisi/Dept', 'Mulai', 'Batas Waktu', 'Status'],
    loans.map(l => [
      l.loan_number,
      l.asset_number,
      l.asset_name,
      l.borrower_name,
      l.borrower_department,
      l.start_date,
      l.due_date,
      l.status,
    ])
  );
}

export function exportTicketsToCsv(tickets: Ticket[]) {
  downloadCsv(
    `gabah_tickets_${new Date().toISOString().split('T')[0]}.csv`,
    ['Nomor Tiket', 'Judul', 'Kategori (Divisi)', 'Prioritas', 'Status', 'Pelapor', 'Departemen', 'Target SLA (Jam)'],
    tickets.map(t => [
      t.ticket_number,
      t.title,
      t.category,
      t.priority,
      t.status,
      t.reporter_name,
      t.reporter_department,
      t.sla_hours,
    ])
  );
}

export function exportMaintenanceToCsv(schedules: any[]) {
  downloadCsv(
    `gabah_maintenance_${new Date().toISOString().split('T')[0]}.csv`,
    ['Kode Jadwal', 'Aset', 'Nomor Aset', 'Divisi', 'Frekuensi', 'Tgl Pelaksanaan', 'Status', 'Teknisi / Rekanan', 'Estimasi Biaya'],
    schedules.map(s => [
      s.schedule_code,
      s.asset_name || '',
      s.asset_number || '-',
      s.owner_division,
      s.frequency,
      s.scheduled_date,
      s.status,
      s.technician_name || s.vendor_name || '-',
      s.estimated_cost || 0,
    ])
  );
}

/**
 * Export daftar pengguna/pegawai (untuk backup master data pegawai
 * atau sebagai template dasar IMPORT massal).
 */
export function exportUsersToCsv(users: any[]) {
  downloadCsv(
    `gabah_pegawai_${new Date().toISOString().split('T')[0]}.csv`,
    ['Nama', 'Email', 'Peran (Role)', 'Divisi', 'Departemen', 'Telepon', 'Status'],
    users.map(u => [
      u.name,
      u.email,
      u.role,
      u.division || '',
      u.department || '',
      u.phone || '',
      u.is_active === false ? 'Nonaktif' : 'Aktif',
    ])
  );
}

/**
 * Unduh TEMPLATE IMPORT PEGAWAI (CSV siap diisi di Excel).
 * Baris kedua adalah contoh format yang benar.
 */
export function downloadUsersImportTemplate() {
  downloadCsv(
    'template_import_pegawai_gabah.csv',
    ['Nama', 'Email', 'Role Utama', 'Divisi Referensi (Opsional)', 'Departemen', 'Telepon', 'Kode Jabatan', 'ID Unit', 'ID Lokasi Kantor'],
    [['Contoh Pegawai (hapus sebelum impor)', 'contoh@foodstation.co.id', 'Karyawan', 'Umum', 'Operasional', '', 'STAF', '', '']]
  );
}

/**
 * Parse hasil upload CSV/Excel pegawai menjadi payload siap kirim ke
 * POST /api/users/bulk-import. Baris pertama dianggap header.
 * Kembalikan daftar error per baris agar admin bisa memperbaiki file.
 */
export function parseUsersImportCsv(
  text: string,
  validRoles: string[],
  validDivisions: string[],
  validJobLevels: string[] = [],
  validUnitIds: string[] = [],
  validOfficeLocationIds: string[] = []
): { valid: { name: string; email: string; role: string; division: string; department: string; phone: string; job_level_code?: string; unit_id?: string; office_location_id?: string }[]; errors: string[] } {
  const rows = parseCsvText(text);
  if (rows.length < 2) {
    return { valid: [], errors: ['File kosong atau hanya berisi header.'] };
  }
  const header = rows[0].map(h => h.trim().toLowerCase());
  const idx = (candidates: string[]) => header.findIndex(h => candidates.some(c => h.includes(c)));
  const iName = idx(['nama', 'name']);
  const iEmail = idx(['email']);
  const iRole = idx(['peran', 'role']);
  const iDiv = idx(['divisi', 'division']);
  const iDept = idx(['departemen', 'department', 'dept']);
  const iPhone = idx(['telepon', 'phone', 'telp']);
  const iJobLevel = idx(['kode jabatan', 'job level', 'job_level_code']);
  const iUnit = idx(['id unit', 'unit id', 'unit_id']);
  const iOffice = idx(['id lokasi kantor', 'office location id', 'office_location_id']);
  if (iName === -1 || iEmail === -1) {
    return { valid: [], errors: ['Header tidak dikenali. Gunakan template Nama, Email, Role Utama, Divisi Referensi, Departemen, Telepon, Kode Jabatan, ID Unit, ID Lokasi Kantor.'] };
  }
  const valid: { name: string; email: string; role: string; division: string; department: string; phone: string; job_level_code?: string; unit_id?: string; office_location_id?: string }[] = [];
  const errors: string[] = [];
  const seenEmails = new Set<string>();
  const normRole = (v: string) => {
    const normalized = (v || '').trim().toLowerCase();
    return validRoles.find(r => r.toLowerCase() === normalized)
      || validRoles.find(r => r.toLowerCase().startsWith(normalized) && normalized.length >= 2)
      || '';
  };
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowNo = i + 1;
    const name = (r[iName] || '').trim();
    const email = (r[iEmail] || '').trim().toLowerCase();
    if (!name || !email) { errors.push(`Baris ${rowNo}: Nama dan Email wajib diisi.`); continue; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { errors.push(`Baris ${rowNo}: Format email "${email}" tidak valid.`); continue; }
    if (seenEmails.has(email)) { errors.push(`Baris ${rowNo}: Email duplikat di file (${email}).`); continue; }
    seenEmails.add(email);
    const roleRaw = iRole !== -1 ? (r[iRole] || '').trim() : '';
    const role = roleRaw ? normRole(roleRaw) : 'Karyawan';
    if (roleRaw && !role) {
      errors.push(`Baris ${rowNo}: Role utama "${roleRaw}" tidak valid. Pilihan: ${validRoles.join(', ')}. Role fungsi ditetapkan setelah akun dibuat.`);
      continue;
    }
    const divisionRaw = iDiv !== -1 ? (r[iDiv] || '').trim() : '';
    const division = validDivisions.find(d => d.toLowerCase() === divisionRaw.toLowerCase()) || divisionRaw || 'Umum';
    const jobLevelCode = iJobLevel !== -1 ? (r[iJobLevel] || '').trim().toUpperCase() : '';
    const unitId = iUnit !== -1 ? (r[iUnit] || '').trim().toUpperCase() : '';
    const officeLocationId = iOffice !== -1 ? (r[iOffice] || '').trim().toUpperCase() : '';
    if (jobLevelCode && !validJobLevels.includes(jobLevelCode)) {
      errors.push(`Baris ${rowNo}: Kode jabatan "${jobLevelCode}" tidak ditemukan atau tidak aktif di master.`);
      continue;
    }
    if (unitId && !validUnitIds.includes(unitId)) {
      errors.push(`Baris ${rowNo}: ID unit "${unitId}" tidak ditemukan atau tidak aktif di master.`);
      continue;
    }
    if (officeLocationId && !validOfficeLocationIds.includes(officeLocationId)) {
      errors.push(`Baris ${rowNo}: ID lokasi kantor "${officeLocationId}" tidak ditemukan atau tidak aktif di master.`);
      continue;
    }
    valid.push({
      name,
      email,
      role,
      division,
      department: iDept !== -1 ? (r[iDept] || '').trim() : '',
      phone: iPhone !== -1 ? (r[iPhone] || '').trim() : '',
      ...(jobLevelCode ? { job_level_code: jobLevelCode } : {}),
      ...(unitId ? { unit_id: unitId } : {}),
      ...(officeLocationId ? { office_location_id: officeLocationId } : {}),
    });
  }
  return { valid, errors };
}

/**
 * Parse hasil upload CSV/Excel aset menjadi payload siap kirim ke
 * POST /api/assets/bulk-import. Baris pertama dianggap header.
 * Server tetap memvalidasi ulang (taxonomi, authority, duplikat SN).
 */
export function parseAssetsImportCsv(text: string): {
  valid: {
    name: string;
    category: string;
    owner_division: string;
    brand: string;
    model: string;
    serial_number: string;
    corporate_asset_number: string;
    specifications: string;
    purchase_date: string;
    purchase_price: string;
    location: string;
    condition: string;
    is_loanable: string;
    notes: string;
  }[];
  errors: string[];
} {
  const rows = parseCsvText(text);
  if (rows.length < 2) {
    return { valid: [], errors: ['File kosong atau hanya berisi header.'] };
  }
  const header = rows[0].map(h => h.trim().toLowerCase());
  const idx = (candidates: string[]) => header.findIndex(h => candidates.some(c => h.includes(c)));
  const iName = idx(['nama', 'name']);
  const iCat = idx(['kategori', 'category']);
  const iDiv = idx(['divisi', 'division']);
  const iBrand = idx(['merk', 'merek', 'brand']);
  const iModel = idx(['model']);
  const iSerial = idx(['serial', 'nomor seri', 'sn']);
  const iCorp = idx(['accurate', 'corporate', 'nomor aset']);
  const iSpec = idx(['spesifikasi', 'specification']);
  const iDate = idx(['tanggal beli', 'tanggal perolehan', 'purchase date']);
  const iPrice = idx(['harga', 'price']);
  const iLoc = idx(['lokasi', 'location']);
  const iCond = idx(['kondisi', 'condition']);
  const iLoan = idx(['pinjam', 'loanable']);
  const iNotes = idx(['catatan', 'notes']);
  if (iName === -1) {
    return { valid: [], errors: ['Header tidak dikenali. Gunakan template: Nama Aset, Kategori, Divisi Pemilik, Merk, Model, Serial Number, Nomor Accurate, Lokasi, Kondisi, Harga Beli, Tanggal Beli, Bisa Dipinjam, Catatan.'] };
  }
  const condMap: Record<string, string> = {
    baru: 'new', baik: 'good', cukup: 'fair', kurang: 'poor', rusak: 'broken',
  };
  const cell = (r: string[], i: number) => (i !== -1 ? (r[i] || '').trim() : '');
  const valid: ReturnType<typeof parseAssetsImportCsv>['valid'] = [];
  const errors: string[] = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const rowNo = i + 1;
    const name = cell(r, iName);
    if (!name) { errors.push(`Baris ${rowNo}: Nama aset wajib diisi.`); continue; }
    const condRaw = cell(r, iCond).toLowerCase();
    valid.push({
      name,
      category: cell(r, iCat),
      owner_division: cell(r, iDiv).toUpperCase(),
      brand: cell(r, iBrand),
      model: cell(r, iModel),
      serial_number: cell(r, iSerial),
      corporate_asset_number: cell(r, iCorp),
      specifications: cell(r, iSpec),
      purchase_date: cell(r, iDate),
      purchase_price: cell(r, iPrice),
      location: cell(r, iLoc),
      condition: condMap[condRaw] || condRaw,
      is_loanable: cell(r, iLoan),
      notes: cell(r, iNotes),
    });
  }
  return { valid, errors };
}

/**
 * Unduh template CSV impor aset (header + 2 baris contoh).
 */
export function downloadAssetsImportTemplate() {
  downloadCsv(
    'gabah_template_import_aset.csv',
    ['Nama Aset', 'Kategori', 'Divisi Pemilik', 'Merk', 'Model', 'Serial Number', 'Nomor Accurate', 'Lokasi', 'Kondisi', 'Harga Beli', 'Tanggal Beli', 'Bisa Dipinjam', 'Catatan'],
    [
      ['Laptop Dinas Baru', 'Laptop / Notebook', 'IT', 'Lenovo', 'ThinkPad T14', 'SN-CONTOH-001', 'FST-IT-0001', 'Kantor Pusat - Lantai 3', 'good', '15000000', '2026-01-15', 'Ya', 'Contoh baris — hapus sebelum impor'],
      ['Kursi Rapat Ergonomis', 'Inventaris Furniture (Meja, Kursi, Lemari)', 'GA', 'ChairPro', 'Ergo X', '', '', 'Ruang Rapat VIP', 'new', '2500000', '2026-02-01', 'Tidak', ''],
    ]
  );
}

/**
 * Rekap agregat per divisi (jumlah aset, nilai perolehan, akumulasi
 * depresiasi, nilai buku) — untuk laporan per divisi/departemen.
 */
export function exportDivisionSummaryToCsv(assets: Asset[]) {
  const byDivision = new Map<string, Asset[]>();
  for (const a of assets) {
    const key = a.owner_division || 'Umum';
    if (!byDivision.has(key)) byDivision.set(key, []);
    byDivision.get(key)!.push(a);
  }
  const rows: (string | number)[][] = [];
  for (const [div, list] of byDivision) {
    const totalValue = list.reduce((s, a) => s + (a.purchase_price || a.price || 0), 0);
    const dep = list.map(a => calculateDepreciation(a));
    const accDep = dep.reduce((s, d) => s + d.accumulatedDepreciation, 0);
    const nbv = dep.reduce((s, d) => s + d.netBookValue, 0);
    rows.push([div, list.length, totalValue, accDep, nbv]);
  }
  downloadCsv(
    `gabah_rekap_divisi_${new Date().toISOString().split('T')[0]}.csv`,
    ['Divisi', 'Jumlah Aset', 'Nilai Perolehan (Rp)', 'Akumulasi Depresiasi (Rp)', 'Nilai Buku Bersih (Rp)'],
    rows
  );
}

/**
 * Presentation and UX Helpers
 */
export class GabahService {
  static getStatusBadge(status: AssetStatus | string): { label: string; color: string } {
    switch (status) {
      case 'active':
        return { label: 'Aktif', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'assigned':
      case 'in_use':
        return { label: 'Ditugaskan (In Use)', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'available':
        return { label: 'Tersedia di Gudang', color: 'bg-teal-50 text-teal-700 border-teal-200' };
      case 'reserved':
      case 'loaned':
        return { label: 'Dipinjam / Direservasi', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'in_repair':
      case 'maintenance':
        return { label: 'Dalam Perbaikan', color: 'bg-purple-50 text-purple-700 border-purple-200' };
      case 'damaged':
        return { label: 'Rusak', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      case 'cannibalized':
        return { label: 'Dikanibal', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'pending_disposal':
        return { label: 'Usulan Afkir', color: 'bg-red-50 text-red-700 border-red-200' };
      case 'pending_auction':
        return { label: 'Usulan Lelang', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'auctioned':
        return { label: 'Telah Dilelang', color: 'bg-zinc-50 text-zinc-700 border-zinc-200' };
      case 'disposed':
        return { label: 'Dihapuskan / Afkir', color: 'bg-stone-100 text-stone-600 border-stone-300' };
      case 'lost':
        return { label: 'Hilang', color: 'bg-red-100 text-red-800 border-red-300' };
      case 'inactive':
        return { label: 'Non-Aktif', color: 'bg-gray-100 text-gray-700 border-gray-200' };
      default:
        return { label: status, color: 'bg-gray-50 text-gray-700 border-gray-200' };
    }
  }

  static getConditionBadge(condition: AssetCondition | string): { label: string; color: string } {
    switch (condition) {
      case 'new':
        return { label: 'Baru', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'good':
      case 'excellent':
        return { label: 'Baik', color: 'bg-teal-50 text-teal-700 border-teal-200' };
      case 'fair':
        return { label: 'Wajar / Cukup', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'poor':
        return { label: 'Kurang / Butuh Servis', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'broken':
      case 'damaged':
        return { label: 'Rusak Berat', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      default:
        return { label: condition, color: 'bg-gray-50 text-gray-700 border-gray-200' };
    }
  }

  static getLoanStatusBadge(status: string): { label: string; color: string } {
    switch (status) {
      case 'pending_approval':
      case 'pending':
        return { label: 'Menunggu Persetujuan', color: 'bg-amber-50 text-amber-700 border-amber-200' };
      case 'approved':
        return { label: 'Disetujui (Siap Ambil)', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'borrowed':
      case 'active':
        return { label: 'Sedang Dipinjam', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'returned':
        return { label: 'Sudah Dikembalikan', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'rejected':
        return { label: 'Ditolak', color: 'bg-rose-50 text-rose-700 border-rose-200' };
      case 'overdue':
        return { label: 'Jatuh Tempo (Terlambat)', color: 'bg-red-50 text-red-700 border-red-300' };
      default:
        return { label: status, color: 'bg-gray-50 text-gray-700 border-gray-200' };
    }
  }

  static getTicketPriorityBadge(priority: string): { label: string; color: string } {
    switch (priority) {
      case 'urgent':
        return { label: 'Urgent (SLA 4h)', color: 'bg-rose-100 text-rose-800 border-rose-300 font-semibold' };
      case 'high':
        return { label: 'High (SLA 8h)', color: 'bg-orange-100 text-orange-800 border-orange-300' };
      case 'medium':
        return { label: 'Medium (SLA 24h)', color: 'bg-amber-100 text-amber-800 border-amber-300' };
      case 'low':
        return { label: 'Low (SLA 48h)', color: 'bg-blue-100 text-blue-800 border-blue-300' };
      default:
        return { label: priority, color: 'bg-gray-100 text-gray-800 border-gray-300' };
    }
  }

  static getDivisionBadge(division: string): { label: string; color: string } {
    switch (division) {
      case 'IT':
        return { label: 'Divisi IT', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'GA':
        return { label: 'Divisi GA', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'SC':
      case 'SUPPLY CHAIN':
        return { label: 'Kode owner legacy (RPC)', color: 'bg-slate-50 text-slate-600 border-slate-200' };
      case 'PIBC':
        return { label: 'Kode owner legacy PIBC', color: 'bg-slate-50 text-slate-600 border-slate-200' };
      case 'RPC':
        return { label: 'Lokasi RPC (bukan owner domain)', color: 'bg-slate-50 text-slate-600 border-slate-200' };
      default:
        return { label: division, color: 'bg-gray-50 text-gray-700 border-gray-200' };
    }
  }

  // Pre-check collision detection for responsive UI feedback
  static checkLoanConflict(
    assetId: string,
    startDateIso: string,
    dueDateIso: string,
    existingLoans: Loan[],
    excludeLoanId?: string
  ): { hasConflict: boolean; conflictingLoan?: Loan; message?: string } {
    const newStart = parseLoanDateTimestamp(startDateIso);
    const newDue = parseLoanDateTimestamp(dueDateIso);

    if (isNaN(newStart) || isNaN(newDue)) {
      return { hasConflict: true, message: 'Format tanggal tidak valid.' };
    }
    if (newDue <= newStart) {
      return { hasConflict: true, message: 'Batas waktu pengembalian harus lebih akhir dari waktu mulai.' };
    }

    const activeReservations = existingLoans.filter(l => {
      if (l.id === excludeLoanId) return false;
      if (l.asset_id !== assetId) return false;
      return l.status === 'approved' || l.status === 'active' || (l.status as any) === 'borrowed';
    });

    for (const loan of activeReservations) {
      const existingStart = parseLoanDateTimestamp(loan.start_date);
      const existingDue = parseLoanDateTimestamp(loan.due_date);

      if (newStart < existingDue && newDue > existingStart) {
        return {
          hasConflict: true,
          conflictingLoan: loan,
          message: `Jadwal bentrok dengan peminjaman ${loan.loan_number} (${loan.borrower_name}) pada ${formatDateTime(loan.start_date)} s/d ${formatDateTime(loan.due_date)}.`,
        };
      }
    }

    return { hasConflict: false };
  }

  // RBAC Permission helpers
  static hasLegacyCapability(user: UserProfile, capability: string): boolean {
    const normalize = (value: unknown) => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const expected = normalize(capability);
    return normalize(user.role) === expected || (user.role_keys || []).some(key => normalize(key) === expected);
  }

  static isAuditor(user?: UserProfile): boolean {
    if (!user) return false;
    // Auditor is deny-write even when another assigned role grants writes;
    // retain the legacy primary-label fallback for older client snapshots.
    return this.hasLegacyCapability(user, 'auditor');
  }

  /** Read-only is a policy that may be assigned to any Dynamic RBAC role. */
  static isReadOnly(user?: UserProfile): boolean {
    return this.isAuditor(user)
      || user?.permission_keys?.includes('security.read_only') === true;
  }

  static isSuperAdmin(user?: UserProfile): boolean {
    if (!user || this.isReadOnly(user)) return false;
    return user.is_superadmin === true
      || user.role_keys?.includes('superadmin') === true
      || (!Array.isArray(user.permission_keys) && user.role === 'Admin GABAH');
  }

  /** Keep this allowlist aligned with server/rbac-policy.ts. Read-only is deny-write, not deny-read. */
  static isReadOnlyPermissionKey(permission: string): boolean {
    const key = String(permission || '').trim().toLowerCase();
    const segments = key.split('.');
    return key === 'security.read_only' || segments.some(segment =>
      segment === 'read' || segment.startsWith('read_') || segment === 'view' || segment === 'list'
    ) || key === 'reports.export' || key === 'tickets.queue.me';
  }

  static hasEffectivePermission(user: UserProfile, permission: string): boolean {
    if (this.isReadOnly(user)) {
      // The backend has already filtered permission_keys to explicit read-only
      // grants. Never let a wildcard or a write permission bypass that policy.
      return this.isReadOnlyPermissionKey(permission)
        && Array.isArray(user.permission_keys)
        && user.permission_keys.includes(permission);
    }
    if (this.isSuperAdmin(user)) return true;
    return Array.isArray(user.permission_keys)
      && (user.permission_keys.includes('*') || user.permission_keys.includes(permission));
  }

  static canEditAsset(user?: UserProfile, asset?: Asset | null): boolean {
    if (!user || !asset || this.isReadOnly(user)) return false;
    // PostgreSQL/Dynamic RBAC: the API has already applied the object's owner
    // scope. The client checks the effective operation permission only.
    if (Array.isArray(user.permission_keys) || this.isSuperAdmin(user)) {
      return this.hasEffectivePermission(user, 'assets.update');
    }
    // File-store compatibility only. This fallback is not an authorization
    // boundary; production authorization is enforced by the API.
    if (user.role === 'Admin GABAH') return true;
    if (this.hasLegacyCapability(user, 'it') && asset.owner_division === 'IT') return true;
    if (this.hasLegacyCapability(user, 'ga') && asset.owner_division === 'GA') return true;
    return false;
  }

  static canApproveLoan(user?: UserProfile, loan?: Loan | null): boolean {
    if (!user || this.isReadOnly(user)) return false;
    if (Array.isArray(user.permission_keys) || this.isSuperAdmin(user)) {
      return this.hasEffectivePermission(user, 'loans.approve');
    }
    if (user.role === 'Admin GABAH') return true;
    if (!loan) return false;
    const ownerDiv = loan.owner_division || (loan.category_type === 'IT' ? 'IT' : 'GA');
    if (this.hasLegacyCapability(user, 'it') && ownerDiv === 'IT') return true;
    if (this.hasLegacyCapability(user, 'ga') && ownerDiv === 'GA') return true;
    return false;
  }

  static canAssignTickets(user?: UserProfile): boolean {
    if (!user || this.isReadOnly(user)) return false;
    if (Array.isArray(user.permission_keys) || this.isSuperAdmin(user)) {
      return this.hasEffectivePermission(user, 'tickets.assign');
    }
    return this.hasLegacyCapability(user, 'it') || this.hasLegacyCapability(user, 'ga');
  }

  static canManageTickets(user?: UserProfile): boolean {
    if (!user || this.isReadOnly(user)) return false;
    if (Array.isArray(user.permission_keys) || this.isSuperAdmin(user)) {
      return ['tickets.update', 'tickets.assign', 'tickets.close'].some(key => this.hasEffectivePermission(user, key));
    }
    return this.hasLegacyCapability(user, 'it') || this.hasLegacyCapability(user, 'ga');
  }

  /**
   * Rule:
   * "di semua user kecuali IT dan super admin dan GA (jika tiket ditujukan ke GA) 
   * informasi tiket yg bukan pelapor ybs jgn dimunculkan di menu tiket helpdesk, yg yg muncul hanya tiket nya sendiri"
   */
  static isTicketVisibleToUser(ticket: Ticket, user?: UserProfile | null): boolean {
    if (!user || !ticket) return false;

    // In Dynamic RBAC mode the API returns only records in the actor's effective
    // tickets scope. Do not apply a second, legacy role-label filter in React.
    if (Array.isArray(user.permission_keys)) return true;

    // File-store compatibility below is intentionally limited to canonical
    // legacy roles; production authorization is always enforced server-side.
    // 1. IT and Super Admin (Admin GABAH) can see all tickets
    if (user.role === 'Admin GABAH' || this.hasLegacyCapability(user, 'it')) {
      return true;
    }

    // 1b. Auditor: strict read-only visibility over ALL tickets (never able to mutate)
    if (this.isAuditor(user)) {
      return true;
    }

    const currentUserId = user.id || '';
    const isReporter = Boolean(
      (ticket.reporter_id && ticket.reporter_id === currentUserId)
    );

    // 2. GA: can see tickets directed to GA (category 'GA'), or tickets reported by GA user themselves
    if (this.hasLegacyCapability(user, 'ga')) {
      return ticket.category === 'GA' || isReporter;
    }

    // 2b. Employee baseline and other non-operational profiles see only
    // their own submissions in file-store compatibility mode. Supply Chain
    // and PIBC are organizational units/locations, never implicit queue roles.

    // 3. All other users (Karyawan, Humas, Sekretaris Direksi, Auditor, etc.):
    // ONLY see tickets where they are the reporter
    return isReporter;
  }

  static canManageTicket(ticket: Ticket, user?: UserProfile | null): boolean {
    if (!user || !ticket) return false;
    if (Array.isArray(user.permission_keys) || this.isSuperAdmin(user)) {
      return ['tickets.update', 'tickets.assign', 'tickets.close'].some(key => this.hasEffectivePermission(user, key));
    }
    if (this.hasLegacyCapability(user, 'it')) return true;
    if (this.hasLegacyCapability(user, 'ga') && ticket.category === 'GA') return true;
    return false;
  }

  static generateCorporateAssetNumber(categoryCodeOrAssets?: any, year: number = new Date().getFullYear()): string {
    let catCode = 'AST';
    if (typeof categoryCodeOrAssets === 'string') {
      catCode = categoryCodeOrAssets;
    }
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `ACC-${catCode.toUpperCase()}-${year}-${randomSuffix}`;
  }

  static isITFacility(facilityName: string, knownFacilities?: MeetingFacilityItem[]): boolean {
    if (!facilityName) return false;
    const clean = facilityName.trim().toLowerCase();
    if (knownFacilities && knownFacilities.length > 0) {
      const match = knownFacilities.find(f => f.name.toLowerCase() === clean);
      if (match) return match.category === 'IT';
    }
    const itKeywords = ['polycom', 'projector', 'proyektor', 'tv', 'hdmi', 'converter', 'video conference', 'vicon', 'zoom', 'camera', 'laptop', 'wifi', 'lan', 'audio visual', 'network'];
    return itKeywords.some(kw => clean.includes(kw));
  }

  static isGAFacility(facilityName: string, knownFacilities?: MeetingFacilityItem[]): boolean {
    if (!facilityName) return false;
    const clean = facilityName.trim().toLowerCase();
    if (knownFacilities && knownFacilities.length > 0) {
      const match = knownFacilities.find(f => f.name.toLowerCase() === clean);
      if (match) return match.category === 'GA';
    }
    const gaKeywords = ['sound', 'mic', 'wireless', 'whiteboard', 'spidol', 'kursi', 'meja', 'podium', 'ac', 'kebersihan', 'ruangan', 'pantry', 'snack', 'makan'];
    return gaKeywords.some(kw => clean.includes(kw));
  }

  static getITFacilities(reservation: RoomReservation, knownFacilities?: MeetingFacilityItem[]): string[] {
    if (!reservation.facilities_requested || !Array.isArray(reservation.facilities_requested)) return [];
    return reservation.facilities_requested.filter(f => this.isITFacility(f, knownFacilities));
  }

  static getGAFacilities(reservation: RoomReservation, knownFacilities?: MeetingFacilityItem[]): string[] {
    if (!reservation.facilities_requested || !Array.isArray(reservation.facilities_requested)) return [];
    return reservation.facilities_requested.filter(f => this.isGAFacility(f, knownFacilities));
  }
}
