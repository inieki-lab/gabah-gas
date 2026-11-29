# GABAH — Database Design & Data Modeling Specification

**Dokumen:** `docs/architecture/DATABASE-DESIGN.md`  
**Sistem:** GABAH (*General Asset, Business & Automated Helpdesk*)  
**Database Engine:** PostgreSQL 17  
**Driver:** `pg` (Node-Postgres)  
**Status:** Spesifikasi skema baseline; kecocokan wajib diverifikasi terhadap seluruh migration SQL dan database integration test pada commit yang disebutkan.  
**Terakhir Ditinjau:** 29 November 2026 (current migration filename inventory refreshed; full schema and upgrade-path comparison remains open)  

---

> Jangan menganggap daftar tabel, constraint, trigger, backfill, atau strategi persistensi di bawah sebagai kondisi terkini tanpa memeriksa `server/migrations/`, `server/persistence.ts`, migration upgrade tests, dan PostgreSQL integration tests. Bedakan skema fresh-install dari jalur upgrade database existing.

## 1. Ringkasan Desain Basis Data

Sistem GABAH menggunakan basis data relasional **PostgreSQL 17** sebagai lapisan penyimpanan otoritatif dengan skema ternormalisasi. Seluruh skema DDL didefinisikan dalam file migrasi SQL pada direktori `server/migrations/` dan dieksekusi secara otomatis saat server booting.

PostgreSQL adalah penyimpanan otoritatif ketika berhasil diinisialisasi. Setelah PostgreSQL pernah aktif, kegagalan pool atau write dilatch sebagai gangguan dan mutasi ditolak (HTTP 503); sistem **tidak** beralih diam-diam ke file-store. File-store hanya diizinkan sebagai mode standalone/development ketika PostgreSQL tidak dikonfigurasi atau fallback development saat PostgreSQL gagal pada startup. Snapshot `server/data/gabah_state.json` dan blob `gabah_state` adalah recovery copy yang diterbitkan setelah commit PostgreSQL, bukan pengganti database otoritatif. Production menolak fallback file-store dan gagal saat PostgreSQL tidak tersedia. Source: `server/persistence.ts`.

---

## 2. Struktur Tabel Relasional PostgreSQL

### 2.1 Tabel `divisions` (Master organisasi — baseline historis)
Contoh kode/nama di bawah berasal dari skema/seed lama dan bukan daftar divisi, owner domain, atau lokasi yang disahkan saat ini. RPC/SC dan PIBC adalah lokasi/operasional context, bukan owner aset otomatis. Verifikasi master organisasi aktif dan migration terbaru sebelum membuat perubahan skema atau memetakan data.
Menyimpan struktur organisasi sesuai model pada saat baseline ini ditulis.
- `id` (BIGSERIAL, PRIMARY KEY)
- `code` (VARCHAR(20), NOT NULL, UNIQUE) — Contoh: `'SC'`, `'PIBC'`, `'IT'`, `'GA'`
- `name` (VARCHAR(100), NOT NULL) — Contoh: `'Supply Chain'`, `'Pasar'`, `'IT'`, `'General Affairs'`
- `is_active` (BOOLEAN, NOT NULL, DEFAULT TRUE)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

### 2.2 Tabel `departments` (Departemen / Sub-Unit Divisi)
Menyimpan unit operasional di bawah naungan divisi.
- `id` (BIGSERIAL, PRIMARY KEY)
- `division_id` (BIGINT, REFERENCES divisions(id))
- `code` (VARCHAR(50), UNIQUE)
- `name` (VARCHAR(150), NOT NULL)
- `is_active` (BOOLEAN, NOT NULL, DEFAULT TRUE)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

