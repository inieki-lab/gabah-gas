# GABAH — Role-Based Access Control (RBAC) Specification

**Dokumen:** `docs/architecture/RBAC.md`  
**Sistem:** GABAH (*General Asset, Business & Automated Helpdesk*)  
**Organisasi:** PT Food Station Tjipinang Jaya (Perseroda)  
**Status:** Spesifikasi target Dynamic RBAC; implementasi masih dalam audit dan UAT. Matriks role lama di bawah bukan sumber otorisasi aktif.  
**Terakhir Diperbarui:** 29 November 2026  

---

## 1. Model Otorisasi Target (Dynamic RBAC)

GABAH tidak menggunakan sembilan label role lama sebagai daftar role permanen. Role aplikasi adalah paket permission dan scope yang dapat dikelola Super Admin. Posisi/jabatan, unit organisasi, lokasi kerja, owner aset, lokasi fisik aset, dan custodian merupakan dimensi terpisah.

### 1.1 Entitas otorisasi

| Entitas | Fungsi | Tidak boleh disamakan dengan |
|---|---|---|
| User / employee | Identitas akun dan status aktif | Role, jabatan, lokasi |
| Primary application role | Fungsi utama pengguna | Jabatan atau unit |
| Additional application roles | Kapabilitas tambahan lintas fungsi | Pengganti identitas pegawai |
| Permission | Aksi pada modul (read/create/update/delete/approve/assign/administer) | Scope data |
| Data scope | Record yang dapat dijangkau per modul | Permission |
| Job level | Direksi/Kadiv/Kadep/Kasi/Staf dan level lain | Grant permission otomatis |
| Organizational unit | Fungsi/unit organisasi | Lokasi kantor |
| Office location | Penempatan kerja pegawai | Owner aset |
| Owner domain | Fungsi yang bertanggung jawab atas aset/vendor/kontrak sesuai modul | Lokasi fisik |
| Asset location | Tempat fisik aset | Owner atau lokasi kerja pegawai |
| Custodian/PIC | Pengguna yang memegang/bertanggung jawab atas record | Owner domain |

### 1.2 Prinsip enforcement

1. PostgreSQL Dynamic RBAC menjadi sumber permission dan scope ketika persistence PostgreSQL aktif.
2. Permission dan scope harus diperiksa pada backend untuk list, detail-by-ID, create, update, delete, approval, export, pencarian, dashboard, dan agregasi.
3. Frontend hanya menyajikan menu dan aksi sesuai permission efektif; menyembunyikan menu bukan kontrol keamanan.
4. Beberapa role dinamis dapat diberikan ke satu user. Role tambahan bersifat additive sesuai permission/scope yang ditetapkan, dan tidak boleh hilang akibat siklus persistensi normal.
5. Profil utama hanya `Karyawan` atau `Admin GABAH`. Fungsi IT, GA, Auditor, Humas, Sekretariat Direksi, ME Admin, dan fungsi lain diberikan melalui assignment Dynamic RBAC; jangan membuat union role primer baru di kode.
6. Role tidak aktif, user nonaktif, scope tidak dikenal, dan role dinamis tanpa scope harus gagal tertutup (deny-by-default).
7. Jabatan dan lokasi kerja tidak memberikan permission secara implisit.
8. Kebijakan read-only memakai marker `security.read_only` yang dapat ditetapkan pada role Dynamic RBAC apa pun; template Auditor lama menerima marker kompatibilitas. Operasi mutasi harus ditolak di backend meskipun role lain memberi permission tulis. Identitas Auditor tetap terpisah untuk cakupan global-observer; marker read-only custom tidak memperluas data visibility di luar scope eksplisit.
9. Super Admin mengelola role template, permission, scope, master owner domain, master lokasi, dan assignment user. Assignment harus transaksional, tervalidasi, diaudit, dan melindungi Super Admin aktif terakhir.

### 1.3 Model lokasi dan owner

Lokasi kantor aktif saat ini: HO (OFF-KP), PIBC (OFF-PIBC), RPC/SC (OFF-RPC), Pangsub (OFF-PANGSUB), dan Kantor Perawatan (OFF-PERAWATAN). Subang tidak aktif; data historis dipertahankan. Lokasi baru dapat ditambahkan melalui master tanpa perubahan kode.

Owner domain adalah master fleksibel (misalnya IT, GA, dan domain fungsi lain yang secara eksplisit disahkan). RPC/SC dan PIBC adalah lokasi/operasional context, bukan owner domain otomatis. IT mengelola owner IT lintas lokasi; GA mengelola owner GA lintas lokasi. Super Admin dapat mengatur pola luas seperti GA = semua owner kecuali IT, tetapi konfigurasi tersebut tidak aktif otomatis. GA dapat diberi permission assets.read.it_workstations untuk melihat Laptop/PC milik IT secara read-only. Owner dan scope tidak ditentukan oleh lokasi kantor atau lokasi fisik.


