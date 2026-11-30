# GABAH — Product Scope & Menu Baseline

**Tanggal:** 30 November 2026  
**Branch:** `audit/product-scope-menu-pruning-2026-11-30`  
**Baseline:** `main` @ `9bb7fbed8b693159ef88c100e86748099f518320`  
**Status:** Inventaris source dan rekomendasi awal. Bukan persetujuan penghapusan data atau perubahan akses produksi.

## 1. Arah produk

GABAH menjadi pusat tata kelola aset dan administrasi bisnis internal, bukan duplikasi aplikasi operasional yang sudah dimiliki perusahaan.

Prinsip:
1. Satu fungsi bisnis memiliki satu sistem pencatat utama (*system of record*).
2. GABAH hanya mengelola workflow dan data yang memang menjadi tanggung jawabnya.
3. Aplikasi eksternal dapat ditautkan atau diintegrasikan, tetapi GABAH tidak mengklaim mengelola/menonaktifkan aplikasi eksternal.
4. Menu mengikuti kebutuhan kerja, permission efektif, dan scope data; bukan daftar role statis atau nama lokasi.
5. Menonaktifkan menu/modul tidak sama dengan menghapus API, tabel, histori, lampiran, atau audit.
6. Tidak ada penghapusan atau perubahan role/permission massal tanpa inventaris, persetujuan mapping, backup, rollback, dan UAT.

## 2. Inventaris 12 menu native pada source

Sidebar dan migration 042 saat ini mendefinisikan 12 modul berikut.

| Key | Menu | Fitur yang ditemukan pada source | Rekomendasi |
|---|---|---|---|
| `dashboard` | Dashboard | Ringkasan aset, pinjaman barang, tiket, lisensi, reservasi dan perhatian operasional | **Pertahankan**, bersihkan widget yang mengambil data dari aplikasi eksternal |
| `my_assets` | Aset Saya | Daftar aset yang ditugaskan kepada pegawai | **Pertahankan** sebagai layanan mandiri |
| `assets` | Aset | Register aset, owner domain, lokasi, assignment, mutasi, lifecycle, detail, dokumen, QR | **Pertahankan — CORE UTAMA** |
| `loans` | Peminjaman Barang | Pinjam-pakai aset/barang inventaris, cek ketersediaan, approval, serah-terima, pengembalian, BAST | **Pertahankan** hanya untuk barang/aset inventaris; bukan booking kendaraan |
| `maintenance` | Maintenance | Jadwal preventif, servis, biaya, teknisi, checklist, kalibrasi | **Pertahankan bersyarat** jika GABAH menjadi register induk pemeliharaan aset; bukan helpdesk |
| `licenses` | Software & SaaS | Lisensi sebagai aset, expiry, seat, biaya dan renewal | **Pertahankan**, evaluasi apakah cukup menjadi sub-menu/filter Aset |
| `contracts` | Contract Management | Register kontrak, owner domain, PIC, dokumen, reminder, log notifikasi, keputusan renewal, audit | **Pertahankan — CORE ADMINISTRASI BISNIS** |
| `vendors` | Vendor Rekanan | Master vendor, owner domain, kategori, PIC, kontak, rating, relasi kontrak | **Pertahankan**, hubungkan dengan kontrak |
| `knowledge` | Knowledge Base | Artikel panduan/SOP | **Pertahankan bersyarat** jika ada pemilik konten; jika ada portal resmi, cukup tautkan |
| `reports` | Laporan & Audit | Rekap aset, depresiasi, pinjaman barang, tiket/SLA, maintenance, CSV/PDF | **Pertahankan dengan pembersihan**; hanya tampilkan data dari sumber yang sah dan tersedia |
| `tickets` | Helpdesk & Tiket | Tiket IT/GA/ME, antrian, SLA, assignment, komentar, status, ekspor | **Keluarkan dari scope operasional GABAH** karena sudah ada aplikasi tiket resmi. Histori tetap dipertahankan sesuai retensi/audit; pertimbangkan tautan/SSO/API |
| `meeting_rooms` | Ruang Rapat / Booking Meeting | Kalender, reservasi, approval, check-in/out, master ruang/fasilitas, permintaan IT/GA/Pantry/Humas/dokumentasi | **Keluarkan dari scope operasional GABAH** karena sudah ada aplikasi booking meeting. Hindari booking ganda |

**Kendaraan:** tidak ada tab kendaraan tersendiri dalam 12 menu sidebar pada baseline ini. Booking/peminjaman kendaraan harus tetap di aplikasi kendaraan resmi. Jangan samakan dengan `loans`, yang saat ini merupakan peminjaman aset/barang inventaris.

## 3. Batas sistem yang direkomendasikan

| Fungsi | System of record | Peran GABAH |
|---|---|---|
| Tiket IT | Aplikasi tiket resmi perusahaan | Tidak membuat tiket duplikat; tautan/integrasi jika diperlukan |
| Tiket GA | Aplikasi tiket resmi perusahaan | Sama |
| Tiket ME | Aplikasi tiket resmi perusahaan | Sama |
| Booking ruang meeting | Aplikasi meeting yang sudah berjalan | Tidak menjadi kalender/booking kedua |
| Booking kendaraan | Aplikasi kendaraan yang sudah berjalan | Tidak membuat workflow booking kendaraan |
| Inventaris aset | GABAH | System of record |
| Pinjam-pakai barang inventaris | GABAH | System of record termasuk BAST |
| Pemeliharaan terjadwal/riwayat aset | GABAH jika disahkan sebagai register induk | Jadwal, riwayat, biaya dan bukti; bukan helpdesk |
| Kontrak dan vendor | GABAH | System of record administrasi kontrak/vendor |
| Lisensi software | GABAH jika belum ada register resmi lain | Inventaris, expiry, seat dan renewal |