### 2.3 Tabel `users` (Pengguna & Pegawai)
Menyimpan identitas pegawai, peran RBAC, kredensial hash, dan divisi.
- `id` (VARCHAR(64), PRIMARY KEY) — Contoh: `'USR-01'`, `'USR-SEKDIR'`
- `name` (VARCHAR(200), NOT NULL)
- `email` (VARCHAR(255), NOT NULL, UNIQUE)
- `role` (VARCHAR(50), NOT NULL) — profil utama hanya `Admin GABAH` atau `Karyawan`. Fungsi IT/GA/Auditor/Humas/Sekretariat Direksi dan role lain disimpan sebagai assignment di `gabah_user_roles`; kolom ini bukan katalog role dinamis dan bukan sumber permission.
- `division_id` (BIGINT, REFERENCES divisions(id))
- `department_id` (BIGINT, REFERENCES departments(id))
- `phone` (VARCHAR(50))
- `avatar` (TEXT)
- `password_hash` (VARCHAR(255)) — Hasil PBKDF2 / SHA-256
- `password_salt` (VARCHAR(64)) — Garam kriptografis unik per user
- `is_active` (BOOLEAN, NOT NULL, DEFAULT TRUE)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

### 2.4 Tabel `user_sessions` (Legacy schema; tidak dipakai runtime saat ini)
Migration `002_gabah_auth_hardening.sql` pernah membuat tabel `user_sessions` untuk penyimpanan sesi persisten. **Runtime saat ini tidak membaca atau menulis tabel tersebut.** Registry sesi aktif berada di memori proses (`db.sessions`); sesi tidak ditulis ke PostgreSQL, JSON snapshot, maupun blob `gabah_state`. Restart aplikasi mengharuskan pengguna login kembali. Browser menggunakan cookie `gabah_session` HttpOnly; server juga menerima Bearer token untuk klien API.
- Struktur kolom historis tabel tetap tercantum pada migration 002; jangan menganggap tabel ini sebagai sumber sesi aktif.
- Baris legacy yang mungkin masih tertinggal pada database existing belum dinyatakan telah dibersihkan. Inventarisasi/pembersihan harus dilakukan melalui backup dan pemeriksaan terkontrol; jangan menghidupkan kembali token lama.
- Indeks historis: `idx_user_sessions_token`, `idx_user_sessions_user_id`, `idx_user_sessions_expires_at` (jika masih ada pada database existing).

### 2.5 Tabel `asset_categories` (Kategori Aset & Taksonomi PSAK 16)
Menyimpan taksonomi master aset.
- `id` (BIGSERIAL, PRIMARY KEY)
- `code` (VARCHAR(30), NOT NULL, UNIQUE) — Contoh: `'HLT'`, `'HPC'`, `'INV-F'`, `'KDR'`, `'MSN'`
- `name` (VARCHAR(150), NOT NULL)
- `category_type` (VARCHAR(30), NOT NULL) — `'IT'`, `'General'`, `'License'`
- `owner_division_id` (BIGINT, REFERENCES divisions(id))
- `is_loanable_by_default` (BOOLEAN, NOT NULL, DEFAULT FALSE)
- `is_active` (BOOLEAN, NOT NULL, DEFAULT TRUE)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

