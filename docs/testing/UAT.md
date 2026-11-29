# GABAH — User Acceptance Testing (UAT) & Verification Guide

**Dokumen:** `docs/testing/UAT.md`  
**Sistem:** GABAH (*General Asset, Business & Automated Helpdesk*)  
**Organisasi:** PT Food Station Tjipinang Jaya (Perseroda)  
**Status:** Rencana UAT; skenario harus dijalankan dan ditandatangani pemilik proses sebelum go-live. Dokumen ini bukan bukti seluruh skenario telah lulus. Ikuti [Documentation Authority & AI Handoff Guide](../GABAH-DOCUMENTATION-CONTROL.md) dan [Master Test Strategy](./MASTER-TEST-STRATEGY.md) untuk menjaga istilah, status, dan bukti tetap konsisten.  
**Terakhir Diperbarui:** 29 November 2026

> **Batas bukti:** Bagian hasil PASS/angka total pengujian yang tercatat dari siklus terdahulu adalah HISTORICAL dan hanya berlaku pada commit/run yang disebutkan di catatan asal. Jangan menganggapnya sebagai hasil UAT pada HEAD saat ini. Setiap siklus baru harus mengisi bukti dan SHA aktual.

---

## 1. Lingkungan Pengujian (Test Environment)

- **Runtime tunggal Development/UAT**: Docker Compose (app + PostgreSQL 17).
- **URL browser default**: `http://localhost` (host port 80; dapat diubah melalui `GABAH_WEB_PORT`).
- **Aplikasi**: container `gabah_app`, port internal 3000.
- **Database**: container `gabah_database`; aplikasi selalu menggunakan `PGHOST=database` dan `PGPORT=5432` pada jaringan Compose.
- **Session Transport**: HttpOnly cookie `gabah_session` (SameSite=Strict; Secure pada production); browser tidak menyimpan token sesi di localStorage.
- **Metode Pengujian**: UI end-to-end melalui browser, API assertions, regression scripts, serta CI. Jangan menjalankan server Node/TSX host bersamaan dengan database Docker.
- **Standar utama**: ikuti [MASTER-TEST-STRATEGY.md](./MASTER-TEST-STRATEGY.md). Jalankan `docker compose config --quiet`, `docker compose up -d --build`, periksa `docker compose ps` dan `docker compose logs --tail=200 app`, lalu akses `http://localhost`.
- **Peringatan data**: jangan gunakan `docker compose down -v` pada environment yang datanya ingin dipertahankan.

---

## 2. Matriks Persona Pengujian (Role, Capability, Unit, Jabatan, dan Lokasi)

> **SECURITY:** Jangan menulis password, token, atau kredensial aktual di dokumen, log, screenshot, atau commit. Gunakan akun uji yang dibuat melalui provisioning/reset resmi pada database UAT. Email dan nama dari seed lama bukan daftar pegawai resmi dan tidak boleh dipakai sebagai dasar mapping HR atau assignment produksi.

> **Penting:** Dynamic RBAC tidak memiliki daftar role bisnis tertutup. Baris di bawah adalah cakupan persona yang wajib diuji, bukan daftar role yang harus dikodekan permanen. Siapkan akun uji terpisah untuk setiap konteks dan catat ID/assignment aktual pada bukti UAT yang disanitasi.

| Persona uji | Konfigurasi yang harus disiapkan | Fokus pengujian |
|:---|:---|:---|
| Admin GABAH (Superadmin) | Profil utama Admin GABAH dengan grant administrasi global | Administration, user/role, permission, scope, master, konfigurasi, audit |
| Karyawan + role tambahan IT Support | Permission modul IT dan owner scope IT | Aset IT lintas lokasi, tiket IT, tugas/support, lifecycle yang diizinkan |
| Karyawan + role tambahan GA asset operator | Permission operasional GA dan owner scope GA | Aset GA, sarpras, peminjaman/approval sesuai kewenangan |
| Karyawan + role tambahan GA (read-only workstation) | Grant khusus `assets.read.it_workstations` tanpa permission mutasi IT | Hanya baca Laptop/PC owner IT; direct API mutation harus ditolak |
| Karyawan HO | Fungsi dasar karyawan dan office location HO | Aset pribadi/pool, tiket sendiri, reservasi dan layanan mandiri |
| Karyawan RPC | Fungsi dasar karyawan dan office location RPC/SC | Lokasi kerja tidak otomatis memberi role, owner scope, atau akses aset |
| Karyawan PIBC | Fungsi dasar karyawan dan office location PIBC | Lokasi kerja tidak otomatis memberi role, owner scope, atau akses aset |
| ME / Perawatan | Permission maintenance/tickets yang disetujui dan scope unit terkait | Routing dan penanganan tiket ME PIBC |
| Humas capability | Akun karyawan dengan capability/permission Humas yang eksplisit | Antrean dokumentasi dan notifikasi yang memang ditugaskan |
| Sekretariat Direksi capability | Akun karyawan dengan capability/permission sekretariat yang eksplisit | Reservasi VIP dan fungsi sekretariat sesuai grant |
| Karyawan + role tambahan Auditor | Grant baca audit yang eksplisit; tidak ada grant mutasi | Baca sesuai scope; semua operasi mutasi ditolak |
| Custom role | Role buatan Superadmin dengan permission/scope minimal | Verifikasi granularitas, persistensi, revoke, dan default-deny |