### 1.5 Status Implementasi dan Bukti Terkini (29 November 2026)

- Model profil utama yang berlaku tetap hanya **Admin GABAH** dan **Karyawan**. IT, GA, Auditor, Humas, Sekretariat Direksi, ME, dan fungsi lain adalah role/capability tambahan yang ditetapkan melalui Dynamic RBAC. Supply Chain/SC dan PIBC adalah unit/lokasi, bukan profil atau role primer.
- Generic read-only sudah diimplementasikan melalui permission marker `security.read_only` pada PR #301 (merge commit `18f068bc2b0a5f5b8137abcf3bf656b3a6f934e6`). Auditor menerima marker yang sama melalui migration kompatibilitas; `isAuditorActor()` tetap terpisah untuk visibility global Auditor lama. Issue #289 masih terbuka untuk verifikasi seluruh acceptance criteria, endpoint parity, upgrade/fresh DB rehearsal, dan browser UAT.
- Current `main`: `9bb7fbed8b693159ef88c100e86748099f518320`; exact-main CI #46212826749 PASS 120/120. PR #366 yang menghasilkan SHA tersebut hanya mengubah dokumentasi.
- Pekerjaan yang belum terintegrasi: timeout status modul dan invalidasi sesi setelah perubahan policy (PR #368, exact-head CI #46270453759 PASS (122/122); browser UAT masih pending); union owner-scope multi-role (PR #365); filter kategori tiket (PR #363); batas menu lisensi GA (PR #364); persona navigasi pengembalian pinjaman sendiri (PR #358); dan bentrok pinjaman overdue/non-overlap (PR #336/#338). CI pada PR tersebut tidak berarti perubahan sudah ada di `main`.
- Bukti CI hanya membuktikan skenario otomatis yang dijalankan. Browser UAT per persona/lokasi, upgrade rehearsal dari database legacy, backup/restore, staging deploy/rollback, dan business-owner sign-off masih merupakan release gate yang belum dipenuhi.
- Matriks legacy pada Bagian 1.4 hanya fixture/alias historis untuk kompatibilitas; bukan daftar role aktif, roster HR, atau sumber permission produksi.


> **Catatan status:** Bagian 1.5 adalah rekonsiliasi terbatas terhadap main 29 November 2026, bukan bukti seluruh matriks role/permission/scope sudah lulus UAT. Lihat `docs/testing/UAT.md` dan `docs/IMPLEMENTATION-TRUTH-REGISTER.md` untuk release gate yang masih terbuka.

### 1.4 Legacy role labels

Profil utama yang boleh disimpan di `users.role` hanya `Admin GABAH` dan `Karyawan`. IT, GA, Auditor, Humas, Sekretariat Direksi, ME Admin, dan fungsi lainnya adalah role/capability tambahan dari Dynamic RBAC. RPC/SC dan PIBC adalah lokasi/unit operasional, bukan role. Migration `048_dynamic_employee_profile_normalization.sql` menormalkan label primer lama menjadi Karyawan, mempertahankan assignment fungsi IT/GA/Auditor/Humas/Sekretariat Direksi sebagai role tambahan, dan menonaktifkan template lokasi `supply_chain`/`pibc`. Jangan mengubah akun produksi secara manual di luar migration yang ditinjau, backup, dan rollback.

Contract Management tetap domain tersendiri; scope kontrak menggunakan owner domain dan PIC. Vendor category tidak boleh dipakai sebagai pengganti owner domain.

---

## 2. Matriks Kebijakan Awal (Bukan Allowlist Role Permanen)

| Fungsi | Kebijakan dasar | Catatan enforcement |
|---|---|---|
| Super Admin | Global administration sesuai permission | Satu-satunya role dengan hak administrasi global; lindungi Super Admin aktif terakhir |
| Dynamic role IT | Owner IT lintas lokasi | Assignment tambahan pada profil Karyawan; aksi tetap memerlukan permission dan scope |
| Dynamic role GA | Owner GA lintas lokasi | Assignment tambahan pada profil Karyawan; IT workstation hanya read-only melalui permission khusus |
| Karyawan | Fungsi dasar pribadi: aset ditugaskan, permintaan pinjaman, tiket sendiri, reservasi | Role tambahan dapat memberi kapabilitas kerja yang disahkan |
| Capability Sekretariat Direksi | Ditambahkan pada profil pegawai yang ditugaskan; bukan primary role terpisah | Prioritas/override harus permission khusus dan audit |
| Capability Humas | Ditambahkan pada profil pegawai yang ditugaskan; bukan primary role terpisah | Detail agenda disamarkan untuk pihak tanpa kewenangan |
| Dynamic role Auditor | Read-only sesuai grant audit | Assignment tambahan pada profil Karyawan; tidak boleh create/update/delete/approve |
| Unit/fungsi operasional lain | Kapabilitas sesuai owner domain dan scope yang disahkan | Nama unit/lokasi tidak otomatis menjadi role, owner, atau scope |

Matriks di atas adalah baseline kebijakan. Permission dan scope aktual harus dibaca dari database RBAC, bukan dari nama role atau tabel statis di frontend.

---

## 3. Titik Penegakan RBAC di Kode Sumber

Sumber implementasi yang harus ditinjau bersama sebelum perubahan RBAC:

- `server.ts`: route API, middleware autentikasi, `requireRbacPermission`, administrasi role, permission, scope, dan assignment user.
- `server/rbac-policy.ts`: policy loader, kombinasi role, permission, scope, serta default-deny.
- `server/services.ts`: domain authorization untuk aset, peminjaman, tiket, maintenance, reservasi, dan domain terkait.
- `server/runtime-hardening.ts`: pengamanan runtime dan pembatasan akses record.
- `server/persistence.ts`: migrasi, bootstrap role, sinkronisasi profil primer, dan persistensi PostgreSQL.
- `src/navigation/roleNavigation.ts`, `src/components/Sidebar.tsx`, dan `src/App.tsx`: navigasi/route frontend. Kode frontend bukan otoritas keamanan.
- `src/components/modals/AdministrationModal.tsx` dan `src/services/gabahApi.ts`: UI dan API client administrasi Dynamic RBAC.
- `server/migrations/*.sql`: katalog permission, grant role, scope, dan koreksi historis.

Setiap perubahan harus memeriksa route, domain service, policy, persistence/migration, API client, UI, dan test yang terdampak. Jangan mengandalkan nomor baris dokumentasi karena kode terus berubah.

## 4. Legacy Seed/Test Accounts (Not an HR Roster or Canonical Role List)

> **Status:** Tabel berikut adalah fixture akun/alias dari seed lama untuk kompatibilitas dan pengujian. Nama, jabatan, unit, role primer, dan email harus diverifikasi sebelum digunakan dalam UAT; tabel ini bukan roster HR atau sumber assignment produksi.
>
> **SECURITY (CR-02):** Tidak ada password default yang ditulis di dokumentasi.
> Kredensial awal diprovision dari environment secrets saat boot:
> `GABAH_INITIAL_ADMIN_PASSWORD` (akun Admin GABAH) dan
> `GABAH_INITIAL_USER_PASSWORD` (akun non-admin), atau di-generate acak CSPRNG
> per akun pada mode development (disimpan sekali di file yang di-gitignore).
> Placeholder dalam tabel di bawah hanyalah penanda, bukan nilai nyata.

| Peran | Nama Pegawai | Email Kanonikal | Password | Divisi & Jabatan |
|:---|:---|:---|:---|:---|
| **Admin GABAH** | Budi Santoso | `admin@foodstation.co.id` | `<INITIAL_ADMIN_PASSWORD>` | IT / assignment Superadmin aktif melalui Dynamic RBAC |
| **Karyawan + role IT** | Dani Setiawan | `it.support@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | IT / IT Technical Support |
| **Karyawan + role GA** | Siti Rahmawati | `ga@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | GA / General Affairs & Sarpras |
| **Karyawan + role Sekretariat Direksi** | Dewi Anggraini, S.Sos | `sekretariat.direksi@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | GA / Staf Sekretariat Direksi |
| **Karyawan + role Humas** | Rina Kartika, M.I.Kom | `humas@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | GA / Staf Humas & Protokoler |
| **Karyawan** | Agus Pratama | `sc.warehouse@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | Unit Supply Chain / lokasi RPC/SC |
| **Karyawan** | Bambang Hermawan | `pibc.admin@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | Unit PIBC / lokasi PIBC |
| **Karyawan** | Hendra Wijaya | `hendra.w@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | Komersial / Staf Komersial |
| **Karyawan + role Auditor** | Maya Indriani, SE, Ak, CA | `auditor@foodstation.co.id` | `<INITIAL_USER_PASSWORD>` | Audit / Auditor Internal (SPI) |

---

## 5. Otorisasi Dinamis — Progres Enforcement Permission

> Enforcement dinamis memakai `requireRbacPermission` di `server.ts` dengan gate
> hanya aktif saat PostgreSQL aktif; development file-store tetap memakai
> perilaku legacy. Superadmin selalu lolos melalui mekanisme policy
> `is_superadmin` (bukan nama tampilan role).

### 5.1 Enforcement yang sudah aktif

| Permission | Endpoint | Migration grant | Status |
|:---|:---|:---|:---|
| `dashboard.read` | `GET /api/dashboard/stats` + `/api/dashboard/attention` | `013` (legacy compatibility seed; review before production mapping) | aktif di PostgreSQL |
| `assets.read` | `GET /api/assets` + `GET /api/assets/:id` | `014` (legacy compatibility seed; review before production mapping) | aktif di PostgreSQL |
| `assets.create` | `POST /api/assets` | `016` (legacy compatibility grants; `supply_chain`/`pibc` tidak boleh dianggap role aktif baru) | Grant tersedia; mapping produksi wajib review |
| `assets.update` | `PATCH /api/assets/:id` | `016` | aktif |
| `assets.bulk_import` | `POST /api/assets/bulk-import` | `016` | aktif |
| `assets.assign` | `POST /api/assets/:id/assign` | `016` | aktif |
| `assets.move` | `POST /api/assets/:id/move` | `016` | aktif |
| `assets.lifecycle` | `POST /api/assets/:id/lifecycle` | `016` | aktif |
| `movements.read` | `GET /api/movements` | `017` (legacy compatibility seed; review before production mapping) | aktif di PostgreSQL |

### 5.2 Lapisan di atas permission (tetap berlaku, tidak digantikan)

1. **Owner-domain authority di domain service** (`server/services.ts`):
   `createAsset`, `assignAsset`, `moveAsset`, dan `mutateLifecycle` memakai
   permission serta scope owner dinamis (termasuk pengecualian owner). Master
   owner dapat diperluas untuk fungsi yang disahkan; namun `createAsset()`
   secara eksplisit menolak SC/PIBC/UNASSIGNED untuk aset baru. Scope eksplisit
   menentukan kewenangan atas owner aktif yang valid.
   `approve_disposal` tetap memerlukan kapabilitas Super Admin yang sesuai.
2. **Jalur UPDATE bulk-import** kini meniru authority divisi `PATCH /api/assets/:id`
   (perbaikan SEC-10) — impor massal tidak lagi melewati pembatasan
   intradivisional saat memperbarui aset yang sudah ada.
3. **Validasi duplikat** serial number & nomor aset Accurate/ERP tetap
   server-authoritative di semua jalur tulis (create, patch, bulk import).
4. **Allowlist field** operator pada PATCH dan bulk import tetap berlaku;
   `owner_division` dan `asset_number` tetap server-owned.
5. **Validasi master** managing unit (`org_units`) dan lokasi fisik asset
   (`asset_locations`) pada PATCH tetap berjalan.
6. **Read-only Auditor** ditentukan dari role efektif yang terpasang pada user,
   termasuk role tambahan, dan ditegakkan middleware sebelum handler API.
   Role Auditor mengalahkan grant tulis dari role lain; Super Admin tetap
   merupakan kapabilitas administrasi terpisah.

### 5.3 Role kustom & scope

- Permission role kustom **tidak pernah otomatis**; hanya admin Superadmin yang
  dapat memberikan grant melalui API `/api/admin/rbac/roles/:id/permissions`.
- Assignment role ke user dikelola Superadmin via
  `PUT /api/admin/rbac/users/:id/roles` (set penuh `role_ids`, atomik,
  role-nonaktif/tak-dikenal ditolak, Superadmin aktif terakhir terlindungi,
  audit `RBAC_USER_ROLES_UPDATED`, policy cache di-refresh setelah tersimpan).
  Compatibility bridge: `users.role` identifies the primary profile role.
  The recurring persistence reconciliation may repair that primary assignment,
  but it must preserve explicitly assigned additional roles. The full assignment
  set is managed transactionally through the Super Admin API/UI and is audited.
- Scope per role (`gabah_role_division_scopes`) is module-scoped and enforced
  when PostgreSQL is active. Supported asset scope types include `all`,
  `own`, `division`, `division_except`, `unit`, and `location`.
  A `division_except` scope can express a broad owner grant with an explicit
  exclusion (for example, all owner domains except IT); an explicit owner grant
  is handled according to the policy resolver. Role without assignment/scope
  fails closed. File-store development fallback is compatibility-only and is
  not evidence of production PostgreSQL authorization.
- Migration `016` adalah seed kompatibilitas historis, bukan katalog role primer. `users.role` hanya berisi Admin GABAH atau Karyawan; role fungsi IT/GA/Auditor/Humas/Sekretariat Direksi ditetapkan sebagai assignment tambahan. Migration `048` menonaktifkan role lokasi `supply_chain` dan `pibc`. Jangan membuat primary role baru berdasarkan nama unit, lokasi, atau jabatan.