### 2.6 Tabel `assets` (Katalog Aset Tetap & Inventaris)
Tabel master pencatatan seluruh unit aset BUMD.
- `id` (VARCHAR(64), PRIMARY KEY) — Contoh: `'AST-1718000000-123'`
- `asset_number` (VARCHAR(100), NOT NULL, UNIQUE) — Nomor yang diterbitkan backend menurut aturan aktif; contoh pola teknis bukan standar korporat yang telah disahkan.
- `corporate_asset_number` (VARCHAR(100)) — Nomor Aset Accurate ERP
- `name` (VARCHAR(255), NOT NULL)
- `category_id` (BIGINT, REFERENCES asset_categories(id))
- `owner_division_id` (BIGINT, NOT NULL, REFERENCES divisions(id))
- `brand` (VARCHAR(150))
- `model` (VARCHAR(150))
- `serial_number` (VARCHAR(255))
- `specifications` (TEXT)
- `purchase_date` (DATE)
- `purchase_price` (NUMERIC(18,2), NOT NULL, DEFAULT 0)
- `warranty_until` (DATE)
- `status` (VARCHAR(40), NOT NULL) — `'active'`, `'assigned'`, `'available'`, `'reserved'`, `'in_repair'`, `'damaged'`, `'cannibalized'`, `'pending_disposal'`, `'pending_auction'`, `'auctioned'`, `'disposed'`, `'lost'`, `'inactive'`
- `condition` (VARCHAR(30), NOT NULL) — `'new'`, `'good'`, `'fair'`, `'poor'`, `'broken'`, `'damaged'`
- `location` (VARCHAR(255), NOT NULL)
- `is_loanable` (BOOLEAN, NOT NULL, DEFAULT FALSE)
- `license_detail` (JSONB) — Rincian lisensi digital (seats, key, renewal)
- `notes` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**:
  - `uq_assets_corporate_number` (UNIQUE partial index WHERE corporate_asset_number IS NOT NULL)
  - `idx_assets_owner_division` ON assets(owner_division_id)
  - `idx_assets_status` ON assets(status)

### 2.7 Tabel `asset_assignments` (Riwayat Penugasan Unit)
Mencatat keterikatan aset dengan pegawai penanggung jawab.
- `id` (BIGSERIAL, PRIMARY KEY)
- `asset_id` (VARCHAR(64), NOT NULL, REFERENCES assets(id))
- `user_id` (VARCHAR(64), NOT NULL, REFERENCES users(id))
- `assigned_date` (DATE, NOT NULL)
- `returned_date` (DATE)
- `assigned_by` (VARCHAR(64), REFERENCES users(id))
- `notes` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**:
  - `uq_asset_active_assignment` (UNIQUE partial index WHERE returned_date IS NULL: menjamin 1 aset hanya aktif ditugaskan ke 1 orang)

### 2.8 Tabel `asset_movements` (Riwayat Mutasi & Pergerakan)
Mencatat histori relokasi fisik dan alih tangan pemegang aset.
- `id` (VARCHAR(64), PRIMARY KEY)
- `asset_id` (VARCHAR(64), NOT NULL, REFERENCES assets(id))
- `from_user_id` (VARCHAR(64), REFERENCES users(id))
- `to_user_id` (VARCHAR(64), REFERENCES users(id))
- `from_location` (VARCHAR(255))
- `to_location` (VARCHAR(255))
- `reason` (TEXT, NOT NULL)
- `document_ref` (VARCHAR(150))
- `performed_by_id` (VARCHAR(64), REFERENCES users(id))
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**: `idx_movements_asset` ON asset_movements(asset_id, created_at DESC)

### 2.9 Tabel `asset_number_sequences` (Sequence Penomoran Aset)
Menyimpan counter durable untuk alokasi nomor aset lintas instance. Pada PostgreSQL mode, `reserveAssetNumberSequence()` menjalankan transaksi dan `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`; counter historis direkonsiliasi saat boot tanpa menurunkan nilai yang sudah direservasi. File-store development saja yang memakai counter in-memory. Pola nomor tetap aturan teknis konfigurasi, bukan standar korporat final.
- `id` (BIGSERIAL, PRIMARY KEY)
- `owner_division_id` (BIGINT, NOT NULL, REFERENCES divisions(id))
- `asset_code` (VARCHAR(30), NOT NULL)
- `sequence_year` (INTEGER, NOT NULL)
- `last_sequence` (INTEGER, NOT NULL, DEFAULT 0)
- **Constraint**: `UNIQUE (owner_division_id, asset_code, sequence_year)`