---

## 3. Skenario Pengujian UAT

> **Prinsip model organisasi:** Supply Chain dan PIBC adalah unit/lokasi, bukan role aplikasi permanen. Lokasi kantor aktif saat ini: HO, PIBC, RPC/SC, Pangsub, dan Kantor Perawatan. Subang tidak aktif. Owner aset berbeda dari lokasi fisik dan lokasi kerja pegawai. Pengujian akses dilakukan terhadap permission dan scope efektif di PostgreSQL.

### Skenario 1: Autentikasi, Token Sesi & Logout
- **Tujuan**: Memastikan sesi diterbitkan dengan aman dan dibersihkan saat logout.
- **Langkah Pengujian**:
  1. Buka halaman login. Masukkan email admin dan password kredensial resmi (lihat Seksi 2 — placeholder, bukan nilai nyata).
  2. Periksa response login: cookie `gabah_session` harus memiliki atribut HttpOnly, SameSite=Strict, dan Secure pada production; response JSON tidak boleh memuat token sesi.
  3. Pastikan browser tidak menyimpan token sesi di localStorage, lalu lakukan logout melalui menu avatar kanan atas.
  4. Verifikasi cookie dihapus, sesi server dicabut, dan pengguna diarahkan kembali ke halaman login.
  5. Uji request mutasi cookie tanpa Origin dan dengan Origin berbeda; keduanya harus ditolak (403).
- **Kriteria Lulus**: Status login 200, cookie aman terbit, token tidak ada di JSON/localStorage, logout mencabut sesi, dan CSRF Origin negatif ditolak (403).

---

### Skenario 2: Matriks Permission dan Scope Aset
- **Tujuan**: Memastikan owner, lokasi, dan akses tidak tercampur.
- **Langkah Pengujian**:
  1. Login sebagai Karyawan dengan role tambahan IT. Pastikan aset owner IT terlihat di HO, PIBC, RPC/SC, Pangsub, dan lokasi lain yang terdaftar; aset owner lain tidak dapat dimutasi oleh IT.
  2. Login sebagai Karyawan dengan role tambahan GA. Pastikan aset owner GA terlihat lintas lokasi. Jika permission assets.read.it_workstations aktif, hanya Laptop/PC owner IT yang dapat dibaca; mutasi langsung via API harus ditolak.
  3. Login sebagai Karyawan di lokasi RPC dan PIBC. Pastikan fungsi dasar karyawan tersedia; lokasi kerja tidak otomatis membuka katalog aset unit/lokasi.
  4. Uji aset historis dengan owner SC/PIBC secara read/review sesuai grant sementara yang disahkan. Jangan menganggap RPC/SC atau PIBC sebagai owner domain baru. Aset owner ambigu tetap menunggu klasifikasi per aset; lokasi fisik tidak memberi hak mutasi.
  5. Login sebagai Karyawan dengan role tambahan Humas dan Sekretariat Direksi. Pastikan fungsi dasar karyawan tersedia serta kapabilitas tambahan muncul hanya bila role tambahan/permission diberikan.
  6. Login sebagai Karyawan dengan role tambahan Auditor. Pastikan data yang diberi scope audit dapat dibaca dan seluruh operasi mutasi ditolak.
  7. Uji user tanpa role, role nonaktif, dan role tanpa scope: akses harus gagal tertutup.
- **Kriteria Lulus**: API list dan detail-by-ID mengembalikan record sesuai permission + scope; endpoint mutasi menolak akses di luar scope. Verifikasi dilakukan langsung ke API, bukan hanya menu.

---

### Skenario 2A: Assignment Multi-Role dan Persistensi
- **Tujuan**: Memastikan role primer dan role tambahan berjalan bersama dan tidak hilang setelah persistensi/restart.
- **Langkah Pengujian**:
  1. Sebagai Super Admin, buka Administrasi → Pengguna → pilih satu akun uji.
  2. Catat role primer, lalu tambahkan satu role fungsi yang telah disetujui dan memiliki permission/scope terbatas.
  3. Simpan; verifikasi assignment melalui UI dan endpoint administrasi yang dilindungi Super Admin.
  4. Jalankan operasi bisnis normal yang memicu persistensi, lalu restart aplikasi.
  5. Muat ulang assignment dan uji menu, API read, dan API write sesuai permission/scope kedua role.
  6. Ubah role primer melalui alur resmi; pastikan role tambahan yang masih sah tetap ada.
- **Kriteria Lulus**: Role tambahan tetap tersimpan setelah persistensi dan restart; tidak ada assignment yang dipulihkan/dihapus tanpa tindakan administrator; perubahan tercatat pada audit log.

### Skenario 2B: Auditor sebagai Role Tambahan

- **Tujuan**: Memastikan Auditor tetap read-only walaupun diberikan sebagai role tambahan kepada pegawai yang sudah memiliki role lain.
- **Langkah Pengujian**:
  1. Buat akun uji Karyawan dengan satu role tambahan yang memiliki hak tulis terbatas.
  2. Sebagai Super Admin, tambahkan role Auditor tanpa menghapus role primer maupun role tambahan yang sudah ada.
  3. Coba akses endpoint GET yang memang diberi kewenangan audit.
  4. Coba POST/PATCH/DELETE langsung ke API modul yang sebelumnya dapat ditulis oleh role lain.
  5. Periksa audit log dan assignment role setelah restart aplikasi.
