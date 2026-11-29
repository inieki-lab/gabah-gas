# GABAH — Module Lifecycle & Access Control

**Status:** IMPLEMENTED pada main untuk registry, API enforcement, dan UI administrasi; validasi operasional/browser UAT per persona masih terbuka.  
**Baseline source:** `main` @ `9bb7fbed8b693159ef88c100e86748099f518320`  
**Review:** 29 November 2026  
**Migration:** `server/migrations/042_module_lifecycle_registry.sql`  
**Automated evidence:** Main CI #46212826749 (120/120); module registry/API/UI contract scripts termasuk dalam workflow. CI bukan pengganti browser UAT.

## 1. Tujuan dan batas

Module lifecycle mengatur ketersediaan global modul native GABAH tanpa menghapus data, mengubah identitas pegawai, atau menggantikan Dynamic RBAC.

Tiga lapisan kontrol harus tetap terpisah:

| Lapisan | Kontrol | Efek |
|---|---|---|
| Module lifecycle | Status global modul aktif/nonaktif | Modul nonaktif tidak dapat digunakan siapa pun |
| Role authorization | Permission pada role Dynamic RBAC | Menentukan aksi yang boleh dilakukan |
| User assignment | Assignment role tambahan ke user | Menentukan permission efektif user tanpa mengubah profil/jabatan |

Mengaktifkan modul tidak memberi permission kepada semua user. Memberi role tidak dapat melewati status modul nonaktif.

## 2. Registry dan migrasi yang diterapkan

Migration `042_module_lifecycle_registry.sql` membuat:
- `gabah_modules`: registry modul, status aktif, urutan, metadata, dan actor perubahan terakhir.
- `gabah_module_status_audit`: histori perubahan status dengan alasan, actor, status sebelumnya/baru, dan timestamp.

Migration bersifat additive/idempotent. Dua belas modul native yang sudah dikirim aplikasi di-seed sebagai Active: `dashboard`, `my_assets`, `meeting_rooms`, `assets`, `maintenance`, `loans`, `tickets`, `licenses`, `contracts`, `vendors`, `knowledge`, dan `reports`.

Registry tidak membuat atau mengubah assignment role maupun permission. Tabel audit dilindungi trigger PostgreSQL dari UPDATE, DELETE, dan TRUNCATE.

## 3. API dan otorisasi yang diterapkan

| Endpoint | Akses | Fungsi |
|---|---|---|
| `GET /api/modules` | User terautentikasi | Membaca status global untuk membangun navigasi |
| `PATCH /api/modules/:moduleKey` | Superadmin efektif | Mengubah status; `is_active` wajib boolean dan alasan 5–500 karakter |
| `GET /api/modules/:moduleKey/audit` | Superadmin efektif | Membaca histori perubahan status |

Perubahan status dan penulisan audit dilakukan dalam satu transaksi. Status yang tidak berubah tidak membuat audit event baru. Cache status backend berlaku 5 detik dan cache proses yang melakukan perubahan dihapus setelah update.

## 4. Enforcement backend

Guard module lifecycle berjalan setelah autentikasi dan sebelum handler bisnis pada endpoint API yang dikelola.

- Modul nonaktif menghasilkan `403 MODULE_DISABLED`.
- Registry hilang, tidak dapat dibaca, atau status tidak dapat diverifikasi menghasilkan `503 MODULE_STATUS_UNAVAILABLE` (fail-closed).
- Endpoint auth, health, notifikasi, administrasi, dan endpoint registry tidak mengunci dirinya sendiri.
- Mapping route ke module key mempertimbangkan kemampuan RBAC; pembacaan aset dapat diarahkan ke `assets` atau `my_assets` sesuai permission efektif.
- Perubahan status tidak memberi atau mencabut permission role.

**Batas konsistensi multi-instance:** cache status lokal berumur 5 detik. Update langsung menghapus cache instance yang menerima perubahan; instance lain melihat perubahan setelah cache lokal kedaluwarsa. Ini bukan invalidasi cache lintas-instance instan.

## 5. UI yang diterapkan

UI administrasi berada pada `src/components/modals/ModuleLifecyclePanel.tsx` dan diintegrasikan ke Administration Control Panel.

Panel menyediakan:
- daftar modul dan status Active/Inactive;
- konfirmasi perubahan dengan alasan wajib;
- status proses simpan dan refresh daftar;
- histori perubahan status per modul.

Sidebar hanya menampilkan modul setelah status global berhasil diverifikasi dan modul tersebut aktif. Jika status tidak dapat diverifikasi, navigasi gagal-tertutup dan aplikasi menyediakan jalur retry, bukan menganggap modul aktif.

## 6. Aturan operasional

1. Modul nonaktif memblokir akses UI dan API untuk semua user, termasuk Superadmin pada operasi bisnis modul tersebut.
2. Permission dan scope tetap diperiksa oleh Dynamic RBAC setelah modul aktif.
3. Menonaktifkan modul tidak boleh menghapus atau mengubah record bisnis, attachment, audit history, atau foreign key.
4. Modul baru harus ditambahkan melalui migration/registry dan diuji; registry yang hilang harus gagal tertutup.
5. Perubahan status harus menyimpan alasan dan actor; audit history tidak boleh dimutasi atau dihapus.
6. External WebApps tidak boleh diklaim nonaktif hanya karena link navigasinya disembunyikan. Enforcement eksternal harus dilakukan oleh aplikasi/gateway pemilik layanan.

## 7. Verifikasi otomatis dan release gate

Main CI pada baseline di atas mencakup pemeriksaan:
- registry dan seed modul;
- API, akses Superadmin, transaksi dan audit append-only;
- enforcement route group dan fail-closed;
- UI, Sidebar, dan perilaku navigasi.

Skrip terkait:
- `scripts/module-lifecycle-registry-verify.mjs`
- `scripts/module-lifecycle-api-verify.mjs`
- `scripts/module-lifecycle-ui-verify.mjs`

**Belum dibuktikan oleh dokumen/CI ini:** browser UAT per persona dan lokasi, pengujian perubahan status saat user sedang berada pada halaman modul, uji gangguan PostgreSQL di staging, dan perilaku multi-instance secara langsung.

## 8. Known issue terpisah: request status modul yang menggantung

Pada baseline `main` 29 November, `gabahApi.getModules()` belum memiliki timeout request. Jika request berhenti tanpa response, UI dapat tertahan menunggu status modul meskipun guard backend tetap fail-closed. Perbaikan timeout 12 detik dan retry ada pada PR #368 (draft, belum merged); jangan menganggap perbaikan itu sudah tersedia di main.

## 9. Referensi implementasi

- `server.ts`: registry API, lifecycle guard, cache status, dan mapping route/module.
- `src/services/gabahApi.ts`: typed module registry API client.
- `src/components/modals/ModuleLifecyclePanel.tsx`: UI administrasi.
- `src/navigation/roleNavigation.ts`: daftar tab navigasi native.
- `server/migrations/042_module_lifecycle_registry.sql`: registry, seed, dan audit append-only.
- `docs/architecture/RBAC.md`: permission dan scope.
- `docs/IMPLEMENTATION-TRUTH-REGISTER.md`: pemisahan status main dan perubahan PR yang belum terintegrasi.