### 2.10 Tabel `loans` (Sirkulasi Peminjaman Barang Dinas)
Mencatat pengajuan, persetujuan, dan pengembalian barang pool.
- `id` (VARCHAR(64), PRIMARY KEY)
- `loan_number` (VARCHAR(100), NOT NULL, UNIQUE) — Contoh: `'LOAN-2026-0001'`
- `asset_id` (VARCHAR(64), NOT NULL, REFERENCES assets(id))
- `borrower_id` (VARCHAR(64), NOT NULL, REFERENCES users(id))
- `purpose` (TEXT, NOT NULL)
- `start_date` (TIMESTAMPTZ, NOT NULL)
- `due_date` (TIMESTAMPTZ, NOT NULL)
- `status` (VARCHAR(40), NOT NULL) — `'pending_approval'`, `'approved'`, `'rejected'`, `'borrowed'`, `'returned'`, `'overdue'`, `'closed'`
- `approver_id` (VARCHAR(64), REFERENCES users(id))
- `approved_at` (TIMESTAMPTZ)
- `rejection_reason` (TEXT)
- `handover_by_id` (VARCHAR(64), REFERENCES users(id))
- `handover_at` (TIMESTAMPTZ)
- `handover_notes` (TEXT)
- `actual_returned_at` (TIMESTAMPTZ)
- `return_condition` (VARCHAR(30)) — `'good'`, `'fair'`, `'poor'`, `'broken'`
- `return_inspected_by_id` (VARCHAR(64), REFERENCES users(id))
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Constraint**: `CHECK (due_date > start_date)`
- **Indeks Penting**:
  - `idx_loans_asset_dates` ON loans(asset_id, start_date, due_date)
  - `idx_loans_borrower` ON loans(borrower_id, status)
- **Trigger**: `trg_check_loan_schedule_collision` (mengecek tabrakan jadwal pada status `approved` atau `borrowed`).

### 2.11 Tabel `tickets` (Tiket Gangguan & Helpdesk SLA)
Mencatat permohonan bantuan teknis dan pemenuhan SLA layanan.
- `id` (VARCHAR(64), PRIMARY KEY)
- `ticket_number` (VARCHAR(100), NOT NULL, UNIQUE) — Contoh: `'TKT-2026-0001'`
- `ticket_code` (VARCHAR(100), NOT NULL)
- `title` (VARCHAR(255), NOT NULL)
- `description` (TEXT, NOT NULL)
- `category` (VARCHAR(40), NOT NULL) — `'IT'`, `'GA'`, `'SC'`, `'PIBC'`, `'License'`, `'General'`
- `priority` (VARCHAR(20), NOT NULL) — `'urgent'`, `'high'`, `'medium'`, `'low'`
- `status` (VARCHAR(30), NOT NULL) — `'open'`, `'assigned'`, `'in_progress'`, `'pending_user'`, `'resolved'`, `'closed'`
- `reporter_id` (VARCHAR(64), NOT NULL, REFERENCES users(id))
- `assigned_agent_id` (VARCHAR(64), REFERENCES users(id))
- `related_asset_id` (VARCHAR(64), REFERENCES assets(id))
- `sla_hours` (INTEGER, NOT NULL) — 4, 8, 24, 48
- `sla_resolution_deadline` (TIMESTAMPTZ, NOT NULL)
- `resolved_at` (TIMESTAMPTZ)
- `resolution_notes` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**: `idx_tickets_scope` ON tickets(category, status, created_at DESC)

### 2.12 Tabel `ticket_comments` (Catatan Diskusi Tiket)
- `id` (BIGSERIAL, PRIMARY KEY)
- `ticket_id` (VARCHAR(64), NOT NULL, REFERENCES tickets(id) ON DELETE CASCADE)
- `user_id` (VARCHAR(64), NOT NULL, REFERENCES users(id))
- `body` (TEXT, NOT NULL)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