Nama aplikasi eksternal, URL, pemilik sistem, autentikasi, API/SSO, dan kepemilikan data belum diverifikasi dari repository. Jangan mengarang URL atau mengklaim integrasi sudah tersedia.

## 4. Target menu yang lebih ramping

### Pegawai
- Dashboard Saya
- Aset Saya
- Pinjam Barang (hanya jika pegawai dapat meminjam aset inventaris melalui GABAH)
- Knowledge Base (opsional)

### Pengelola aset dan administrasi
- Dashboard Operasional
- Manajemen Aset
- Peminjaman Barang Inventaris
- Pemeliharaan Aset (jika GABAH menjadi register induk)
- Lisensi Software (dapat menjadi sub-menu/filter Aset)
- Vendor
- Manajemen Kontrak
- Laporan

### Super Admin
Administration Control Panel tetap khusus Super Admin. Area ini perlu mempertahankan dan merapikan:
- User dan status akun
- Dynamic Roles, permission, dan assignment user
- Jabatan, unit organisasi, lokasi kantor, owner domain, dan master terkait
- Module lifecycle dan audit perubahan
- Aturan penomoran aset
- Konfigurasi perusahaan dan sistem
- Aturan notifikasi
- Audit log dan keamanan
- Master data yang dipakai modul aktif

Submenu Administration harus diperiksa satu per satu terhadap source sebelum dihapus. Label sidebar hanya menyebut ringkasan “10 Sub-Modul Kontrol & Konfigurasi”; itu belum cukup untuk memutuskan penghapusan.

## 5. Prinsip role setelah perampingan

Profil primer tetap `Admin GABAH` dan `Karyawan`. IT, GA, Auditor, serta capability lainnya adalah assignment Dynamic RBAC. ME hanya diberi kapabilitas jika masih ada fungsi pengelolaan aset/perawatan ME di GABAH; bukan untuk tiket yang sudah ditangani aplikasi lain.

| Persona | Menu yang relevan |
|---|---|
| Semua pegawai | Dashboard Saya, Aset Saya; Pinjam Barang bila diizinkan; Knowledge Base bila aktif |
| Petugas IT | Aset owner IT lintas lokasi, Lisensi, Kontrak/Vendor sesuai assignment, Maintenance aset IT bila ditugaskan |
| Petugas GA | Aset owner GA lintas lokasi, Maintenance aset GA bila ditugaskan, Kontrak/Vendor sesuai assignment |
| ME | Tidak otomatis mendapat tiket; hanya kapabilitas aset/perawatan yang disetujui |
| Auditor/SPI | Laporan dan baca data sesuai scope; tanpa mutasi |
| Super Admin | Modul aktif dan Administration Control Panel |
| Sekretariat Direksi/Humas | Tidak perlu booking meeting di GABAH jika aplikasi resmi sudah tersedia; capability lain hanya jika workflow GABAH nyata dan disetujui |

Jangan tampilkan menu manajemen aset, vendor, kontrak, laporan, atau administrasi kepada semua pegawai. Pisahkan permission read/create/update/delete/approve/assign/export/administer dan tegakkan di backend.

## 6. Risiko dan pekerjaan sebelum modul dinonaktifkan

1. Verifikasi nama/URL aplikasi tiket, meeting, dan kendaraan yang resmi.
2. Konfirmasi pemilik proses serta system of record masing-masing.
3. Inventaris record aktif dan historis GABAH: tiket, komentar/lampiran, reservasi, notifikasi, audit, serta relasi ke kontrak/aset.
4. Tetapkan retensi, ekspor, kebutuhan audit, dan kebutuhan baca histori.
5. Tentukan apakah GABAH menampilkan tautan, deep link per record, SSO, atau API. Jangan mengasumsikan integrasi sudah ada.
6. Bersihkan dashboard/laporan dari metrik eksternal, kecuali datanya terintegrasi dan teruji.
7. Ubah aksi “buat tiket tertaut” pada Contract Management menjadi referensi/tautan eksternal atau hilangkan setelah mekanisme resmi ditetapkan.
8. Nonaktifkan menu dan backend module secara terkoordinasi setelah retensi/ekspor dan UAT disetujui. Jangan drop tabel atau menghapus data.
9. Uji persona, direct URL, API, dashboard, pencarian, ekspor, serta akses negatif.

## 7. Urutan kerja branch

- [x] Branch audit dibuat dari `main`.
- [x] 12 menu native dipetakan dari sidebar, module registry, dan komponen view.
- [ ] Audit seluruh submenu Administration dan seluruh referensi tiket/meeting di frontend/backend.
- [ ] Inventaris data dan endpoint terdampak.
- [ ] Konfirmasi batas produk dan system of record dengan pemilik proses.
- [ ] Implementasi menu/module/permission tanpa menghapus histori.
- [ ] Lint, typecheck, build, regression API/RBAC, dan UAT per persona.
- [ ] PR; tidak merge ke main sebelum semua gate lulus.

## 8. Batas klaim

Dokumen ini adalah inventaris source dan rekomendasi awal, bukan bukti semua menu berfungsi, aplikasi eksternal sudah terintegrasi, atau semua role telah diuji. Status implementasi dan hasil tes harus dicatat terpisah berdasarkan commit dan CI/UAT yang benar-benar dijalankan.