- **Kriteria Lulus**: Akses baca sesuai grant audit tetap berfungsi; semua operasi mutasi ditolak HTTP 403. Role Auditor tidak boleh kehilangan sifat read-only karena dikombinasikan dengan role lain.

---

### Skenario 2C: Pembuatan Pegawai dan Lokasi Kerja

- **Tujuan**: Memastikan akun baru dibuat dengan role primer pegawai dan lokasi kerja yang independen.
- **Langkah Pengujian**:
  1. Sebagai Super Admin, buat akun baru dengan role primer Karyawan.
  2. Pilih lokasi kantor dari master aktif (misalnya PIBC atau RPC/SC); jangan memilih Supply Chain/PIBC sebagai role aplikasi.
  3. Simpan akun dan pastikan lokasi kerja tersimpan pada atribut office location.
  4. Jika pegawai memiliki tugas khusus, tetapkan role tambahan melalui tombol Role; jangan mengubah role primer hanya karena unit/lokasi.
  5. Periksa daftar pengguna: role primer dan role tambahan harus terlihat terpisah.
- **Kriteria Lulus**: Akun tetap Karyawan dengan lokasi kerja yang dipilih; penambahan role fungsi tidak mengubah lokasi atau role primer.

---

### Skenario 3: Pendaftaran Aset & Validasi Duplikasi
- **Tujuan**: Memverifikasi nomor kanonikal dihasilkan secara atomik dan nomor duplikat ditolak.
- **Langkah Pengujian**:
  1. Login sebagai Karyawan dengan role tambahan IT. Buka modal *Tambah Aset Baru*.
  2. Pilih kategori "Laptop / Notebook", masukkan nama "Lenovo ThinkPad P14s", serial number `SN-TEST-001`.
  3. Simpan aset. Verifikasi nomor mengikuti aturan generator aktif yang dikonfigurasi Superadmin. Jangan mengasumsikan format contoh IT-HLT-2026-xxxx sebagai standar korporat final.
  4. Coba daftarkan aset kedua dengan serial number yang sama (`SN-TEST-001`).
- **Kriteria Lulus**: Aset pertama tersimpan, aset kedua ditolak dengan pesan error serial number duplikat.

---

### Skenario 4: Penugasan Aset (*Assignment*) & Mutasi Lokasi
- **Tujuan**: Memastikan penugasan dan relokasi fisik tercatat ke `asset_movements` dan `audit_logs`.
- **Langkah Pengujian**:
  1. Login sebagai `IT`. Pilih salah satu laptop IT yang berstatus `available`.
  2. Klik tombol *Tugaskan Karyawan* $\to$ pilih Hendra Wijaya (Karyawan) $\to$ Simpan.
  3. Verifikasi status aset berubah menjadi `assigned`.
  4. Login sebagai Hendra Wijaya $\to$ buka tab *Aset Saya* $\to$ verifikasi laptop tersebut muncul di daftar unit kerjanya.
  5. Kembali ke akun IT $\to$ klik *Kembalikan ke Gudang* (*Unassign*) $\to$ status kembali `available`.
- **Kriteria Lulus**: Riwayat perpindahan tersimpan di tabel `asset_movements`.

---