### 2.13 Tabel `contracts` (Contract Management — Domain Tersendiri)
> **Contract bukan kategori Helpdesk.** Ticket dapat ditautkan ke Contract melalui `tickets.contract_id` untuk pekerjaan tindak lanjut. Software License/SaaS adalah domain IT (kategori tiket IT).
- `id` (VARCHAR(64), PRIMARY KEY)
- `contract_number` (VARCHAR(100), NOT NULL, UNIQUE) — format `CTR-YYYY-NNNN`
- `contract_type` (VARCHAR(100)) — Security, Maintenance, Supplier, Layanan Pasar, dll.
- `title` (VARCHAR(255), NOT NULL), `vendor_name` (VARCHAR(255), NOT NULL)
- `owner_division` (VARCHAR(50), NOT NULL) — bebas per departemen pemilik (tidak hard-coded)
- `pic_user_id` (VARCHAR(64), REFERENCES users(id))
- `start_date` (DATE), `end_date` (DATE, NOT NULL)
- `notice_period_days` (INTEGER, default 0), `notice_date` (DATE, dihitung = end_date − notice_period_days)
- `contract_value` (NUMERIC(18,2)), `auto_renewal` (BOOLEAN)
- `status` (VARCHAR(30)) — draft/active/expiring/renewal_in_progress/renewed/terminated/expired
- `renewal_outcome` (VARCHAR(40)) — pending_decision/renewed/not_renewed/terminated/replaced_by_new_contract
- `renewal_notes` (TEXT), `replaced_by_contract_id`, `parent_contract_id` (versioning/renewal chain-ready)
- `reminder1_days`/`reminder2_days`/`reminder3_days` (INTEGER, default 60/35/7 — configurable)
- `escalation_user_id` (VARCHAR(64), REFERENCES users(id), opsional)
- `restricted` (BOOLEAN, default FALSE) — akses terbatas PIC/divisi/Admin
- `notes` (TEXT), metadata created/updated
- Tabel pendukung: `contract_documents` (append-only, kind: original/amendment/renewal/supporting), `contract_milestones` (payment/service_maintenance/evaluation/other), `contract_notification_logs` (contract_id, notification_type, channel in_app/email/telegram, recipient, scheduled_at, sent_at, status sent/failed/skipped, error_message, **attempts**, **last_attempt_at**)
- **Indeks Penting**: `idx_contracts_expiry` ON contracts(end_date, status); `idx_tickets_contract` ON tickets(contract_id); **UNIQUE idempotensi** `uq_contract_notif_idempotency` ON contract_notification_logs (contract_id, notification_type, channel, recipient, (scheduled_at AT TIME ZONE 'UTC')::date) — menjamin satu pengiriman per (kontrak, threshold, kanal, penerima, hari)
- **Migration ledger**: `schema_migrations` (version PK, name, applied_at) — dijalankan otomatis oleh migration runner `ensureNormalizedSchema()` saat boot; file migrasi bernomor yang tersedia dijalankan oleh migration runner dan dicatat sekali; nomor yang tidak ada adalah gap historis, bukan file yang boleh diasumsikan tersedia. Inventory 29 November 2026 mencapai migration 105. Migrasi gagal = boot gagal dengan error jelas (tanpa fallback senyap)

### 2.13b Tabel `contracts` (Legacy Spec — Terintegrasi)
- `id` (VARCHAR(64), PRIMARY KEY)
- `contract_number` (VARCHAR(100), NOT NULL, UNIQUE)
- `vendor_name` (VARCHAR(255), NOT NULL)
- `title` (VARCHAR(255), NOT NULL)
- `start_date` (DATE)
- `end_date` (DATE, NOT NULL)
- `status` (VARCHAR(30), NOT NULL, DEFAULT 'active')
- `owner_division_id` (BIGINT, REFERENCES divisions(id))
- `document_ref` (TEXT)
- `notes` (TEXT)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**: `idx_contracts_expiry` ON contracts(end_date, status)

### 2.13c Tabel `contract_number_sequences` (Reservasi Nomor Kontrak)
- `sequence_year` (INTEGER, PRIMARY KEY) — satu counter untuk setiap tahun.
- `last_sequence` (INTEGER, NOT NULL, default 0) dan `updated_at` (TIMESTAMPTZ).
- Alokasi `CTR-YYYY-NNNN` dilakukan dalam transaksi PostgreSQL menggunakan `INSERT ... ON CONFLICT DO UPDATE ... RETURNING`; counter dibagi semua instance aplikasi.
- Saat startup, counter direkonsiliasi dari `contracts.contract_number` dengan `GREATEST` sehingga nilai yang sudah direservasi tidak turun. Gap diperbolehkan bila penyimpanan kontrak setelah reservasi gagal; nomor tidak digunakan ulang.

### 2.14 Tabel `notifications` (Notifikasi Sistem & Perutean Divisi)
- `id` (VARCHAR(64), PRIMARY KEY)
- `recipient_user_id` (VARCHAR(64), REFERENCES users(id))
- `recipient_role` (VARCHAR(50))
- `recipient_division_id` (BIGINT, REFERENCES divisions(id))
- `title` (VARCHAR(255), NOT NULL)
- `message` (TEXT, NOT NULL)
- `severity` (VARCHAR(30), NOT NULL) — `'critical'`, `'action_required'`, `'warning'`, `'info'`, `'success'`
- `category` (VARCHAR(40), NOT NULL) — `'sla'`, `'warranty'`, `'loan'`, `'movement'`, `'disposal'`, `'contract'`, `'reconciliation'`, `'system'`
- `link_type` (VARCHAR(40)) — `'asset'`, `'loan'`, `'ticket'`, `'reconciliation'`
- `link_id` (VARCHAR(64))
- `is_read` (BOOLEAN, NOT NULL, DEFAULT FALSE)
- `created_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**:
  - `idx_notifications_user_read` ON notifications(recipient_user_id, is_read, created_at DESC)
  - `idx_notifications_division_read` ON notifications(recipient_division_id, is_read, created_at DESC)

### 2.15 Tabel `audit_logs` (Rekam Jejak Audit BUMD)
- `id` (VARCHAR(64), PRIMARY KEY)
- `action` (VARCHAR(100), NOT NULL) — Contoh: `'ASSET_CREATED'`, `'LOAN_APPROVED'`, `'TICKET_CREATED'`
- `entity` (VARCHAR(100), NOT NULL) — `'Assets'`, `'Loans'`, `'Tickets'`, `'Users'`, `'MeetingRooms'`
- `entity_id` (VARCHAR(64))
- `user_id` (VARCHAR(64), REFERENCES users(id))
- `user_name` (VARCHAR(200), NOT NULL)
- `user_role` (VARCHAR(50), NOT NULL)
- `details` (TEXT, NOT NULL)
- `ip_address` (INET)
- `timestamp` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())
- **Indeks Penting**: `idx_audit_entity` ON audit_logs(entity, entity_id, timestamp DESC)

### 2.16 Tabel `gabah_state` (Bridge Cache & Standalone Snapshot)
Menyimpan recovery snapshot JSONB untuk domain data sistem. Session aktif tidak disimpan: payload hanya menyertakan `sessions: []` sebagai placeholder kompatibilitas, dan loader menghapus properti `sessions` dari snapshot lama sebelum hydration.
- `id` (SMALLINT, PRIMARY KEY, CHECK (id = 1))
- `payload` (JSONB, NOT NULL) — Menyimpan bundle data: `users`, `sessions: []` (placeholder kosong; bukan sesi aktif), `assets`, `movements`, `loans`, `tickets`, `notifications`, `auditLogs`, `rooms`, `roomReservations`, `categories`, `locations`, `divisions`, `meetingTypes`, `meetingFacilities`
- `updated_at` (TIMESTAMPTZ, NOT NULL, DEFAULT NOW())

---

## 3. Entitas Ruang Rapat & Operasional Khusus (State Models)

Model entitas berikut dikelola melalui `server/db.ts` dan disinkronkan ke PostgreSQL melalui JSONB `gabah_state`:
1. `rooms` (`ServerMeetingRoom`): Ruang Rapat VIP Direksi, Cipinang Utama, SPHP, IT Center (kapasitas, fasilitas, status ketersediaan, warna tag).
2. `roomReservations` (`ServerRoomReservation`): Nomor reservasi (`RSV-2026-xxxx`), pemohon, jumlah peserta, tanggal/jam, fasilitas IT/GA, pesanan konsumsi, permintaan dokumentasi foto/video Humas, approval GA/VIP auto-approval, dan status checkin/checkout.
3. `meetingTypes` & `meetingFacilities`: Master data jenis rapat dan katalog inventaris fasilitas rapat.
4. `maintenances` (`ServerMaintenance`): Jadwal servis berkala, estimasi biaya, biaya aktual, teknisi, vendor, dan checklist teknis.

---

## 4. Trigger Pencegahan Tabrakan Jadwal (PL/pgSQL Trigger)

Diterapkan pada `server/migrations/003_loan_anti_collision_trigger.sql`:

```sql
CREATE OR REPLACE FUNCTION check_loan_schedule_collision()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('approved', 'borrowed') THEN
    IF EXISTS (
      SELECT 1 FROM loans
      WHERE asset_id = NEW.asset_id
        AND id <> NEW.id
        AND status IN ('approved', 'borrowed')
        AND NEW.start_date < due_date
        AND NEW.due_date > start_date
    ) THEN
      RAISE EXCEPTION 'Tabrakan Jadwal: Aset sudah direservasi atau dipinjam pada rentang tanggal tersebut.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_check_loan_schedule_collision ON loans;