### Skenario 5: Peminjaman Barang & Deteksi Tabrakan Jadwal (Anti-Collision)
- **Tujuan**: Membuktikan server mencegah dua peminjaman aset yang sama pada rentang tanggal yang tumpang tindih, mempertahankan penguncian aset yang belum benar-benar dikembalikan, dan mengizinkan reservasi masa depan yang tidak bertabrakan sesuai kebijakan yang telah diintegrasikan.
- **Prasyarat**: Gunakan database UAT terpisah dan satu aset pool sintetis berstatus loanable/available. Jangan memakai record produksi. Pilih aset dari master aktual; jangan mengunci skenario pada nomor aset atau format penomoran korporat yang belum disahkan.
- **Langkah Pengujian (tanggal relatif terhadap hari UAT)**:
  1. Login sebagai akun Karyawan UAT. Ajukan pinjaman aset pool yang dipilih dengan periode mulai 10 hari kalender dari tanggal UAT sampai 14 hari kalender dari tanggal UAT.
  2. Login sebagai pegawai UAT yang memiliki permission/scope approval owner terkait (misalnya GA untuk aset owner GA atau IT untuk aset owner IT). Setujui permohonan; pastikan status menjadi `approved`.
  3. Login sebagai Karyawan UAT lain. Ajukan aset yang sama untuk periode mulai 12 hari kalender dari tanggal UAT sampai 16 hari kalender dari tanggal UAT (bertumpang tindih dengan permohonan pertama).
  4. **Overdue custody lock (setelah PR #336 terintegrasi):** buat pinjaman uji yang sudah melewati tanggal rencana kembali tetapi belum memiliki transaksi return/handover selesai; permohonan baru pada rentang yang konflik harus tetap ditolak.
  5. **Non-overlapping reservation (setelah PR #338 terintegrasi):** pada aset berstatus `reserved`, ajukan periode masa depan yang tidak beririsan dengan reservation/loan yang sudah disetujui; server harus mengizinkan permohonan jika tidak ada konflik aktual.
- **Kriteria Lulus**:
  - Permohonan kedua yang overlap ditolak server dengan pesan `Tabrakan Jadwal: Aset sudah direservasi atau dipinjam pada rentang tanggal tersebut.`
  - Aset overdue yang belum benar-benar dikembalikan tetap terkunci.
  - Reservasi masa depan non-overlap tidak ditolak hanya karena status agregat aset `reserved`; pemeriksaan harus berdasarkan rentang waktu.
  - List, detail-by-ID, dan approval tetap memeriksa permission serta owner scope; UI tidak boleh menjadi satu-satunya pengaman.

---

### Skenario 6: Helpdesk Tiket & Perhitungan SLA Otomatis
- **Tujuan**: Memastikan SLA dihitung otomatis berdasarkan prioritas kendala.
- **Langkah Pengujian**:
  1. Login sebagai `Karyawan` $\to$ buat tiket baru: Kategori `IT`, Prioritas `Urgent`, Judul "Server ERP Tidak Dapat Diakses".
  2. Verifikasi tiket memiliki `sla_hours: 4` dan deadline 4 jam dari waktu pembuatan.
  3. Login sebagai `IT` $\to$ terima tiket, perbarui status menjadi `in_progress`, lalu `resolved` dengan catatan solusi.
- **Kriteria Lulus**: SLA dihitung tepat, notifikasi terkirim ke divisi IT, dan audit log tercatat.

---

### Skenario 7: Preventive Maintenance & Uji Tera
- **Tujuan**: Memvalidasi pencatatan pemeliharaan berkala dan tera resmi PIBC.
- **Langkah Pengujian**:
  1. Login sebagai pegawai Karyawan unit/lokasi PIBC dengan permission dan scope maintenance yang disahkan $\to$ buka tab *Servis & Maintenance*.
  2. Daftarkan jadwal kalibrasi tera untuk "Jembatan Timbang Truk 60 Ton".
  3. Masukkan nama vendor/balai metrologi, estimasi biaya, dan frekuensi tahunan.
  4. Selesaikan jadwal servis dengan mengisi biaya riil dan checklist teknis.
- **Kriteria Lulus**: Data tersimpan di modul maintenance dan log audit tercatat.

---

### Skenario 8: Reservasi Ruang Rapat VIP & Notifikasi Multi-Divisi
- **Tujuan**: Memverifikasi alur VIP auto-approval dan notifikasi otomatis lintas divisi.
- **Langkah Pengujian**:
  1. Login sebagai Karyawan dengan capability tambahan Sekretaris Direksi yang telah disahkan. Buka modul *Ruang Rapat* $\to$ buat reservasi di "Ruang Rapat VIP Direksi".
  2. Centang:
     - Fasilitas IT: *Polycom Studio Video Conference* & *Smart TV 85" 4K*
     - Fasilitas GA: *Sound System & Wireless Mic*
     - Konsumsi: *VIP Buffet (15 Pax)*
     - Dokumentasi: *Dokumentasi Foto & Video Liputan*
  3. Submit reservasi.
  4. **Verifikasi Status**: Reservasi otomatis berstatus `approved` tanpa menunggu persetujuan GA.
  5. **Verifikasi Notifikasi**:
     - Login sebagai `IT` $\to$ Cek lonceng notifikasi: Muncul *"Permintaan Fasilitas IT Ruang Rapat"*.
     - Login sebagai `GA` $\to$ Cek lonceng: Muncul *"Kebutuhan Sarana GA"* dan *"Permintaan Konsumsi Pantry"*.
     - Login sebagai Karyawan dengan role tambahan Humas $\to$ Cek lonceng: Muncul *"Permintaan Dokumentasi Humas: VIP Buffet & Liputan"*.
- **Kriteria Lulus**: Keempat divisi menerima notifikasi sesuai tugas masing-masing secara akurat.

---

### Skenario 10: Contract Management (Domain Tersendiri) & Kategori Tiket
1. **Kategori tiket**: kategori tiket baru hanya `IT`, `GA`, dan `ME`. Software/license/SaaS, hardware, jaringan, server, dan akun → `IT`; fasilitas gedung/kendaraan/sarana umum → `GA`; mesin, mekanikal, elektrikal, dan perawatan teknis PIBC → `ME`. `SC`/`PIBC` hanya boleh muncul saat membaca histori tiket lama, bukan sebagai kategori baru. Tidak ada opsi License/General/Contract di form.
2. **Create Contract** untuk owner domain aktif yang telah disahkan (saat ini minimal IT dan GA) — owner harus berasal dari master aktif dan scope efektif user. Domain owner baru hanya dapat dipakai setelah ditambahkan/diaktifkan eksplisit oleh Superadmin. RPC/SC dan PIBC tidak boleh dipilih sebagai owner baru. Pertahankan dan baca record historis berkode SC/PIBC; jangan mengubahnya lewat skenario UAT.
3. **Dokumen kontrak**: unggah PDF/DOC/JPG yang sah, unduh kembali sebagai PIC/owner yang berwenang, dan pastikan user di luar scope menerima 404. Restart aplikasi; file harus tetap dapat diunduh. Backup database dan volume uploads harus diuji bersama.
3. **Reminder 60/35/7 hari**: kontrak dengan end_date mendekati threshold menampilkan status WARNING/URGENT/CRITICAL beserta sisa hari; `POST /api/contracts/reminders/run` mengantre notifikasi sekali per threshold per hari.
4. **Email & Telegram**: log pengiriman muncul di `GET /api/contracts/:id/notification-logs` dengan status JUJUR per channel: `sent` (terkirim nyata), `skipped` (provider belum dikonfigurasi — memerlukan `GABAH_SMTP_HOST`+`GABAH_SMTP_FROM` untuk email, `TELEGRAM_BOT_TOKEN` untuk Telegram; recipient divisi tanpa email/chat id juga `skipped`), atau `failed` (provider dikonfigurasi tapi gagal — host tak terjangkau, token invalid). **Tidak pernah ada status sukses palsu.** Scheduler otomatis berjalan tiap `GABAH_REMINDER_INTERVAL_MS` (default 1 jam, leader-lock `pg_try_advisory_lock(842201)` untuk multi-instance); status via `GET /api/contracts/reminders/scheduler-status` (Admin-only).
5. **Linked Ticket**: dari kartu kontrak, buat tiket terkait → tiket tersimpan dengan `contract_id` dan audit log tercatat.
6. **Renewal outcome & expired**: keputusan renewed/not_renewed tersimpan; kontrak lewat end_date berstatus expired.
7. **Restricted access**: kontrak restricted tidak terlihat oleh divisi lain; PIC/divisi/Admin tetap dapat mengakses; Auditor membaca.
8. **Audit trail**: created/updated/document/renewal/reminder tercatat pada audit log.

### Skenario 9: Administration Control Panel (Khusus Super Admin)
- **Tujuan**: Memastikan menu kontrol administrasi hanya dapat diakses oleh Super Admin.
- **Langkah Pengujian**:
  1. Login sebagai `IT` atau `GA` atau `Karyawan`. Periksa sidebar menu.
  2. Verifikasi tombol *Administration Control Panel* **tidak tampil**.
  3. Login sebagai akun berprofil utama `Admin GABAH` yang memiliki assignment Superadmin aktif.
  4. Verifikasi tombol *Administration Control Panel* tampil sesuai effective Superadmin permission; profil Admin GABAH tanpa assignment tersebut tidak boleh otomatis memperoleh hak global.
  5. Buka panel $\to$ uji tab *User Management*, *Organisasi*, *Master Data*, dan *Audit Trail*.
- **Kriteria Lulus**: Tombol dan modal administrasi hanya tersedia bagi akun dengan assignment Superadmin efektif; profil utama `Admin GABAH` tanpa assignment Superadmin tidak otomatis memperoleh akses.

---

### Skenario 11: Pengujian Keamanan Negatif (Negative / Security Testing)
- **Tujuan**: Menguji ketahanan terhadap percobaan bypass, penolakan mutasi pada role read-only, dan enforcement backend.
- **Langkah Pengujian**:
  1. **Uji ID Spoofing**: Kirim request API menggunakan token user biasa tetapi menambahkan header `x-user-id: USR-01`.
     - *Hasil Diharapkan*: Server merespon HTTP `403 Forbidden` (`Percobaan manipulasi identitas (ID spoofing) terdeteksi`).
  2. **Uji Generic Read-Only**: Login sebagai Karyawan dengan role fungsi kustom yang memiliki marker `security.read_only` serta satu permission mutasi. Coba lakukan request `POST /api/assets` atau `PATCH /api/tickets/1/status`.
     - *Hasil Diharapkan*: Server menolak mutasi dengan HTTP `403 Forbidden`; permission baca dan scope tetap mengikuti grant eksplisit. Ulangi dengan template Auditor untuk memastikan kompatibilitas.
  3. **Uji Unauthenticated Request**: Kirim request `GET /api/assets` tanpa menyertakan header Bearer token.
     - *Hasil Diharapkan*: Server merespon HTTP `401 Unauthorized` (tidak pernah auto-login sebagai Super Admin).
- **Kriteria Lulus**: Seluruh upaya pelanggaran keamanan ditolak dengan status HTTP yang tepat; marker read-only generik tidak memperluas data visibility.

---

## 4. Hasil Verifikasi Otomatis (1 Oktober 2026)

### 4.1 Verifikasi Live CR-04/CR-05 — `node scripts/cr04-cr05-verify.mjs`
Dijalankan fresh terhadap DB PostgreSQL test terisolasi (dibuat & di-drop otomatis oleh skrip); server di-boot dalam mode **production** dengan `DATABASE_URL` menunjuk DB tersebut.

**TOTAL: 36 | PASS: 36 | FAIL: 0**

| Area | Bukti |
|---|---|
| Migration chain 001–005 di DB kosong | ledger `schema_migrations` terisi 5 baris via boot server |
| Health & persistence | `/api/health` melaporkan `persistence: "postgresql"` (tanpa fallback senyap) |
| Skema legacy terselaras | kolom `contracts.owner_division` varchar ada; UNIQUE index idempotensi `contract_notification_logs` terpasang (2) |
| CRUD kontrak via API | create 201 → read-back 200 → PATCH notes diterapkan |
| RBAC | kontrak restricted 404 untuk divisi lain; probe linkage via tiket ditolak; Auditor read-only ditolak; `reminders/run` & `scheduler-status` 403 non-admin |
| Reminder sweep | EXPIRY_60/35/7 terkirim (kontrak sisa 5 hari); status jujur: 9 sent (in-app), 18 skipped (email/telegram unconfigured), 0 failed; derived status `expiring` |
| Idempotensi | sweep kedua pada due-day sama: queued=0 |
| Persisten lintas restart | kontrak (dengan PATCH), tiket+`contract_id`, dan 27 notification log selamat restart proses (PostgreSQL authoritative) |
| Fail-fast production | `DATABASE_URL` mati + NODE_ENV=production → proses exit non-zero, tidak pernah melayani request, tanpa fallback file |

### 4.2 Regresi Keamanan P0 — `node scripts/p0-security-verify.mjs`

**TOTAL: 37 | PASS: 37 | FAIL: 0** (CR-01/02/03/06 tetap tertutup setelah perubahan CR-04/CR-05)

### 4.3 Kejujuran Provider (bukti jalur gagal, `scripts/provider-failpath-check.mts`)
- Email ke host tak terjangkau → `{"ok":false,"error":"connect ECONNREFUSED 127.0.0.1:59999"}` (bukan sukses palsu).
- Telegram token invalid → `{"ok":false,"error":"Telegram API HTTP 401: Unauthorized"}`.

### 4.4 Kualitas Statik
- `npx tsc --noEmit` — PASS (0 error).
- `npm run build` (Vite + esbuild) — PASS.

### 4.5 Verifikasi Panel Administrasi (audit superadmin, 1 Oktober 2026)
Audit seluruh 10 menu Administration Control Panel menghasilkan perbaikan berikut (commits `e2441eb`, `129a22b`, dan berikutnya), semua diverifikasi live:
- **Fake-success dihapus**: Reset Sandi kini endpoint nyata `POST /api/users/:id/reset-password` (CSPRNG, hash PBKDF2, revokasi sesi CR-03, tampil sekali); Rekonsiliasi = audit integritas data nyata + ekspor anomali; Notification Center pakai state tersimpan tanpa tombol uji palsu.
- **Tampilan mengikuti server**: System Health membaca `/api/health` riil (latency, persistence CR-04, scheduler CR-05); Asset Numbering menampilkan sequence live dari `/api/numbering/sequences`; Notification Center menampilkan overview CR-05 dari `/api/contracts/reminders/overview` (admin-only, live-tested 200 admin / 403 non-admin).
- **Data lengkap**: audit log kini membawa `ip_address` (request context ALS, live-tested terisi) + search/filter/pagination; seed divisi 6 kode (SC, PIBC, IT, GA, Audit, Umum); badge dinamis; field `telegram_chat_id` + badge Nonaktif di user management.

### 4.7 Green Enterprise Theme & Asset Numbering Rule Administration (16 November 2026)
- Periksa konsistensi tema pada Login, Dashboard, katalog aset, header, sidebar, form, tabel, dan Administration Control Panel; warna status warning/danger/info harus tetap berbeda.
- Superadmin dapat melihat aturan yang tersinkron dari kombinasi owner-divisi/kategori aset yang sudah ada.
- Tambah aturan untuk kombinasi yang belum terdaftar; validasi separator dan panjang sequence 3–8 digit.
- Edit aturan yang sudah dipakai: separator/panjang sequence boleh berubah untuk nomor berikutnya, tetapi nomor aset historis tidak boleh berubah. Identitas owner-divisi/kode aset tetap terkunci setelah penggunaan.
- Nonaktifkan aturan: pembuatan aset baru pada kombinasi tersebut harus ditolak; aset lama tetap tampil dan dapat dikelola.
- Hapus aturan tanpa aset/sequence: harus mengetik tepat `DIV/CODE` dan mengisi alasan minimal 20 karakter; audit log mencatat aksi.
- Hapus aturan yang sudah dipakai: server harus menolak dengan HTTP 409 meskipun UI dimanipulasi.
- Verifikasi generator melanjutkan sequence di atas nomor tersimpan dan preview tidak mengonsumsi sequence.
- **Release gate:** CI sekarang mencakup alokasi nomor aset dan kontrak lintas dua instance serta kelanjutan counter setelah restart. Sebelum horizontal scaling, lakukan UAT operasional pada lingkungan HTTPS production-like termasuk gangguan koneksi PostgreSQL dan pemulihan; jangan menganggap CI menggantikan validasi deployment.
 
### 4.6 Data Contoh UAT Multi-Modul & Perbaikan Sesi (1 Oktober 2026)
- **Seed kontrak sampel (5)**: `seedInitialData()` kini mengisi `db.contracts` dengan tanggal relatif terhadap hari seed sehingga threshold reminder selalu bermakna — CTR-2026-0001 (sisa ±5 hari → EXPIRY_7), CTR-2026-0002 (±28 hari → EXPIRY_35 + NOTICE_DATE lewat), CTR-2026-0003 (±75 hari → EXPIRY_60), CTR-2026-0004 (auto-renewal jangka panjang), CTR-2026-0005 (restricted — terverifikasi tersembunyi dari peran non-PIBC/non-owner, terlihat bagi Admin & Auditor). Live-tested di DB fresh: `GET /api/contracts` = 5 (admin), sweep boot mengantre 51 log `EXPIRY_60/35/7` dengan status jujur.
- **Seed peminjaman & tiket ke-3**: LOAN-003 (pending_approval, peminjam USR-04) dan TKT-003 (kategory GA, medium) melengkapi target ≥3 data per modul (aset 17, vendor, ruang 7, reservasi 4, maintenance 3, kontrak 5, pinjaman 3, tiket 3).
- **Nomor kontrak PostgreSQL**: alokasi `CTR-YYYY-NNNN` menggunakan counter database atomik bersama semua instance; startup merekonsiliasi nomor historis tanpa menurunkan reservasi. PR #261 menambahkan CI dua-instance dan restart continuation; lakukan UAT operasional pada lingkungan HTTPS/production sebelum horizontal scaling.
- **Password uji seragam (dev/UAT saja)**: env `GABAH_TEST_PASSWORD` (diabaikan di production) me-reprovision SEMUA akun kanonikal saat boot. Live-tested: login 6 peran (admin/IT/GA/SC/PIBC/auditor) dengan password uji seragam → semua HTTP 200.
- **Fix logout**: `onLogout` kini selalu membersihkan token/user/viewMode meski panggilan server gagal (best-effort), `initAuth` menangani token stale (401 → clear + kembali ke login), dan sesi di-restore menampilkan loading alih-alih crash. Logout endpoint `POST /api/auth/logout` tetap terverifikasi P0 (CR-03).

### 4.8 Blocker Pengujian Eksternal (jujur)
- **Pengiriman email/Telegram nyata (status `sent` pada provider eksternal) belum dapat diuji end-to-end** — tidak ada SMTP relay maupun `TELEGRAM_BOT_TOKEN` di lingkungan verifikasi. Cakupan yang terverifikasi: jalur unconfigured→skipped, jalur gagal→failed dengan alasan jelas, dan pengiriman in-app→sent. Konfigurasi produksi: set env `GABAH_SMTP_*` dan `TELEGRAM_BOT_TOKEN` lalu ulangi verifikasi manual Seksi 3 Skenario 10 poin 4.
- **Docker build tidak dapat diverifikasi** (Docker tidak tersedia di lingkungan verifikasi).




### Skenario 2D: Isolasi Penerima Notifikasi berdasarkan Role Fungsi

- **Tujuan:** Memastikan notifikasi untuk IT, GA, dan Humas hanya terlihat dan dapat ditandai dibaca oleh penerima yang tepat.
- **Langkah:** Gunakan akun Karyawan dengan role tambahan IT, GA, dan Humas. Verifikasi notifikasi IT tidak tampil pada GA/Humas, notifikasi GA tidak tampil pada IT/Humas, dan notifikasi Humas tidak tampil pada IT/GA. Coba akses langsung `PATCH /api/notifications/:id/read` dari akun yang bukan penerima; API harus mengembalikan 404. Penerima yang benar harus dapat menandai notifikasi dibaca.
- **Bukti otomatis:** PR #321, CI run `45641748515` (live HTTP matrix IT/GA/Humas).
- **Status Browser UAT:** NOT RUN.

### Skenario 7A: Maintenance Lifecycle dan Validasi Payload

- **Tujuan:** Memastikan API tidak dapat melewati status maintenance dan tidak menerima payload non-object.
- **Langkah:** Buat jadwal baru dan pastikan status awal `scheduled`; transisikan `scheduled → in_progress → completed`; coba langsung `scheduled → completed` dan membuka ulang `completed → in_progress`, keduanya harus ditolak HTTP 409. Uji payload JSON null/non-object; API harus mengembalikan 400.
- **Bukti otomatis:** PR #319, CI run `45639035905` (live HTTP + PostgreSQL 17).
- **Status Browser UAT:** NOT RUN.

### Skenario 9A: Master Lokasi Fasilitas — Validasi dan Atomicity

- **Tujuan:** Memastikan field master lokasi tervalidasi dan PATCH gagal tidak mengubah sebagian record.
- **Langkah:** Sebagai Superadmin, kirim PATCH dengan `name` valid dan `address` numerik; API harus mengembalikan 400 dan GET berikutnya harus menunjukkan nama lama. Uji PATCH JSON null dan POST dengan nama non-string; keduanya harus 400.
- **Bukti otomatis:** PR #324, CI run `45643550850` (live organization-model HTTP regression).
- **Status Browser UAT:** NOT RUN.

### Skenario 2E: Custom Dynamic RBAC Read-Only Policy (implemented; UAT pending)
- **Prasyarat:** Buat role fungsi kustom non-Auditor dan tetapkan permission `security.read_only`; berikan juga satu atau lebih permission tulis untuk memastikan policy deny-write mengalahkan grant tulis. Scope baca harus eksplisit dan terbatas. Jangan gunakan akun/DB produksi.
- **Langkah:**
  1. Assign role tersebut kepada user uji dengan profil primer Karyawan.
  2. Verifikasi `GET /api/auth/me` tidak menampilkan hak Superadmin dan permission efektif tidak memuat permission mutasi.
  3. Uji GET pada modul yang memiliki permission + scope; hanya record di dalam scope yang boleh tampil.
  4. Uji POST, PUT, PATCH, dan DELETE terhadap endpoint mutasi yang relevan, termasuk direct-ID dan approval/status transitions; seluruhnya harus menerima HTTP 403.
  5. Uji variasi path huruf besar/kecil dan trailing slash; hasil deny-write harus tetap sama.
  6. Verifikasi logout dan tindakan baca notifikasi yang memang dikecualikan tetap berfungsi; pengecualian tidak boleh membuka mutasi lain.
  7. Cabut permission `security.read_only`, refresh sesi/policy sesuai kontrak, lalu verifikasi perilaku kembali mengikuti permission dan scope yang tersisa.
- **Kriteria Lulus:** Custom role non-Auditor dengan grant tulis tetap tidak dapat melakukan mutasi selama marker read-only aktif; Superadmin tidak dapat dielevasi melalui kombinasi assignment; read visibility tetap mengikuti scope eksplisit; revoke berlaku lintas instance sesuai SLA refresh policy.
- **Status implementasi `main` (29 November 2026): IMPLEMENTED secara kode, UAT browser belum dilakukan.** PR #301 telah MERGED ke `main` (merge commit `18f068bc2b0a5f5b8137abcf3bf656b3a6f934e6`) dan memperkenalkan capability `security.read_only`; role Auditor tetap kompatibel sebagai sumber policy read-only. Resolver read-only memfilter permission efektif dan deny-write harus tetap dipisahkan dari data visibility.
- **Bukti otomatis:** PR #301 exact-head CI PASS pada run `45625865976` untuk head `adc706edcb038b41a35bbfb2ea429f0293777169`. Issue #289 masih OPEN sebagai follow-up; jangan menutupnya hanya berdasarkan CI tanpa menuntaskan seluruh acceptance criteria dan browser UAT.
- **Status Browser UAT:** NOT RUN. Skenario di atas tetap harus dijalankan dengan akun persona nyata pada lingkungan UAT; hasil CI tidak menggantikan UAT.


## 5. Status Eksekusi UAT dan Release Gate — 29 November 2026

**Baseline repository:** `main` @ `9bb7fbed8b693159ef88c100e86748099f518320`. PR #366 hanya mengubah dokumentasi; tidak mengubah source code, migration, atau data aplikasi.

**CI main exact-head:** PASS — run [#46212826749](https://github.com/inieki-lab/gabah-gas/actions/runs/46212826749), 120/120 steps, pada SHA `9bb7fbed8b693159ef88c100e86748099f518320`. CI ini membuktikan pemeriksaan otomatis yang dijalankan, bukan browser UAT atau kesiapan produksi.

| Aktivitas | Status | Bukti / catatan |
|---|---|---|
| TypeScript + production build | PASS | Main CI #46212826749, 120/120 |
| Docker runtime smoke (Node 22 + PostgreSQL 17 + uploads volume) | PASS | Main CI #46212826749 |
| PostgreSQL 17 fresh DB + persistence integration | PASS | Main CI #46212826749 |
| P0 API security + regression suite | PASS | Main CI #46212826749 |
| Browser UAT per persona (Admin GABAH/Superadmin, Karyawan, IT, GA, Auditor, Humas, Sekretariat Direksi, ME) | NOT RUN | Perlu akun UAT dan browser pada environment pengguna |
| Role × menu × module × location matrix | NOT RUN | Uji tiap user/role tambahan, lokasi, direct URL, dan API |
| Custom Dynamic RBAC read-only | IMPLEMENTED / UAT PENDING | PR #301 merged (`18f068b`); CI #45625865976 PASS; issue #289 follow-up remains open; browser UAT belum dilakukan |
| Role permission/scope change session invalidation | CI PASS / UAT PENDING | PR #368 exact-head CI #46270453759 PASS 122/122; browser UAT wajib |
| Stalled module-status request timeout/retry | CI PASS / UAT PENDING | PR #368 exact-head CI #46270453759 PASS 122/122; browser UAT wajib |
| Ticket category filter by effective function | CI PASS / UAT PENDING | PR #363, exact-head CI #46130153397; belum merged |
| GA Software & SaaS menu boundary | CI PASS / UAT PENDING | PR #364, exact-head CI #46131411374; belum merged |
| Multi-role owner-scope union | CI PASS / UAT PENDING | PR #365, exact-head CI #46166326847; belum merged |
| Loan overdue/non-overlap schedule collision | CI PASS / UAT PENDING | PR #336/#338, stacked; no production DB touched |
| Upgrade rehearsal dari salinan database lama | NOT RUN | Jangan jalankan pada database produksi |
| Backup dan restore terverifikasi | NOT RUN | Perlu bukti restore, bukan hanya backup job |
| Staging deployment + rollback rehearsal | NOT RUN | Perlu environment staging |
| Business-owner sign-off | PENDING | Wajib sebelum go-live |

**Aturan interpretasi:** PR dengan CI PASS tetapi belum merged tidak boleh dicatat sebagai implementasi `main`. Browser UAT, upgrade rehearsal, backup/restore, staging rollback, dan persetujuan pemilik proses tetap merupakan release gate.

**Keputusan:** GABAH belum boleh dinyatakan production-ready. Catat tanggal, pelaksana, exact SHA, persona, lokasi, skenario, dan bukti hasil setiap UAT sebelum persetujuan go-live.