CREATE TRIGGER trg_check_loan_schedule_collision
  BEFORE INSERT OR UPDATE OF asset_id, start_date, due_date, status
  ON loans
  FOR EACH ROW
  EXECUTE FUNCTION check_loan_schedule_collision();
```


## 9. Migration file inventory — main snapshot 23 November 2026

> File inventory only, extracted from `server/migrations/` at main SHA `f39db6b8fd819d301f49815c7a33a04c80b2a6c0`. This does not prove that every migration applies cleanly, is idempotent, or upgrades a representative legacy database. Fresh-install and legacy-upgrade paths require separate PostgreSQL integration tests. Migration SQL is the schema authority; this design document must be updated when migrations change.

Found 47 SQL migration files:

- `server/migrations/001_gabah_normalized_schema.sql`
- `server/migrations/002_gabah_auth_hardening.sql`
- `server/migrations/003_loan_anti_collision_trigger.sql`
- `server/migrations/004_contract_management.sql`
- `server/migrations/005_contract_notification_delivery.sql`
- `server/migrations/006_org_model_masters.sql`
- `server/migrations/007_asset_managing_unit.sql`
- `server/migrations/008_asset_location_master.sql`
- `server/migrations/009_asset_category_master.sql`
- `server/migrations/010_dynamic_rbac_foundation.sql`
- `server/migrations/011_dynamic_rbac_legacy_backfill.sql`
- `server/migrations/012_dynamic_rbac_permission_catalog_expansion.sql`
- `server/migrations/013_dynamic_rbac_dashboard_permission_seed.sql`
- `server/migrations/014_dynamic_rbac_assets_read_permission_seed.sql`
- `server/migrations/015_room_reservations.sql`
- `server/migrations/016_dynamic_rbac_asset_write_permissions_seed.sql`
- `server/migrations/017_dynamic_rbac_movements_read_permission_seed.sql`
- `server/migrations/018_dynamic_rbac_knowledge_permissions_seed.sql`
- `server/migrations/019_dynamic_rbac_vendor_write_permissions_seed.sql`
- `server/migrations/020_dynamic_rbac_maintenance_permissions_seed.sql`
- `server/migrations/021_dynamic_rbac_ga_it_workstation_read.sql`
- `server/migrations/022_dynamic_rbac_it_ga_asset_owner_scopes.sql`
- `server/migrations/023_dynamic_rbac_employee_and_navigation_permissions.sql`
- `server/migrations/024_dynamic_rbac_core_operational_permissions.sql`
- `server/migrations/025_dynamic_rbac_audit_and_admin_permissions.sql`
- `server/migrations/026_map_branch_accounts_to_employee_location.sql`
- `server/migrations/027_dynamic_rbac_asset_catalog_read.sql`
- `server/migrations/028_dynamic_rbac_user_directory_read.sql`
- `server/migrations/029_rbac_module_scoped_data_scopes.sql`
- `server/migrations/030_rbac_primary_role_assignment.sql`
- `server/migrations/031_employee_primary_role_with_job_capabilities.sql`
- `server/migrations/032_rbac_owner_scope_exclusions.sql`
- `server/migrations/033_current_office_location_master.sql`
- `server/migrations/034_dynamic_rbac_room_reservation_capabilities.sql`
- `server/migrations/036_dynamic_rbac_auditor_ticket_create_deny.sql`
- `server/migrations/042_module_lifecycle_registry.sql`
- `server/migrations/043_asset_numbering_rules.sql`
- `server/migrations/044_pibc_me_helpdesk_queue.sql`
- `server/migrations/045_rpc_location_label_consistency.sql`
- `server/migrations/046_dynamic_me_queue_capability.sql`
- `server/migrations/047_me_ticket_assignment_permission.sql`
- `server/migrations/098_loan_collision_asset_lock.sql`
- `server/migrations/099_room_reservation_collision_lock.sql`
- `server/migrations/100_audit_log_immutability.sql`
- `server/migrations/101_shared_rate_limit_buckets.sql`
- `server/migrations/102_notification_rule_settings.sql`
- `server/migrations/103_system_settings_company_profile.sql`

**NOT VERIFIED by this inventory:** execution order/ledger behavior, actual schema after full migration, foreign-key/index/trigger definitions, upgrade from legacy snapshots, rollback safety, and PostgreSQL restore.

## 10. Current migration filename inventory — main observation 29 November 2026

> This is a filename inventory only, not proof of successful execution, schema correctness, or legacy upgrade safety. Compared with the 23 November snapshot above, four additional migrations are now present. Current directory contains **51 SQL migration files**; gaps in numbering are intentional historical gaps unless a migration ledger proves otherwise.

Additional migrations observed on current `main` after the 23 November inventory:

- `server/migrations/048_dynamic_employee_profile_normalization.sql`
- `server/migrations/049_dynamic_rbac_read_only_policy.sql`
- `server/migrations/104_contract_number_sequences.sql`
- `server/migrations/105_room_reservation_exclusion_constraint.sql`

The earlier 47-file list remains as a dated historical inventory. The current 51-file count was derived from the current `server/migrations/` directory on 29 November 2026. Before schema changes, inspect all 51 migration files and the migration runner; do not edit an already-applied migration to change production schema.

### Current persistence semantics observed in `server/persistence.ts`

- PostgreSQL becomes authoritative after successful initialization.
- A PostgreSQL pool/runtime/write failure after activation is latched; writes fail closed with HTTP 503 until service recovery and application restart.
- No silent file-store fallback occurs after PostgreSQL has become authoritative.
- File-store is allowed only in standalone/development startup modes; production fails fast if PostgreSQL is unavailable.
- JSON snapshot and `gabah_state` are recovery copies written after PostgreSQL commit, not an alternative authoritative store.
- Active sessions are memory-only. Persisted payloads contain an empty `sessions: []` placeholder; legacy snapshot session values are stripped before hydration.
- Full fresh-install, upgrade-from-existing-volume, rollback, backup/restore and schema-parity verification remain separate test obligations.

