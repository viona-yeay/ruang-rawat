# RuangRawat — Design Document (PRD, UI/UX Spec & Sprint Backlog)

- **Produk:** RuangRawat (*Campus Facility Care & Reporting*)
- **Tanggal Dokumen:** 9 Desember 2026
- **Status:** Final — Siap Tinjau & Persetujuan User
- **Skala Proyek:** Proyek Penuh (4 Sprint: Sprint 0 – Sprint 3)
- **Workspace:** `c:\laragon\www\ruangrawat`
- **Dokumen Pendamping:**
  - Product Requirements Document: [PRD.md](file:///c:/laragon/www/ruangrawat/docs/PRD.md)
  - Sprint Plan & Backlog: [SPRINT-BACKLOG.md](file:///c:/laragon/www/ruangrawat/docs/SPRINT-BACKLOG.md)
- **Referensi Sumber di Workspace:**
  - Prototipe alur & domain: `RuangRawat_revisi_role_admin_teknisi (1).html`
  - Referensi visual & layout glass bento: `Dashboard-dribble.html`

---

## 1. Visi, Tujuan, Non-Goals, dan Anti-Goals

### 1.1 Intent & Latar Belakang
Prototipe awal `RuangRawat_revisi_role_admin_teknisi (1).html` sudah membuktikan alur dasar pelaporan fasilitas kampus, namun masih berjalan sebagai satu file HTML statis dengan `localStorage`, tanpa autentikasi nyata, data master fasilitas dan teknisi yang masih *hardcoded*, serta belum mendukung pembaruan *real-time*.

**RuangRawat** dibangun menjadi aplikasi web penuh berbasis akun dan *real-time* untuk menjembatani tiga aktor di lingkungan kampus:
1. **Pelapor** (Mahasiswa, Dosen, Tendik) melaporkan kerusakan fasilitas kampus (contoh kasus: *Vending Machine Gedung A Lantai 1*, AC ruang kelas, proyektor, toilet, akses Wi-Fi, furnitur) dengan cepat—termasuk via pemindaian QR Code pada aset—serta memantau progres penanganan secara *real-time* beserta nama teknisi yang bertugas hingga selesai.
2. **Admin** (Unit Sarana & Prasarana) melakukan *triage* laporan masuk, mengatur prioritas, menugaskan laporan ke teknisi yang sesuai spesialisasi dan kapasitas bebannya, meninjau bukti perbaikan, mengonfirmasi penyelesaian resmi, serta mengelola master data kampus dan QR aset.
3. **Teknisi** (Tim Pemeliharaan) menerima antrean tugas terprioritas, memperbarui status pengerjaan di lapangan secara langsung melalui perangkat mobile maupun desktop, mencatat kendala/kebutuhan suku cadang, dan mengunggah foto bukti selesai untuk diverifikasi Admin.

### 1.2 Goals
- **Pelaporan cepat & akurat:** Pelapor dapat membuat laporan dalam hitungan detik melalui form terstruktur atau scan QR pada fasilitas, lengkap dengan pencegahan laporan ganda (*duplicate detection*).
- **Transparansi *real-time*:** Pelapor langsung menerima notifikasi dan melihat perubahan status resmi serta **nama teknisi** yang ditugaskan tanpa perlu *refresh* halaman.
- **Kontrol mutu Admin:** Penugasan berbasis spesialisasi dan beban tugas aktif teknisi, disertai verifikasi foto *before/after* sebelum laporan ditutup menjadi `selesai`.
- **UI Glass + Bento yang matang & nyaman:** Mengadaptasi estetika *glassmorphism* dan *bento grid* dari `Dashboard-dribble.html` secara konsisten untuk ketiga peran tanpa mengorbankan keterbacaan tabel, formulir, dan status operasional.

### 1.3 Non-Goals (Di Luar Ruang Lingkup v1)
- Aplikasi mobile native (Android/iOS terpisah); kebutuhan lapangan dilayani melalui antarmuka web responsif (*mobile-first* untuk Pelapor & Teknisi).
- Integrasi Single Sign-On kampus eksternal (LDAP, CAS, OAuth2 institusi).
- Sistem manajemen inventaris/pembelian suku cadang gudang (ERP / *Purchase Order*).
- Pelaporan anonim tanpa autentikasi akun (semua peran wajib login).

### 1.4 Anti-Goals
- **Glassmorphism berlebihan pada data padat:** Latar transparan/blur tidak boleh dipakai pada sel tabel laporan, kolom form panjang, atau *badge* status sehingga teks buram atau gagal kontras.
- **Status basi (*stale state*):** Perubahan status atau penugasan teknisi tidak boleh bergantung pada muat ulang manual (*F5*).
- **Banjir tiket kembar:** Banyak mahasiswa melaporkan satu unit vending machine rusak yang sama tidak boleh langsung membuat puluhan tiket identik tanpa peringatan dan opsi *"Ikuti Laporan"*.
- **Kebocoran otorisasi antar peran:** Teknisi tidak boleh melihat atau mengubah tugas teknisi lain, dan tidak boleh menutup status akhir menjadi `selesai` tanpa konfirmasi Admin.

---

## 2. Approaches Considered & Keputusan Arsitektur

### 2.1 Perbandingan Pendekatan Teknis

| Dimensi | Opsi A: Laravel 13 + Inertia.js + React (TS) + Tailwind v4 + Reverb *(Dipilih)* | Opsi B: Laravel 13 REST API (Sanctum) + React SPA Terpisah *(Ditolak)* |
| :--- | :--- | :--- |
| **Arsitektur** | Monolith modern dalam 1 repository (`laravel/react-starter-kit` + Inertia v3). | Dua aplikasi terpisah (Backend API + Frontend Vite SPA). |
| **Autentikasi & Keamanan** | Session cookie & CSRF native Laravel, middleware & Policy langsung menjaga route halaman. | Membutuhkan pengelolaan token Bearer/Sanctum, konfigurasi CORS, dan proteksi rute ganda. |
| **Kecepatan Pengembangan** | Sangat cepat: tidak perlu kontrak REST/Swagger terpisah untuk UI internal, *type-safe* props antara Laravel dan React TypeScript. | Lebih banyak *boilerplate* serialisasi API, state fetching manual, dan sinkronisasi validasi. |
| **Real-Time** | **Laravel Reverb** + `laravel-echo` terhubung langsung ke komponen React untuk mendorong pembaruan dan *partial reload* Inertia. | Membutuhkan otorisasi channel WebSocket berbasis token lintas origin. |

**Keputusan Arsitektur (Disetujui User):**
- **Stack Aplikasi:** **Opsi A — Laravel 13 + Inertia.js + React 19 (TypeScript) + Tailwind CSS v4 + Laravel Reverb**.
- **Database Utama & Target Migrasi:** Menggunakan **MySQL** (Laragon lokal untuk pengembangan & pengujian) dengan desain skema yang **100% portabel dan siap migrasi mulus ke TiDB** (TiDB Cloud / self-hosted).

### 2.2 Lingkungan Pengembangan, Batasan Lokal & Portabilitas MySQL → TiDB
Berdasarkan pengecekan langsung di mesin kerja (`c:\laragon\www\ruangrawat`):
- **OS & Stack Lokal:** Windows + Laragon (`PHP 8.5.9`, `Composer 2.11.1`, `Node.js v24.15.0`, MySQL).
- **Catatan Eksekusi Windows PowerShell:** Kebijakan eksekusi PowerShell memblokir `npm.ps1`, sehingga seluruh perintah npm di PowerShell harus dijalankan menggunakan `npm.cmd` (atau `cmd /c npm ...`).
- **Menjalankan Layanan Dev:** Aplikasi membutuhkan proses web/PHP, Vite (`npm.cmd run dev`), dan server WebSocket Laravel Reverb (`php artisan reverb:start`) berjalan bersamaan melalui skrip `composer run dev`.
- **Standar Portabilitas Skema MySQL → TiDB *(Keputusan Teknis)*:**
  1. **Engine & Charset Standar:** Seluruh tabel memakai engine `InnoDB`, charset `utf8mb4`, collation `utf8mb4_unicode_ci`.
  2. **Tanpa Kolom `ENUM(...)` Native DDL:** Seluruh kolom status/peran/kategori (`role`, `priority`, `status`, `condition_status`, `type`, `specialty`) disimpan sebagai `VARCHAR(32)` / `VARCHAR(50)` dan divalidasi oleh **PHP Backed Enums** di Laravel (`ReportStatus`, `ReportPriority`, `UserRole`, `TechnicianSpecialty`, `FacilityCondition`, `PhotoType`). Ini menghindari *online DDL lock* atau kendala perubahan nilai enum saat migrasi maupun evolusi skema di TiDB.
  3. **Explicit Primary Key di Semua Tabel:** Setiap tabel dari total 11 tabel memiliki Primary Key eksplisit agar distribusi region TiKV berjalan optimal.
  4. **Bebas Fitur Spesifik Vendor:** Tidak menggunakan *stored procedures*, *triggers*, *events*, atau *fulltext syntax* khusus MySQL yang tidak didukung TiDB; logika bisnis sepenuhnya ditangani di layer PHP/Laravel.
  5. **Penomoran Tiket Atomik Portabel:** Menggunakan tabel sekuens khusus `daily_report_sequences` dengan `DB::transaction()` + `lockForUpdate()` yang bekerja deterministik di MySQL InnoDB maupun mode transaksi pesimistik bawaan TiDB.
  6. **Kesiapan TLS TiDB Cloud:** Konfigurasi `config/database.php` koneksi `mysql` menyiapkan opsi SSL (`MYSQL_ATTR_SSL_CA` via `.env`) sehingga perpindahan dari MySQL Laragon lokal ke TiDB cukup mengganti variabel `.env` + menjalankan `php artisan migrate`.

### 2.3 Keputusan Tim / Usulan (*Our Calls*)
Hal-hal implementasi di bawah ini kami tetapkan agar pembangunan berjalan mulus tanpa hambatan teknis dan tetap dapat dikoreksi user saat meninjau dokumen ini:
1. **Database Testing:** Mendukung pengujian terisolasi pada MySQL lokal (`ruangrawat_testing`) maupun SQLite `:memory:` via konfigurasi `phpunit.xml` agar suite tes tetap cepat sekaligus memverifikasi kompatibilitas query MySQL/TiDB.
2. **Penyimpanan & Validasi Foto:** Foto kerusakan (`before`), foto inspeksi (`inspection`), dan bukti perbaikan (`after`) disimpan di Laravel `public` disk (`storage/app/public/reports/{report_id}/`) yang diekspos lewat `storage:link`. Format diterima: `jpg`, `jpeg`, `png`, `webp`, ukuran maksimal **5 MB per file**, maksimal **3 foto** per tahap.
3. **Verifikasi Email di v1:** Untuk memperlancar penggunaan di lingkungan kampus/demo tanpa ketergantungan SMTP eksternal, registrasi Pelapor langsung aktif tanpa memblokir login lewat verifikasi email (`MAIL_MAILER=log` untuk dev).
4. **Bahasa & Zona Waktu:** Seluruh UI, label status, pesan validasi, dan format tanggal menggunakan **Bahasa Indonesia (`id`)** dengan zona waktu **`Asia/Jakarta`**.
5. **Pengiriman Real-Time Instan:** Event broadcast Reverb mengimplementasikan `ShouldBroadcastNow` agar pembaruan WebSocket terkirim seketika tanpa menunggu *queue worker* terpisah, sementara pencatatan riwayat notifikasi ke tabel `notifications` berjalan sinkron di dalam transaksi bisnis.
6. **Pengarsipan Referensi HTML Lama (Sprint 0):** File `RuangRawat_revisi_role_admin_teknisi (1).html` dan `Dashboard-dribble.html` dipindahkan ke `docs/references/` saat inisialisasi proyek Laravel 13 agar struktur root proyek bersih.

---

## 3. Product Requirements Document (PRD)

### 3.1 Autentikasi, Peran Pengguna (RBAC) & Peta Routing
Setiap pengguna wajib login (`/login`) untuk mengakses fitur sistem. Kolom `users.role` bernilai salah satu dari `pelapor`, `admin`, atau `teknisi`, disertai flag `users.is_active` (akun nonaktif ditolak saat login dan dibatalkan sesinya).

- **Registrasi Mandiri:** Halaman `/register` hanya membuat akun dengan `role = pelapor`.
- **Akun Admin & Teknisi:** Dibuat dan dikelola oleh Admin melalui menu Manajemen Teknisi (`/admin/technicians`) dan Manajemen Pengguna (`/admin/users`), ditambah *database seeder* akun demo untuk ketiga peran saat development.
- **Aturan Keamanan Akun & Penonaktifan *(Keputusan Tim)*:**
  - Admin dapat menambah akun `teknisi` maupun akun `admin` baru, namun dilarang menonaktifkan atau menurunkan peran akunnya sendiri yang sedang login.
  - Penonaktifan (`is_active = false`) atau perubahan `role` seorang teknisi **diblokir (HTTP 422)** selama teknisi tersebut masih memegang tugas aktif (`ditugaskan`, `dalam_perbaikan`, `tertunda`, `menunggu_konfirmasi`). Pesan error menampilkan jumlah tugas aktif dan tautan ke `/reports?technician_id={id}` agar Admin mengalihkannya terlebih dahulu.
- **Otorisasi Berlapis:** Penegakan hak akses memakai kombinasi Laravel Middleware (`auth`, `role:...`) pada level route dan Laravel Policy (`ReportPolicy`, `FacilityPolicy`, `MasterDataPolicy`, `UserPolicy`) pada level resource.

#### Peta Routing Utama

| Area / Peran | Route | Fungsi |
| :--- | :--- | :--- |
| **Auth** | `GET /login`, `POST /login`, `GET /register`, `POST /register`, `POST /logout` | Autentikasi sesi & registrasi Pelapor. |
| **QR Entry** | `GET /qr/{qr_token}` | Resolve token QR fasilitas (tampilkan halaman 404/nonaktif jika token tidak valid). Guest -> redirect `/login` (menyimpan intended target). Setelah login: **Pelapor** -> `/reports/create?facility={id}`; **Teknisi** -> langsung ke `/reports/{report}` jika ia memiliki tepat 1 tugas aktif pada aset itu, atau ke `/facilities/{facility}` jika 0 / >1 / tugas milik teknisi lain; **Admin** -> `/facilities/{facility}`. |
| **Shared** | `GET /dashboard` | Render halaman dashboard sesuai peran (`Dashboard/Pelapor`, `Dashboard/Admin`, `Dashboard/Teknisi`). |
| **Shared** | `GET /facilities/{facility}` | Detail fasilitas (kode aset, lokasi, `condition_status`, QR preview) & ringkasan laporan aktif terkait. Dapat diakses 3 peran melalui `FacilityPolicy@view` dengan aturan privasi: identitas pelapor disembunyikan bagi non-Admin, dan Teknisi hanya mendapat tautan buka laporan untuk tugas miliknya sendiri (`assigned_technician_id === auth()->id()`). |
| **Shared** | `GET /reports/{report}` | Detail laporan, galeri foto before/after, dan timeline real-time (otorisasi via `ReportPolicy@view`: reporter pemilik, watcher laporan, teknisi tertugas, atau admin). |
| **Shared** | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` | Daftar & status baca notifikasi persisten. |
| **Shared** | `GET /profile`, `PATCH /profile`, `PUT /profile/password` | Kelola profil pribadi, nomor telepon, avatar, dan kata sandi. |
| **Pelapor** | `GET /reports`, `GET /reports/create`, `POST /reports`, `POST /reports/{report}/cancel` | Daftar Laporan Saya + Laporan Diikuti, formulir buat laporan, serta pembatalan laporan milik sendiri selama masih `menunggu`. |
| **Pelapor** | `POST /reports/{report}/watch`, `DELETE /reports/{report}/watch` | Ikuti / berhenti ikuti laporan aktif yang sudah ada pada fasilitas yang sama. |
| **Pelapor** | `POST /reports/{report}/rate` | Kirim rating (1–5) dan ulasan setelah laporan berstatus `selesai`. |
| **Pelapor** | `GET /facilities` | Direktori fasilitas kampus + modal QR & fitur Scan QR kamera browser. |
| **Admin** | `GET /reports` *(view Admin)*, `GET /reports/export` | Daftar laporan masuk multi-filter + ekspor CSV/XLSX/PDF sesuai filter aktif. |
| **Admin** | `POST /reports/{report}/assign`, `PATCH /reports/{report}/priority`, `POST /reports/{report}/reject`, `POST /reports/{report}/dismiss-invalid-flag`, `POST /reports/{report}/confirm`, `POST /reports/{report}/request-revision` | Aksi triage: tugaskan/alihkan teknisi, ubah prioritas, tolak laporan (`menunggu`/`ditugaskan`/`dalam_perbaikan`/`tertunda`), abaikan temuan invalid teknisi, konfirmasi selesai, atau minta perbaikan ulang. |
| **Admin** | `GET/POST/PATCH/DELETE /admin/buildings`, `/admin/rooms`, `/admin/categories`, `/admin/facilities`, `GET /admin/facilities/qr-print` | CRUD Master Data kampus + cetak label QR massal siap cetak (A4). |
| **Admin** | `GET/POST/PATCH /admin/technicians`, `/admin/users` | Manajemen akun teknisi (spesialisasi preset, status aktif) & pengguna lainnya. |
| **Teknisi** | `GET /technician/tasks`, `GET /technician/history` | Daftar tugas aktif milik teknisi login & riwayat tugas yang telah selesai. |
| **Teknisi** | `POST /reports/{report}/start`, `POST /reports/{report}/pause`, `POST /reports/{report}/resume`, `POST /reports/{report}/flag-invalid`, `POST /reports/{report}/submit-completion` | Aksi progres lapangan oleh teknisi tertugas (mulai, tandai tertunda, lanjutkan, laporkan temuan tidak valid/duplikat/false alarm, ajukan selesai). |

---

### 3.2 Siklus Hidup Laporan (*State Machine — Hybrid Approval & Opsi A Batal/Tolak*)

Sistem menerapkan **8 status resmi** dengan model persetujuan *hybrid* serta dukungan pembatalan Pelapor dan penolakan pasca-penugasan (**Opsi A**):
1. **`menunggu`** (*Menunggu*) — Laporan baru masuk, menunggu tinjauan Admin (masih bisa dibatalkan Pelapor).
2. **`ditugaskan`** (*Ditugaskan*) — Admin telah memverifikasi laporan dan menunjuk Teknisi.
3. **`dalam_perbaikan`** (*Dalam Perbaikan*) — Teknisi langsung memulai perbaikan tanpa menunggu konfirmasi Admin.
4. **`tertunda`** (*Tertunda*) *(Keputusan Tim)* — Teknisi menandai kendala lapangan (mis. menunggu suku cadang/izin akses) dengan catatan wajib.
5. **`menunggu_konfirmasi`** (*Menunggu Konfirmasi*) — Teknisi menyatakan perbaikan rampung dan mengunggah bukti foto *after* + catatan, menunggu verifikasi Admin.
6. **`selesai`** (*Selesai*) — Admin mengonfirmasi bukti pekerjaan; laporan ditutup dan Pelapor dapat memberi rating.
7. **`ditolak`** (*Ditolak*) — Admin menolak laporan tidak valid/salah sasaran/duplikat/*false alarm* (baik sebelum maupun sesudah penugasan) dengan alasan wajib.
8. **`dibatalkan`** (*Dibatalkan*) *(Keputusan User — Opsi A)* — Pelapor membatalkan laporannya sendiri sebelum ditugaskan Admin (saat status `menunggu`).

#### Matriks Transisi Valid & Aksi Tambahan (Backend Guarded)

Transisi di luar tabel di bawah wajib ditolak backend (HTTP `422` untuk transisi tidak valid, `403` untuk aktor tidak berhak). Setiap transisi dan aksi lapangan tercatat otomatis ke `report_logs`.

| Dari Status | Ke Status / Aksi | Aktor Berhak | Input / Syarat Wajib | Efek Real-Time & Audit |
| :--- | :--- | :--- | :--- | :--- |
| *(Baru)* | `menunggu` | Pelapor | Fasilitas, lokasi detail, kategori, prioritas, deskripsi; 0–3 foto `before` (opsional) | Generate kode `RR-YYYYMMDD-XXXX` via `daily_report_sequences`, hitung `sla_due_at`, sinkronkan `facilities.condition_status`, log `created`, broadcast ke `admin.reports`. |
| `menunggu` | `dibatalkan` | Pelapor pemilik | `note` alasan batal (opsional) | Set `cancelled_at = now()`, sinkronkan `condition_status` (kembali `normal` bila tak ada laporan aktif lain), log `cancelled`, broadcast ke `admin.reports`, Watcher, `report.{id}`. |
| `menunggu` | `ditugaskan` | Admin | `assigned_technician_id` (teknisi aktif); opsional ubah prioritas & catatan | Set `assigned_at`, hitung ulang `sla_due_at` dari `now()` jika prioritas berubah, sinkronkan `condition_status`, log `assigned`, broadcast ke Pelapor, Teknisi tertugas, dan `report.{id}`. |
| `ditugaskan` / `dalam_perbaikan` / `tertunda` | `ditugaskan` *(Reassign)* | Admin | `assigned_technician_id` baru berbeda dari sebelumnya; catatan opsional | Alihkan teknisi & reset `assigned_at`, bersihkan `invalid_flagged_at` bila ada, sinkronkan `condition_status`, log `reassigned`, notifikasi ke teknisi lama, teknisi baru, Pelapor, Watcher, `report.{id}`. |
| `menunggu` / `ditugaskan` / `dalam_perbaikan` / `tertunda` | `ditolak` | Admin | `rejection_reason` wajib (min 10 karakter; UI dapat menampilkan `invalid_flag_note` sebagai referensi awal) | Set `rejected_at = now()`, bersihkan `invalid_flagged_at`, sinkronkan `condition_status`, log `rejected`, notifikasi real-time ke Pelapor, Watcher, Teknisi tertugas (jika ada), & `report.{id}`. |
| `ditugaskan` | `dalam_perbaikan` | Teknisi tertugas | Catatan awal opsional | Set `started_at = started_at ?? now()`, sinkronkan `condition_status`, log `status_changed`, broadcast real-time ke Pelapor, Watcher, `admin.reports`, `report.{id}`. |
| `dalam_perbaikan` | `tertunda` | Teknisi tertugas | `note` wajib (kendala / butuh komponen) | Sinkronkan `condition_status`, log `status_changed`, broadcast ke Admin, Pelapor, Watcher, `report.{id}`. |
| `tertunda` | `dalam_perbaikan` | Teknisi tertugas | Catatan lanjut opsional | Sinkronkan `condition_status`, log `status_changed`, broadcast ke Admin, Pelapor, Watcher, `report.{id}`. |
| `ditugaskan` / `dalam_perbaikan` / `tertunda` | *(Tetap)* `flag-invalid` *(Temuan Lapangan)* | Teknisi tertugas | `note` wajib (min 10 karakter: *false alarm* / tidak ditemukan kerusakan / duplikat); 0–3 foto `inspection` (opsional, bukan foto perbaikan wajib) | Set `invalid_flagged_at = now()` & `invalid_flag_note`, simpan foto `inspection` bila ada, log `invalid_flagged`, broadcast peringatan mendesak ke `admin.reports` & `report.{id}`. Status tetap terbuka sampai Admin menolak atau mengabaikan bendera. |
| *(Saat `invalid_flagged_at != null`)* | *(Tetap)* `dismiss-invalid-flag` | Admin | `note` instruksi lanjut untuk teknisi (opsional) | Kosongkan `invalid_flagged_at` & `invalid_flag_note`, log `invalid_flag_dismissed`, notifikasi real-time ke Teknisi tertugas & `report.{id}` agar pekerjaan dilanjutkan. |
| `dalam_perbaikan` | `menunggu_konfirmasi` | Teknisi tertugas | **Wajib** minimal 1 foto bukti `after` (maks 3) + `resolution_note` wajib | Simpan foto `after`, set `submitted_at = now()`, bersihkan `invalid_flagged_at`, sinkronkan `condition_status`, log `completion_submitted`, broadcast ke `admin.reports`, Pelapor, Watcher, `report.{id}`. |
| `menunggu_konfirmasi` | `selesai` | Admin | Catatan konfirmasi opsional | Set `resolved_at`, sinkronkan `condition_status` (kembali `normal` bila tidak ada tiket aktif lain), log `completed`, broadcast ke Pelapor (buka form rating), Watcher, Teknisi, `report.{id}`. |
| `menunggu_konfirmasi` | `dalam_perbaikan` *(Revisi)* | Admin | `note` alasan perbaikan ulang **wajib** (min 10 karakter) | Kosongkan `submitted_at = null`, sinkronkan `condition_status`, log `revision_requested`, broadcast ke Teknisi tertugas (tampil banner revisi), Pelapor, Watcher, `report.{id}`. |

#### Sinkronisasi Otomatis Status Kondisi Fasilitas (`FacilityConditionService` *(Keputusan Tim)*)
Nilai `facilities.condition_status` (`normal` | `rusak` | `dalam_perbaikan`) **diturunkan otomatis oleh backend** setiap kali laporan dibuat atau berubah status (tidak diinput manual di form CRUD fasilitas) dengan urutan prioritas berikut atas seluruh laporan aktif fasilitas tersebut:
1. Jika ada minimal satu laporan berstatus `dalam_perbaikan` atau `tertunda` → **`dalam_perbaikan`**.
2. Jika tidak, dan ada minimal satu laporan berstatus `menunggu`, `ditugaskan`, atau `menunggu_konfirmasi` → **`rusak`**.
3. Jika seluruh laporan pada fasilitas tersebut sudah `selesai` / `ditolak` / `dibatalkan` (atau belum ada laporan) → **`normal`**.

---

### 3.3 Kebutuhan Fungsional Detail per Peran

#### A. Pelapor (Mahasiswa / Dosen / Tendik)
1. **Buat Laporan Kerusakan (`/reports/create`)**
   - Memilih fasilitas via dropdown bertingkat yang bisa dicari (**Gedung → Ruangan → Fasilitas**) atau terisi otomatis dari parameter QR Code (`?facility={id}`).
   - Mengisi **Lokasi Detail** (auto-suggest dari ruangan fasilitas, dapat disesuaikan, mis. *"Depan lift lantai 1, sebelah ruang TU"*), **Kategori Kerusakan** (auto-fill kategori default fasilitas, dapat diubah), **Tingkat Prioritas** (`Rendah`, `Sedang`, `Tinggi` dengan panduan dampak), **Deskripsi Kerusakan**, dan **Foto Kerusakan (`before`)** 0–3 file.
2. **Deteksi Laporan Duplikat (*Duplicate Prevention* & Privasi *(Keputusan Tim)*)**
   - Saat Pelapor memilih fasilitas pada form, sistem mengecek apakah fasilitas tersebut sudah memiliki laporan dengan status aktif (`menunggu`, `ditugaskan`, `dalam_perbaikan`, `tertunda`, `menunggu_konfirmasi`).
   - Jika ada, sistem menampilkan kartu peringatan yang hanya memuat informasi operasional aman: **kode tiket, status, prioritas, kategori kerusakan, lokasi detail, ringkasan deskripsi (maks 160 karakter), waktu lapor, dan nama teknisi** (jika sudah ditugaskan)—**tanpa** menampilkan identitas pelapor awal (`name`, `email`, `identity_number`, `phone`) maupun foto `before`. Kartu peringatan menyediakan dua pilihan jelas:
     - **"Ikuti Laporan Ini"** (`POST /reports/{id}/watch`) agar Pelapor ikut menerima notifikasi *real-time* tanpa membuat tiket ganda.
     - **"Tetap Buat Laporan Baru"** apabila kerusakan yang ditemukan berbeda dari tiket aktif tersebut.
3. **Pantau Daftar, Pembatalan & Detail Laporan (`/reports`, `/reports/{report}`)**
   - Dua tab pada daftar laporan Pelapor: **Laporan Saya** dan **Laporan yang Diikuti**, lengkap dengan pencarian dan filter status/prioritas.
   - Halaman detail menampilkan badge status resmi, **kartu identitas Teknisi yang ditugaskan** (nama, foto/inisial avatar, spesialisasi), **Vertical Timeline** progres setiap kejadian secara *real-time*, galeri foto *Before*, *Inspeksi* (jika ada), & *After* dengan lightbox, serta tombol batalkan ikuti (untuk watcher).
   - **Pembatalan Mandiri (Opsi A):** Selama status laporan masih `menunggu`, Pelapor pembuat laporan memiliki tombol **"Batalkan Laporan"** (dengan modal konfirmasi dan catatan alasan opsional) untuk mengubah status menjadi `dibatalkan`.
   - **Privasi Watcher *(Keputusan Tim)*:** Bagi pengguna yang mengakses laporan sebagai *Watcher* (bukan pembuat laporan asli, bukan Admin, dan bukan teknisi tertugas), data identitas pelapor awal disamarkan menjadi `"Pelapor Terdaftar"` tanpa `identity_number`, `email`, maupun `phone`.
4. **Rating & Ulasan Penyelesaian**
   - Khusus Pelapor pembuat laporan, ketika status berubah menjadi `selesai`, muncul panel **Beri Penilaian** (bintang 1–5 + komentar opsional, dapat dikirim satu kali).
5. **Direktori Fasilitas & Scan QR (`/facilities`)**
   - Melihat daftar fasilitas terdaftar di kampus per gedung dan menggunakan tombol **Scan QR** via kamera browser (`html5-qrcode`) untuk langsung menuju form pelaporan aset yang dipindai.

#### B. Admin (Unit Sarana & Prasarana)
1. **Dashboard Operasional Bento**
   - Ringkasan KPI *real-time*, tren laporan masuk vs selesai, tingkat kepatuhan SLA, kartu sorotan laporan kritis/lewat SLA/menunggu konfirmasi/temuan invalid teknisi, dan daftar status beban kerja seluruh teknisi aktif.
2. **Manajemen Laporan Masuk & Triage (`/reports`)**
   - Tabel laporan dengan pencarian (kode, nama fasilitas, pelapor, lokasi, teknisi) dan filter multi-kriteria (status, prioritas, gedung, kategori, teknisi, filter cepat *"Lewat SLA"*, *"Menunggu Konfirmasi"*, dan *"Temuan Invalid Teknisi"*).
   - **Penugasan Teknisi dengan Info Beban Kerja:** Saat memilih teknisi di panel penugasan, daftar teknisi menampilkan **Nama · Bidang Spesialisasi · Jumlah Tugas Aktif** (mis. `Budi Santoso · Elektronik & Vending · 2 tugas aktif`) sehingga pembagian kerja tetap merata.
   - **Penyesuaian Prioritas & Penolakan (Termasuk Pasca-Penugasan — Opsi A):** Admin dapat mengubah prioritas laporan aktif (menghitung ulang `sla_due_at` dari `now()`) serta **menolak laporan (`ditolak`) dari status `menunggu`, `ditugaskan`, `dalam_perbaikan`, maupun `tertunda`** dengan alasan penolakan wajib (misal saat laporan terbukti ganda atau berdasarkan temuan lapangan teknisi). Jika teknisi mengirim tanda *"Laporan Tidak Valid / Duplikat"*, Admin dapat meninjau catatan/foto inspeksinya lalu menekan **Tolak Laporan** atau **Abaikan Temuan & Lanjutkan Kerja**.
   - **Verifikasi Penyelesaian:** Pada laporan `menunggu_konfirmasi`, Admin melihat perbandingan foto *Before* dan *After* berdampingan beserta catatan perbaikan teknisi, lalu memilih **Konfirmasi Selesai** atau **Minta Perbaikan Ulang** (dengan catatan revisi wajib).
3. **Ekspor Laporan (`/reports/export`)**
   - Ekspor daftar laporan sesuai filter dan rentang tanggal yang sedang aktif ke format **CSV**, **Excel (`.xlsx`)**, dan **PDF** (ringkasan rekap + rincian tiket untuk pelaporan unit sarpras).
4. **Master Data Kampus & Cetak QR Massal (`/admin/*`)**
   - CRUD **Gedung** (`buildings`), **Ruangan/Area** (`rooms`), **Kategori Kerusakan** (`damage_categories`), dan **Fasilitas/Aset** (`facilities`). Kondisi fasilitas (`condition_status`) ditampilkan sebagai badge otomatis hasil sinkronisasi sistem, bukan input manual.
   - Setiap fasilitas otomatis memiliki `qr_token` unik. Admin dapat mengunduh QR satuan maupun membuka halaman **Cetak Label QR Massal** (`/admin/facilities/qr-print`) berformat grid siap cetak kertas A4 berisi QR Code, kode aset, nama fasilitas, dan lokasi.
5. **Manajemen Akun Teknisi & Pengguna (`/admin/technicians`, `/admin/users`)**
   - Menambah dan mengubah akun teknisi dengan pilihan **7 spesialisasi preset** (`elektronik_vending`, `listrik`, `pendingin_ac`, `sanitasi_air`, `jaringan_wifi`, `furnitur_bangunan`, `umum`), membuat/mengelola akun admin, serta mengaktifkan/menonaktifkan akun (terblokir bila teknisi masih memegang tugas aktif).

#### C. Teknisi (Tim Pemeliharaan)
1. **Dashboard Pribadi & Tugas Saya (`/technician/tasks`)**
   - Hanya menampilkan laporan yang ditugaskan kepada teknisi yang sedang login (`assigned_technician_id === auth()->id()`) dan belum terminal (`selesai`/`ditolak`/`dibatalkan`).
   - Urutan bawaan: prioritas tertinggi (`tinggi` → `sedang` → `rendah`) dan tenggat `sla_due_at` paling dekat.
2. **Eksekusi Pekerjaan di Lapangan (`/reports/{report}` — Mobile-First)**
   - Saat status `ditugaskan`: aksi utama **Mulai Perbaikan** (langsung mengubah status ke `dalam_perbaikan` dan memberi tahu Pelapor secara *real-time*).
   - Saat status `dalam_perbaikan`:
     - Jika laporan baru dikembalikan oleh Admin untuk perbaikan ulang, tampilkan banner peringatan jelas berisi catatan revisi Admin terbaru di bagian atas.
     - Tombol **Tandai Tertunda** (modal catatan kendala wajib, mengubah status ke `tertunda`).
     - Tombol/Form **Ajukan Selesai** (wajib mengunggah 1–3 foto bukti `after` dengan dukungan kamera langsung `accept="image/*" capture="environment"` pada ponsel + mengisi catatan perbaikan wajib).
   - Saat status `tertunda`: aksi utama **Lanjutkan Perbaikan**.
   - **Temuan Tidak Valid / *False Alarm* / Duplikat (Opsi A — pada `ditugaskan`, `dalam_perbaikan`, atau `tertunda`):** Tersedia aksi **"Laporkan Tidak Valid / Duplikat"** dengan form alasan lapangan wajib (min 10 karakter) dan 0–3 foto kondisi (`inspection`, opsional tanpa wajib foto perbaikan) untuk dikirim ke Admin agar Admin dapat menutup laporan sebagai `ditolak`.
3. **Riwayat Pekerjaan & Penilaian (`/technician/history`)**
   - Daftar seluruh pekerjaan yang sudah mencapai `menunggu_konfirmasi` maupun `selesai`, termasuk skor rating & ulasan yang diberikan Pelapor.

---

### 3.4 Aturan SLA, Penomoran Tiket, dan Arsitektur Real-Time

#### Target & Perhitungan SLA *(Keputusan Tim)*
- **Sumber Tunggal SLA:** Ditentukan berdasarkan **Prioritas** laporan (`damage_categories` tidak memiliki override SLA terpisah):
  - Prioritas **Tinggi**: **4 jam**
  - Prioritas **Sedang**: **24 jam**
  - Prioritas **Rendah**: **72 jam**
- **Perubahan Prioritas oleh Admin:** Saat Admin mengubah prioritas laporan aktif (`assign` atau `PATCH /reports/{report}/priority`), `sla_due_at` dihitung ulang dari **`now()` + target SLA prioritas baru** agar eskalasi laporan lama ke `Tinggi` tidak langsung memicu status terlambat seketika.
- **Indikator Kampus `Lewat SLA` (*Overdue*):** Aktif bila `now() > sla_due_at` dan status belum mencapai terminal (`selesai`, `ditolak`, maupun `dibatalkan`; jam SLA terus berjalan pada status `tertunda` agar Admin tetap menerima peringatan untuk mempercepat pengadaan komponen/tindak lanjut).
- **Metrik `Tepat SLA` Teknisi:** Dihitung dari `submitted_at <= sla_due_at` (waktu saat teknisi mengajukan selesai ke `menunggu_konfirmasi`), sehingga keterlambatan verifikasi dari Admin tidak menghukum skor kinerja teknisi. Jika Admin meminta perbaikan ulang, `submitted_at` dikosongkan dan diperbarui lagi saat pengajuan ulang dikirim.

#### Format Kode Tiket Unik (Portabel MySQL → TiDB)
- Format tetap mengikuti prototipe: **`RR-YYYYMMDD-XXXX`** (contoh: `RR-20261209-0001`).
- Nomor urut `XXXX` dikelola melalui tabel khusus `daily_report_sequences` (`report_date` PK + `last_number`) di dalam `DB::transaction()` menggunakan `lockForUpdate()`, yang berjalan atomik dan bebas *race condition* di MySQL Laragon maupun mode transaksi pesimistik bawaan TiDB.

#### Arsitektur Real-Time (Laravel Reverb)
1. **Channel `App.Models.User.{id}` (Private)**
   - Otorisasi: `(int) $user->id === (int) $id`.
   - Menerima seluruh notifikasi personal (tugas baru untuk teknisi, laporan ditugaskan/dikerjakan/tertunda/menunggu konfirmasi/selesai/ditolak/dibatalkan untuk pelapor & watcher, revisi atau penolakan bendera invalid dari admin).
   - Frontend React memperbarui jumlah notifikasi belum dibaca di lonceng topbar, memunculkan toast notifikasi, dan memicu `router.reload({ preserveScroll: true })` secara selektif bila relevan.
2. **Channel `admin.reports` (Private)**
   - Otorisasi: `$user->role === 'admin' && $user->is_active`.
   - Menerima siaran kejadian operasional kampus (laporan baru masuk, pembatalan pelapor, teknisi mulai bekerja/tertunda/laporkan tidak valid/mengajukan selesai) agar KPI dashboard dan tabel laporan Admin otomatis mutakhir.
3. **Channel `report.{reportId}` (Private)**
   - Otorisasi: menggunakan logika `ReportPolicy@view` (pelapor pemilik, watcher laporan tersebut, teknisi yang sedang ditugaskan, atau admin).
   - Ketika halaman detail laporan sedang dibuka oleh Pelapor (misal memantau *Vending Machine Lantai 1*), perubahan status, **nama teknisi**, log timeline terbaru, dan foto bukti `after` langsung muncul tanpa perlu muat ulang halaman.
4. **Indikator Koneksi & Ketahanan:**
   - Pill `Live` pada hero header memantau status koneksi Echo/Pusher (`connected`, `connecting`, `disconnected`) dan menampilkan label akurat (`Live · Terhubung` atau `Menyambung ulang...`).
   - Seluruh notifikasi tetap disimpan di tabel `notifications` sehingga pengguna yang sedang offline tetap melihat seluruh pembaruan saat kembali login.

---

## 4. Skema Database Relasional (MySQL Laragon → Siap TiDB)

Total **11 tabel inti** dirancang dengan `InnoDB` + `utf8mb4_unicode_ci`, *explicit primary key* pada setiap tabel, serta kolom status/enum memakai `VARCHAR` (bukan `ENUM(...)` DDL native MySQL) yang divalidasi oleh PHP Backed Enums agar migrasi ke **TiDB** berjalan 100% mulus:

| Tabel | Kolom Utama & Tipe (Portabel MySQL & TiDB) | Relasi, Constraint & Indeks |
| :--- | :--- | :--- |
| **`users`** | `id` (BIGINT PK), `name` (`varchar(255)`), `email` (`varchar(255)` unique), `password`, `role` (`varchar(32)`: `pelapor`\|`admin`\|`teknisi`), `identity_number` (nullable `varchar(64)`), `phone` (nullable `varchar(32)`), `specialty` (nullable `varchar(50)`: `elektronik_vending`\|`listrik`\|`pendingin_ac`\|`sanitasi_air`\|`jaringan_wifi`\|`furnitur_bangunan`\|`umum`), `avatar_path` (nullable `varchar(255)`), `is_active` (`boolean`, default `true`), `remember_token`, `timestamps` | Index: `(role, is_active)`. |
| **`buildings`** | `id` (BIGINT PK), `code` (`varchar(32)` unique, mis. `GD-A`), `name` (`varchar(150)`), `floors_count` (nullable `unsignedTinyInteger`), `description` (nullable `text`), `is_active` (`boolean`, default `true`), `timestamps` | Induk dari `rooms`. |
| **`rooms`** | `id` (BIGINT PK), `building_id` (FK → `buildings.id`, `cascadeOnDelete`), `name` (`varchar(150)`), `floor` (`varchar(40)`, mis. `Lantai 1`), `is_active` (`boolean`, default `true`), `timestamps` | Index: `(building_id, floor)`. |
| **`damage_categories`** | `id` (BIGINT PK), `name` (`varchar(100)` unique), `slug` (`varchar(100)` unique), `icon` (`varchar(60)`, nama ikon Lucide), `is_active` (`boolean`, default `true`), `timestamps` | Kategori default fasilitas & klasifikasi laporan. |
| **`facilities`** | `id` (BIGINT PK), `asset_code` (`varchar(50)` unique, mis. `VM-GDA-01`), `name` (`varchar(150)`), `room_id` (FK → `rooms.id`, `restrictOnDelete`), `default_category_id` (nullable FK → `damage_categories.id`, `nullOnDelete`), `qr_token` (`char(36)` unique UUID), `condition_status` (`varchar(32)`: `normal`\|`rusak`\|`dalam_perbaikan`, default `normal`, **derived otomatis oleh sistem**), `notes` (nullable `text`), `is_active` (`boolean`, default `true`), `timestamps` | Index: `(room_id, is_active)`, `(condition_status)`. |
| **`daily_report_sequences`** | `report_date` (`date` PK), `last_number` (`unsignedInteger`, default `0`), `updated_at` (`timestamp` nullable) | Sekuens atomik harian untuk menghasilkan kode tiket `RR-YYYYMMDD-XXXX` secara aman di MySQL & TiDB. |
| **`reports`** | `id` (BIGINT PK), `code` (`varchar(32)` unique, `RR-YYYYMMDD-XXXX`), `reporter_id` (FK → `users.id`), `facility_id` (FK → `facilities.id`), `damage_category_id` (FK → `damage_categories.id`), `assigned_technician_id` (nullable FK → `users.id`, `nullOnDelete`), `location_detail` (`varchar(255)`), `priority` (`varchar(24)`: `rendah`\|`sedang`\|`tinggi`), `status` (`varchar(32)`: `menunggu`\|`ditugaskan`\|`dalam_perbaikan`\|`tertunda`\|`menunggu_konfirmasi`\|`selesai`\|`ditolak`\|`dibatalkan`, default `menunggu`), `description` (`text`), `rejection_reason` (nullable `text`), `resolution_note` (nullable `text`), `invalid_flagged_at` (nullable `timestamp`), `invalid_flag_note` (nullable `text`), `sla_due_at` (`timestamp`), `assigned_at` (nullable `timestamp`), `started_at` (nullable `timestamp`), `submitted_at` (nullable `timestamp`), `resolved_at` (nullable `timestamp`), `rejected_at` (nullable `timestamp`), `cancelled_at` (nullable `timestamp`), `rating` (nullable `unsignedTinyInteger` `1..5`), `rating_comment` (nullable `text`), `rated_at` (nullable `timestamp`), `timestamps` | Composite Indexes:<br>`(status, priority, sla_due_at)`<br>`(reporter_id, created_at)`<br>`(assigned_technician_id, status)`<br>`(facility_id, status)`<br>`(invalid_flagged_at)` |
| **`report_logs`** | `id` (BIGINT PK), `report_id` (FK → `reports.id`, `cascadeOnDelete`), `actor_id` (nullable FK → `users.id`, `nullOnDelete`), `action` (`varchar(40)`: `created`\|`assigned`\|`reassigned`\|`status_changed`\|`priority_changed`\|`invalid_flagged`\|`invalid_flag_dismissed`\|`completion_submitted`\|`revision_requested`\|`completed`\|`rejected`\|`cancelled`\|`rated`), `from_status` (nullable `varchar(32)`), `to_status` (nullable `varchar(32)`), `note` (nullable `text`), `metadata` (nullable `json`), `created_at` (`timestamp`) | Index: `(report_id, created_at)`. `metadata` menyimpan snapshot mis. nama teknisi lama/baru atau perubahan prioritas. |
| **`report_photos`** | `id` (BIGINT PK), `report_id` (FK → `reports.id`, `cascadeOnDelete`), `uploaded_by` (FK → `users.id`), `type` (`varchar(24)`: `before`\|`after`\|`inspection`), `path` (`varchar(255)`), `original_name` (nullable `varchar(255)`), `created_at` (`timestamp`) | Index: `(report_id, type)`. |
| **`report_watchers`** | `id` (BIGINT PK), `report_id` (FK → `reports.id`, `cascadeOnDelete`), `user_id` (FK → `users.id`, `cascadeOnDelete`), `created_at` (`timestamp`) | Unique constraint: `(report_id, user_id)`. |
| **`notifications`** | `id` (`char(36)` UUID PK), `type` (`varchar(255)`), `notifiable_type`, `notifiable_id`, `data` (`text`/`json`), `read_at` (nullable `timestamp`), `timestamps` | Skema standar Laravel Database Notifications. Index: `(notifiable_type, notifiable_id, read_at)`. |

---

## 5. UI/UX Design System — Adaptasi Exact `Dashboard-dribble.html`

Seluruh tampilan RuangRawat mewarisi bahasa visual `Dashboard-dribble.html` (menggunakan Tailwind CSS v4 dan tipografi `Outfit`) sehingga nuansa *glass* terasa modern namun operasional harian tetap tajam dan mudah dibaca.

### 5.1 Design Tokens & Aturan Kontras (*Surface Tiers*)
- **Tipografi:** Google Font `'Outfit', sans-serif` (bobot `300`, `400`, `500`, `600`, `700`), ditambah class `tabular-nums` pada seluruh angka KPI, kode tiket, durasi SLA, dan cap waktu.
- **Latar Shell Utama (`AppShell`):** Gradien radial-linear teal-slate yang memudar halus menjadi latar terang di bagian bawah:
  ```css
  bg-[radial-gradient(ellipse_62%_34%_at_32%_18%,rgba(148,190,188,0.34),transparent_70%),radial-gradient(ellipse_48%_30%_at_82%_14%,rgba(44,78,94,0.42),transparent_72%),linear-gradient(180deg,#1d4955_0%,#2b5c67_17%,#79a3a1_35%,#c4d8d6_47%,#edf2f3_56%,#f3f6f7_100%)]
  ```
- **Kontainer:** `mx-auto w-full max-w-[1400px] px-5 pt-5 pb-8 sm:px-8`.
- **Tiga Lapisan Surface:**
  1. **Tier 1 — Glass Chrome (Area Atas di atas Gradien Gelap):**
     - Top Navigation Pill, Search Pill, Lonceng Notifikasi: `rounded-full border border-white/[0.15] bg-white/[0.11] backdrop-blur-md`. Tab aktif: `bg-white text-[#1b3942] shadow-[0_2px_8px_rgba(10,32,38,0.12)]`.
     - 4 Kartu KPI Hero: `rounded-[18px] border border-white/[0.22] bg-white/[0.16] px-4 py-3.5 backdrop-blur-md`, ikon dalam kotak `rounded-[10px] border-white/[0.16] bg-white/[0.14]`, angka `text-[26px] font-light text-white tabular-nums`, mini sparkline vertikal di kanan bawah.
  2. **Tier 2 — High-Contrast Bento & Operational Cards (Area Tengah/Bawah):**
     - `rounded-[22px] border border-white/85 bg-white/[0.95] p-5 shadow-[0_8px_24px_rgba(20,52,60,0.05)]`.
     - Dipakai untuk grafik, daftar laporan, tabel admin, form input, timeline, dan master data agar kontras teks utama (`#17252c` / `#1a2c33`) dan teks sekunder (`#6d8087` / `#7e9096`) tetap memenuhi standar aksesibilitas.
  3. **Tier 3 — Dark Signature Spotlight Card:**
     - `rounded-[22px] border border-white/15 bg-[radial-gradient(circle_at_92%_14%,rgba(130,118,176,0.72)_0%,rgba(62,84,110,0.35)_42%,rgba(24,56,66,0)_72%),linear-gradient(155deg,#1d4551_0%,#244956_52%,#1d3d48_100%)] p-5 text-white shadow-[0_12px_28px_rgba(18,44,52,0.16)]`.
     - Memuat sub-kartu kaca internal (`bg-white/[0.09] border-white/[0.12]`), progress bar gradien cyan-violet, dan banner aksi putih di bagian bawah (`bg-white rounded-[14px] text-[#1a2c33]`) dengan tombol pill `#183842`.
- **Palet Badge Status Resmi:**
  - `menunggu`: `#fff7ed` / `#c2410c`
  - `ditugaskan`: `#eff6ff` / `#1d4ed8`
  - `dalam_perbaikan`: `#fef3c7` / `#92400e`
  - `tertunda`: `#f3e8ff` / `#6b21a8`
  - `menunggu_konfirmasi`: `#e0f2fe` / `#0369a1`
  - `selesai`: `#e4f6ee` / `#1b8a5a`
  - `ditolak`: `#fee2e2` / `#b91c1c`
  - `dibatalkan`: `#f1f5f9` / `#475569`

### 5.2 Navigasi Top-Pill & Header Global
Menggantikan sidebar kiri dari prototipe HTML lama dengan **Top Navigation Pill** seperti `Dashboard-dribble.html`:
- **Brand Kiri:** Logo ikon RuangRawat dalam lingkaran putih (`h-10 w-10`) + nama `RuangRawat` dan sub-judul `CAMPUS FACILITY CARE`.
- **Navigasi Pill Tengah per Peran:**
  - **Pelapor:** `Ringkasan` (`/dashboard`) · `Laporan Saya` (`/reports`) · `Buat Laporan` (`/reports/create`) · `Fasilitas & QR` (`/facilities`)
  - **Admin:** `Ringkasan` (`/dashboard`) · `Laporan Masuk` (`/reports`) · `Fasilitas & QR` (`/admin/facilities`) · `Teknisi` (`/admin/technicians`) · `Master Data` (`/admin/buildings` dengan sub-tab Gedung, Ruangan, Kategori, Pengguna)
  - **Teknisi:** `Ringkasan` (`/dashboard`) · `Tugas Saya` (`/technician/tasks`) · `Riwayat Selesai` (`/technician/history`)
- **Kontrol Kanan:**
  - Search bar kaca (langsung memfilter daftar laporan/tugas atau berpindah ke halaman daftar dengan query).
  - Tombol Lonceng Notifikasi dengan titik indikator merah (`#f87171`) & angka belum dibaca, membuka *glass popover* daftar notifikasi *real-time* terbaru + tautan `Lihat Semua`.
  - Avatar & menu profil (nama, label peran, tautan `/profile`, dan tombol `Keluar`).

### 5.3 Pemetaan Komponen Bento Dashboard per Peran

#### A. Dashboard Admin (`Dashboard/Admin`)
- **Hero Header:** Pill `Live · Terhubung · <Tanggal & Jam>`, judul `Ringkasan Fasilitas Kampus`, subjudul operasional, tombol sekunder kaca `Cek / Scan QR`, tombol utama putih `＋ Laporan Masuk` / `Ekspor Rekap`.
- **Row 1 — 4 Glass KPI Cards:**
  1. `Total Laporan` (angka total + tren 7 hari terakhir + sparkline)
  2. `Sedang Ditangani` (gabungan `ditugaskan` + `dalam_perbaikan` + `tertunda`)
  3. `Menunggu Tindakan` (gabungan `menunggu` + `menunggu_konfirmasi`)
  4. `Kritis & Lewat SLA` (jumlah tiket aktif `tinggi` atau lewat tenggat SLA dengan badge merah `#d86161`)
- **Row 2 (`lg:grid-cols-[1.46fr_1fr_1fr]`):**
  1. **Card 2.1 — Tren Laporan Kerusakan** *(adaptasi Lollipop Chart `Patient Admissions`)*: Filter pill `Hari | Minggu | Bulan`, angka total periode, legenda warna prioritas (`Rendah`, `Sedang`, `Tinggi`), dan peak tooltip.
  2. **Card 2.2 — Tingkat Penyelesaian** *(adaptasi 180° Segmented Radial Gauge 36-tick `Bed Occupancy`)*: Persentase laporan tuntas (`round((selesai / max(total_efektif, 1)) * 100)%`, di mana `total_efektif` mengecualikan `ditolak` dan `dibatalkan`) + 3 metrik bawah (`Selesai`, `Dalam Proses`, `Lewat SLA`).
  3. **Card 2.3 (Dark Card) — Prioritas Kritis & Kapasitas** *(adaptasi `Critical Care`, Keputusan Tim)*: 2 sub-kartu kaca (`Menunggu Konfirmasi` / `Temuan Invalid` & `Lewat SLA`), 2 progress bar terdefinisi jelas:
     - **Kapasitas Teknisi:** Menggunakan patokan beban ideal **`4 tugas aktif per teknisi aktif`** (`active_assigned_tasks / max(active_technicians * 4, 1)` dibatasi tampilan bar 100%, label `"{active_assigned_tasks} / {capacity} slot"`). Angka 4 adalah ambang visual analitik; Admin tetap dapat menugaskan teknisi di atas beban ini.
     - **Kepatuhan SLA:** Persentase laporan efektif (non-`ditolak`, non-`dibatalkan`) yang masih/selesai dalam batas SLA (`round(((total_efektif - overdue_count) / max(total_efektif, 1)) * 100)%`).
     - Banner aksi putih di bawah menyoroti laporan paling mendesak (termasuk laporan dengan `invalid_flagged_at != null` atau `Lewat SLA`) beserta tombol `Tinjau →`.
- **Row 3 (`lg:grid-cols-3`):**
  1. **Card 3.1 — Distribusi Status Laporan** *(adaptasi `Inpatients`)*: Horizontal segmented bar multi-status + rincian count + footer strip (`Masuk Hari Ini`, `Selesai Hari Ini`, `Selisih Antrean`).
  2. **Card 3.2 — Teknisi Bertugas** *(adaptasi `Staff on Duty`, Keputusan Tim)*: Avatar stack, **3 pastel tiles** hasil pengelompokan deterministik dari 7 key `users.specialty`:
     - **`Elektronik & Listrik`** (`elektronik_vending`, `listrik`)
     - **`AC, Air & Gedung`** (`pendingin_ac`, `sanitasi_air`, `furnitur_bangunan`)
     - **`Jaringan & Umum`** (`jaringan_wifi`, `umum`)
     - Plus daftar 4 teknisi teratas dengan badge status beban (`Tersedia` bila `0` tugas, `Aktif · N tugas` bila `1–3` tugas, `Penuh · N tugas` bila `≥ 4` tugas).
  3. **Card 3.3 — Arus Penanganan Laporan** *(adaptasi Grouped Bar Chart `Inpatient Flow`)*: Perbandingan batang `Laporan Masuk` vs `Laporan Selesai`.

#### B. Dashboard Pelapor (`Dashboard/Pelapor`)
- **Hero Header:** Pill `Live · Terhubung`, judul `Portal Pelapor Kampus`, sapaan nama user, CTA kaca `Scan QR Fasilitas` & CTA utama putih `＋ Buat Laporan`.
- **Row 1 — 4 Glass KPI Cards:** `Total Laporan Saya`, `Menunggu Admin`, `Sedang Diperbaiki`, `Selesai`.
- **Row 2 (`lg:grid-cols-[1.46fr_1fr]`):**
  1. **Card Kiri (White Bento) — Laporan Aktif Saya (*Real-Time*):** Daftar laporan terbaru milik pelapor beserta kode, lokasi fasilitas, badge status resmi, **chip nama teknisi** yang ditugaskan, indikator waktu SLA/update, dan tombol `Detail →`.
  2. **Card Kanan (Dark Spotlight Card) — Pantauan Tiket Terkini:** Menampilkan laporan aktif paling baru (contoh: *Vending Machine Gedung A Lt. 1*), nama teknisi tertugas, dan stepper progres 4 tahap (`Menunggu → Ditugaskan → Dalam Perbaikan → Selesai`) yang bergerak otomatis saat status berubah.
- **Row 3 (`lg:grid-cols-3`):**
  1. **Laporan yang Saya Ikuti (*Watched*):** Daftar ringkas laporan fasilitas milik pelapor lain yang diikuti agar tetap mendapat update.
  2. **Akses Cepat Fasilitas Populer:** Shortcut kartu aset (contoh: *Vending Machine Lt. 1*, *AC Ruang Kelas*, *Access Point Wi-Fi*) dengan tombol `Lapor Cepat`.
  3. **Ringkasan Riwayat & Rating:** Grafik bar horizontal proporsi status laporan saya + pengingat cepat jika ada laporan `selesai` yang belum diberi rating.

#### C. Dashboard Teknisi (`Dashboard/Teknisi`)
- **Hero Header:** Pill `Live · Terhubung`, judul `Ruang Kerja Teknisi`, nama teknisi & bidang spesialisasi, CTA kaca `Riwayat Selesai` & CTA utama putih `Buka Tugas Saya`.
- **Row 1 — 4 Glass KPI Cards:** `Tugas Aktif Saya`, `Perlu Dimulai` (`ditugaskan`), `Tertunda`, `Selesai Bulan Ini`.
- **Row 2 (`lg:grid-cols-[1.46fr_1fr_1fr]`):**
  1. **Card 2.1 (White Bento) — Antrean Tugas Prioritas:** Daftar tugas aktif terurut dari prioritas & tenggat SLA terdekat, dengan tombol aksi langsung `Mulai Perbaikan` / `Update` / `Detail`.
  2. **Card 2.2 (180° Radial Gauge) — Kinerja Penyelesaian Saya:** Persentase tugas selesai tepat waktu + sub-metrik (`Tepat SLA`, `Menunggu Konfirmasi Admin`, `Rata-rata Rating`).
  3. **Card 2.3 (Dark Card) — Sorotan Mendesak / Revisi Admin:** Menampilkan tugas `Tinggi` / mendekati batas SLA atau tugas yang dikembalikan Admin untuk perbaikan ulang dengan tombol `Tangani Sekarang →`.
- **Row 3 (`lg:grid-cols-3`):**
  1. **Distribusi Kategori Tugas:** Proporsi tugas berdasarkan kategori kerusakan yang ditangani.
  2. **Progres Pekerjaan Hari Ini:** Daftar log aktivitas terbaru hari ini (`Mulai`, `Tertunda`, `Diajukan Selesai`).
  3. **Ulasan Pelapor Terbaru:** Kutipan rating bintang & feedback dari laporan yang sudah dikonfirmasi selesai.

### 5.4 Halaman Autentikasi, Operasional & Responsif Mobile
- **Halaman `/login` & `/register`:** Berada di atas *ambient gradient* teal-slate yang sama, menggunakan kartu kaca/putih terpusat (`rounded-[24px]`) lengkap dengan pengalihan otomatis ke halaman tujuan QR (`/qr/{token}`) jika pengguna baru saja memindai QR Code.
- **Halaman Tabel & Form (`/reports`, `/reports/create`, `/reports/{report}`, `/admin/*`, `/technician/*`):** Dibungkus kartu konten putih berketajaman tinggi (`bg-white/[0.95] rounded-[22px]`) di area tengah-bawah shell agar tetap nyaman dibaca saat bekerja lama.
- **Responsif Mobile (`< 768px`):**
  - Top navigation center pill tetap mudah diakses lewat scroll horizontal halus atau strip menu kompak tanpa memotong teks.
  - Grid KPI menyusun 1–2 kolom, bento grid menjadi 1 kolom vertikal.
  - Form lapor Pelapor dan panel aksi Teknisi (`Mulai Perbaikan`, `Ajukan Selesai`, kamera foto bukti `capture="environment"`) memiliki tombol target sentuh minimal `44px` agar nyaman digunakan langsung di lokasi kerusakan (seperti di depan vending machine lantai 1).

---

## 6. Rencana Sprint & Product Backlog

Setiap sprint ditutup dengan verifikasi fitur yang berjalan nyata di browser dan pengujian otomatis.

### Sprint 0 — Pengarsipan Referensi, Fondasi Laravel 13 & Glass UI Shell
**Tujuan:** Proyek Laravel 13 + Inertia React (TS) + Tailwind v4 + Laravel Reverb berjalan di Laragon, autentikasi 3 peran aman, dan kerangka *Glass Bento Shell* siap dipakai halaman fitur.

| ID | Item Backlog | Acceptance Criteria |
| :--- | :--- | :--- |
| `S0-01` | Pengarsipan HTML referensi & inisialisasi Laravel 13 React Starter Kit + Laravel Reverb | Kedua file HTML referensi tersimpan aman di `docs/references/`; Laravel 13 + Inertia React TS + Tailwind v4 + Reverb terpasang; database MySQL `ruangrawat` (Laragon) & konfigurasi `.env` lokal terhubung (termasuk kesiapan SSL CA `MYSQL_ATTR_SSL_CA` untuk TiDB); skrip `composer run dev` dapat menjalankan server, Reverb, dan Vite. |
| `S0-02` | Skema Migrasi Database Portabel MySQL → TiDB (11 Tabel) & Model Dasar + Seeder Demo | Seluruh 11 migrasi (`users`, `buildings`, `rooms`, `damage_categories`, `facilities`, `daily_report_sequences`, `reports`, `report_logs`, `report_photos`, `report_watchers`, `notifications`) menggunakan `InnoDB`, `utf8mb4_unicode_ci`, explicit PK, serta `VARCHAR` + PHP Backed Enums (tanpa native SQL `ENUM`) sehingga sukses berjalan di MySQL Laragon dan siap migrasi TiDB; seeder membuat akun demo untuk `pelapor`, `admin`, dan `teknisi`, beserta contoh gedung/ruangan/fasilitas (termasuk *Vending Machine Gedung A Lantai 1*). |
| `S0-03` | Autentikasi, Role Middleware & Policies Dasar | Registrasi mandiri membuat akun `pelapor`; akun `is_active = false` gagal login; middleware `role` menolak akses lintas peran dengan HTTP 403; login mempertahankan intended redirect (untuk alur scan QR). |
| `S0-04` | Implementasi `AppShell` Glass & Design System (`Dashboard-dribble.html`) | Font `Outfit`, gradient shell teal-slate, top navigation pill dinamis per peran, search bar kaca, lonceng notifikasi, dan dropdown profil terpasang; komponen UI dasar (Glass KPI Card, Bento White Card, Dark Spotlight Card, Status/Priority Badges, Modal/Drawer) tersedia sebagai komponen reusable. |
| `S0-05` | Halaman Auth (`/login`, `/register`) & Profil (`/profile`) | Halaman login & registrasi selaras dengan bahasa visual shell; user dapat memperbarui profil, avatar, dan password. |
| `S0-06` | Setup Automated Testing Foundation (Pest/PHPUnit — MySQL & SQLite) | Suite tes berjalan bersih baik di MySQL lokal (`ruangrawat_testing`) maupun SQLite `:memory:`, minimal mencakup pengujian registrasi, login 3 peran, dan proteksi middleware role. |

**Definition of Done Sprint 0:** Ketiga peran dapat login ke halaman `/dashboard` masing-masing yang sudah memakai *Glass UI Shell*, dan tes dasar autentikasi/RBAC lulus 100%.

---

### Sprint 1 — Master Data Kampus, QR Code & Pelaporan Inti
**Tujuan:** Admin dapat mengelola master data kampus serta mencetak QR Code fasilitas; Pelapor dapat memindai/memilih fasilitas, melaporkan kerusakan beserta foto, terhindar dari tiket duplikat, dan memantau riwayat laporannya.

| ID | Item Backlog | Acceptance Criteria |
| :--- | :--- | :--- |
| `S1-01` | CRUD Master Data Admin (Gedung, Ruangan, Kategori Kerusakan) | Admin dapat tambah, edit, aktif/nonaktifkan gedung, ruangan per lantai, dan kategori kerusakan (nama, slug, ikon Lucide) melalui UI bento yang bersih dengan validasi server & toast umpan balik. |
| `S1-02` | CRUD Fasilitas/Aset & Generator + Cetak Label QR Massal | Admin dapat mengelola fasilitas lengkap dengan `asset_code` dan `qr_token` UUID unik, mengunduh QR satuan, serta membuka `/admin/facilities/qr-print` berlayout grid siap cetak A4; `condition_status` tampil read-only sebagai status turunan sistem. |
| `S1-03` | Manajemen Akun Teknisi & Pengguna oleh Admin | Admin dapat membuat akun teknisi dengan 7 pilihan spesialisasi preset (`specialty`), membuat/mengelola akun admin, mengubah data pengguna, dan menonaktifkan akun (terblokir bila teknisi masih memiliki tugas aktif atau menyasar akun sendiri). |
| `S1-04` | Flow Scan QR (`/qr/{qr_token}` + Scanner Kamera Browser), Direktori & Halaman `/facilities/{facility}` | Halaman shared `/facilities/{facility}` berfungsi untuk ketiga peran sesuai aturan privasi & aksi peran; Pelapor dapat memindai QR lewat kamera browser (`html5-qrcode`) atau URL `/qr/{qr_token}` menuju `/reports/create?facility={id}`, sedangkan Teknisi otomatis menuju `/reports/{id}` bila punya 1 tugas aktif pada aset tsb atau ke `/facilities/{facility}`. |
| `S1-05` | Form Buat Laporan Kerusakan + Upload Multi-Foto `before` | Pelapor dapat mengisi form lengkap (searchable Gedung→Ruangan→Fasilitas, lokasi detail, kategori, prioritas, deskripsi, 0–3 foto maksimal 5 MB); backend membuat kode atomik `RR-YYYYMMDD-XXXX` via `daily_report_sequences`, menghitung `sla_due_at`, menyinkronkan `facilities.condition_status`, menyimpan foto ke `storage/public`, dan menulis `report_logs` (`created`). |
| `S1-06` | Deteksi Laporan Duplikat & Fitur "Ikuti Laporan" (`report_watchers`) | Memilih fasilitas yang masih memiliki laporan aktif memunculkan peringatan aman (kode, status, prioritas, kategori, lokasi, ringkasan deskripsi 160 karakter, waktu, teknisi—tanpa PII pelapor awal/foto) dan tombol **Ikuti Laporan**; watcher masuk ke tab *Laporan yang Diikuti* dan berhak melihat detail laporan tersebut. |
| `S1-07` | Daftar Laporan Pelapor, Pembatalan (`dibatalkan`) & Halaman Detail + Timeline | Pelapor dapat mencari/memfilter tab `Laporan Saya` & `Laporan yang Diikuti`, membatalkan laporan sendiri selama status masih `menunggu` (`dibatalkan`), melihat detail fasilitas, galeri foto dengan lightbox, dan *vertical timeline* dari `report_logs` (identitas pelapor awal disamarkan untuk watcher); Feature Test mencakup pembuatan laporan, pembatalan, deteksi duplikat, watch, privasi watcher, dan otorisasi `ReportPolicy`. |

**Definition of Done Sprint 1:** Skenario lengkap Pelapor memindai QR *Vending Machine Lantai 1*, mengirim laporan beserta foto kerusakan, membatalkan tiket salah input, dan Admin memverifikasi data fasilitas berjalan mulus tanpa error.

---

### Sprint 2 — Penugasan Teknisi, Eksekusi Lapangan & Real-Time Engine (Reverb)
**Tujuan:** Alur penuh *Pelapor → Admin → Teknisi → Konfirmasi Selesai* (termasuk penanganan *false alarm* / duplikat pasca-penugasan) berjalan tervalidasi oleh State Machine dan seluruh perubahan tampil seketika (*real-time*) lewat Laravel Reverb.

| ID | Item Backlog | Acceptance Criteria |
| :--- | :--- | :--- |
| `S2-01` | State Machine & Domain Service Transisi Laporan (8 Status + Invalid Flag) | Service terpusat memvalidasi seluruh transisi 8 status & aksi `flag-invalid`/`dismiss-invalid-flag` pada Bagian 3.2, menolak aksi ilegal dengan HTTP 422/403, menyinkronkan `facilities.condition_status`, serta selalu menulis catatan audit di `report_logs`. |
| `S2-02` | Admin Triage: Penugasan Teknisi, Ubah Prioritas, Penolakan Pasca-Penugasan & Dismiss Flag | Admin di `/reports` & `/reports/{id}` dapat melihat dropdown teknisi berisi *Nama · Spesialisasi · Tugas Aktif*, menugaskan/mengalihkan teknisi, mengubah prioritas (hitung ulang SLA dari `now()`), menolak laporan (`menunggu`, `ditugaskan`, `dalam_perbaikan`, maupun `tertunda`) dengan alasan wajib, serta meninjau atau mengabaikan bendera temuan invalid teknisi. |
| `S2-03` | Workspace Teknisi ("Tugas Saya", Aksi Lapangan & Temuan Tidak Valid/Duplikat) | Teknisi hanya melihat tugas miliknya di `/technician/tasks` terurut prioritas & SLA; teknisi dapat langsung menekan **Mulai Perbaikan** (`dalam_perbaikan`), **Tandai Tertunda** (`tertunda` + catatan wajib), **Lanjutkan Perbaikan**, **Laporkan Tidak Valid / Duplikat** (catatan min 10 karakter + 0–3 foto `inspection` opsional), serta **Ajukan Selesai** (`menunggu_konfirmasi` + minimal 1 foto `after` + catatan perbaikan wajib). |
| `S2-04` | Verifikasi Akhir Admin (`Konfirmasi Selesai` & `Minta Perbaikan Ulang`) | Pada status `menunggu_konfirmasi`, Admin dapat membandingkan foto *Before* & *After*, lalu menekan **Konfirmasi Selesai** (`selesai`) atau **Minta Perbaikan Ulang** (wajib catatan revisi → kembali ke `dalam_perbaikan` dengan banner peringatan di layar Teknisi). |
| `S2-05` | Real-Time Broadcasting via Laravel Reverb & Laravel Echo | Private channels `App.Models.User.{id}`, `admin.reports`, dan `report.{reportId}` aktif dan terotorisasi; perubahan status, nama teknisi tertugas, temuan invalid, foto bukti `after`, dan timeline langsung ter-update di layar Pelapor, Admin, dan Teknisi tanpa reload halaman. |
| `S2-06` | Notifikasi Persisten, Lonceng Topbar & Toast Real-Time | Tabel `notifications` menyimpan riwayat notifikasi; lonceng di topbar bertambah/berkurang real-time, memunculkan toast notifikasi saat tab aktif, serta halaman `/notifications` mendukung tandai dibaca satuan/semua. |
| `S2-07` | Automated Feature & Broadcast Tests Alur End-to-End | Feature test memverifikasi seluruh transisi sah & ilegal (termasuk `cancel`, `flag-invalid`, `dismiss-invalid-flag`, dan penolakan pasca-penugasan), otorisasi silang antar teknisi, upload bukti `after`, revisi admin, dan event broadcast terpicu pada momen yang tepat. |

**Definition of Done Sprint 2:** Uji skenario multi-tab (Tab 1 Pelapor, Tab 2 Admin, Tab 3 Teknisi): laporan *Vending Machine Lantai 1* dikirim Pelapor → muncul otomatis di Admin → Admin menugaskan Budi Santoso → nama "Budi Santoso" langsung tampil real-time di Pelapor & masuk Tugas Saya milik Budi → Budi klik Mulai Perbaikan lalu Ajukan Selesai + foto → Admin konfirmasi Selesai → Pelapor menerima notifikasi selesai secara *real-time*.

---

### Sprint 3 — Dashboard Bento Analitik, SLA, Rating, Ekspor & Quality Polish
**Tujuan:** Ketiga Dashboard Bento (`Admin`, `Pelapor`, `Teknisi`) penuh dengan data & grafik interaktif sesuai desain `Dashboard-dribble.html`, fitur rating/ekspor aktif, dan aplikasi lolos pengujian responsif serta verifikasi akhir.

| ID | Item Backlog | Acceptance Criteria |
| :--- | :--- | :--- |
| `S3-01` | Dashboard Bento Penuh Peran Admin | Seluruh 4 KPI Glass Cards, Lollipop Chart `Tren Laporan Kerusakan` (Hari/Minggu/Bulan), 180° Segmented Radial Gauge `Tingkat Penyelesaian`, Dark Spotlight Card `Prioritas Kritis & Kapasitas` (termasuk sorotan bendera invalid & lewat SLA), Segmented Status Bar, Panel `Teknisi Bertugas`, dan `Arus Penanganan Laporan` menampilkan data akurat dari database dan update real-time. |
| `S3-02` | Dashboard Bento Penuh Peran Pelapor & Teknisi | `Dashboard/Pelapor` (termasuk Dark Card stepper progres tiket terbaru & watched reports) dan `Dashboard/Teknisi` (termasuk Gauge kinerja pribadi, Dark Card tugas mendesak/revisi, dan riwayat `/technician/history`) lengkap dan akurat. |
| `S3-03` | Rating Kepuasan & Ulasan Pelapor | Pelapor pembuat laporan dapat mengirim rating 1–5 & ulasan satu kali setelah status `selesai`; nilai rating tampil di detail laporan, `/technician/history`, dan rata-rata KPI teknisi. |
| `S3-04` | Ekspor Laporan Multi-Format (CSV, Excel `.xlsx`, PDF) | Admin dapat mengekspor laporan sesuai filter aktif dari `/reports` menjadi file CSV, `.xlsx`, dan `.pdf` yang rapi dengan header kampus & waktu ekspor. |
| `S3-05` | Audit Responsif Mobile (375px) & Aksesibilitas | Seluruh halaman utama, modal, form lapor, scanner QR, dan panel teknisi teruji di viewport desktop (1440px) & mobile (375px) tanpa horizontal overflow, kontras teks lulus, fokus keyboard jelas. |
| `S3-06` | Regression Test Suite, Verifikasi Migrasi MySQL/TiDB & Final Build | Seluruh test suite (`php artisan test`), verifikasi migrasi bersih di MySQL Laragon (serta checklist kesiapan TLS/TiDB), TypeScript typecheck (`tsc --noEmit`), dan production build (`npm.cmd run build`) lulus bersih tanpa warning/error; dokumentasi singkat cara menjalankan lokal (termasuk Laragon, Reverb, migrasi TiDB, dan akun demo seeder) tersedia. |

**Definition of Done Sprint 3:** Seluruh sprint terverifikasi lulus test, build, dan walkthrough langsung di browser untuk skenario Admin, Pelapor, dan Teknisi.

---

## 7. Ringkasan Batas Keputusan & Ruang Lingkup Implementer

### A. Keputusan User yang Sudah Dikunci
- **Tech Stack:** Laravel 13 + Inertia.js + React (TypeScript) + Tailwind CSS v4 + Laravel Reverb (*real-time*).
- **Database & Jalur Migrasi:** **MySQL** (Laragon lokal untuk pengembangan & uji lokal) dengan skema portabel yang siap dimigrasikan mulus ke **TiDB** (`InnoDB`, `utf8mb4`, explicit PK, `VARCHAR` + PHP Backed Enums, tanpa fitur spesifik vendor).
- **Alur Konfirmasi Status:** Hybrid — Teknisi langsung mengubah status ke `Dalam Perbaikan`; status `Selesai` memerlukan konfirmasi Admin berdasarkan bukti foto & catatan pekerjaan.
- **Pembatalan & Penolakan Pasca-Penugasan (Opsi A):** Pelapor dapat membatalkan laporannya sendiri saat masih `Menunggu` (`dibatalkan`); Teknisi dapat mengirim temuan *"Laporan Tidak Valid / Duplikat"* (tanpa wajib foto perbaikan) dan Admin berhak menolak laporan menjadi `Ditolak` baik dari status `Menunggu` maupun sesudah penugasan (`Ditugaskan`, `Dalam Perbaikan`, `Tertunda`).
- **Autentikasi:** Wajib login untuk seluruh peran (termasuk Pelapor).
- **Arah Visual UI:** Adaptasi desain glassmorphism & bento grid dari `Dashboard-dribble.html` untuk dashboard dan halaman Admin, Pelapor, serta Teknisi.

### B. Keputusan Kami (*Our Calls*) untuk Ditinjau User
1. **Standar Portabilitas Skema MySQL → TiDB & Pengujian:** Seluruh kolom status/peran memakai `VARCHAR` + PHP Backed Enums (tanpa SQL `ENUM`), penomoran tiket memakai tabel sekuens atomik `daily_report_sequences`, koneksi `mysql` mendukung TLS (`MYSQL_ATTR_SSL_CA`), serta suite test mendukung MySQL lokal (`ruangrawat_testing`) maupun SQLite `:memory:`.
2. Menonaktifkan kewajiban verifikasi email di v1 agar tidak memblokir login tanpa SMTP aktif.
3. Menambahkan status **`tertunda`** (*Tertunda*) agar teknisi dapat mencatat kendala/tunggu suku cadang tanpa membiarkan laporan terlihat macet di `dalam_perbaikan`.
4. Foto kerusakan (`before`) dibuat **0–3 foto (opsional)** saat Pelapor melapor (mengikuti prototipe awal), foto inspeksi lapangan (`inspection`) dibuat **0–3 foto (opsional)** saat menandai invalid/duplikat, dan foto bukti penyelesaian (`after`) dibuat **wajib minimal 1 foto (maks 3)** saat Teknisi mengajukan selesai.
5. **Aturan SLA tunggal berbasis Prioritas:** Tinggi = 4 jam, Sedang = 24 jam, Rendah = 72 jam (tanpa override per kategori); saat Admin mengubah prioritas laporan aktif, `sla_due_at` dihitung ulang dari `now()`; jam `Lewat SLA` tetap berjalan saat `tertunda` dan berhenti pada `selesai`/`ditolak`/`dibatalkan`, sementara metrik `Tepat SLA` teknisi dibekukan pada `submitted_at` (`menunggu_konfirmasi`) agar jeda verifikasi Admin tidak merugikan skor teknisi.
6. **Tujuan Scan QR Lintas Peran & Halaman `/facilities/{facility}`:** Halaman detail fasilitas dapat diakses ketiga peran dengan mask privasi pelapor; scan QR oleh Teknisi langsung membuka `/reports/{id}` jika ia punya 1 tugas aktif pada aset tsb, atau `/facilities/{facility}` (read-only untuk tugas teknisi lain) agar tidak terkena `403`.
7. **Taksonomi Spesialisasi Teknisi & Metrik Kapasitas Dashboard:** Menggunakan 7 key spesialisasi preset yang dikelompokkan deterministik ke 3 tile dashboard (`Elektronik & Listrik`, `AC, Air & Gedung`, `Jaringan & Umum`), dengan patokan beban ideal visual **4 tugas aktif per teknisi aktif**.
8. **Keamanan Penonaktifan Teknisi & Admin:** Penonaktifan atau perubahan peran teknisi diblokir selama masih ada tugas aktif (harus dialihkan dulu), dan Admin dilarang menonaktifkan/menurunkan perannya sendiri; `/admin/users` dapat mengelola akun `teknisi` maupun menambah `admin`.
9. **Sinkronisasi Otomatis `facilities.condition_status`:** Status kondisi aset (`normal` / `rusak` / `dalam_perbaikan`) diturunkan otomatis oleh sistem berdasarkan status laporan aktif pada fasilitas tsb (tidak diisi manual).
10. **Privasi Duplikat & Watcher:** Kartu peringatan duplikat hanya menampilkan ringkasan operasional tanpa PII pelapor awal/foto, dan *Watcher* melihat detail laporan dengan identitas pelapor disamarkan (`"Pelapor Terdaftar"`).
11. Menggunakan **`ShouldBroadcastNow`** pada event Reverb agar update UI *real-time* muncul instan tanpa ketergantungan proses queue worker terpisah di Laragon.
12. Mengarsipkan dua file HTML prototipe/referensi lama ke `docs/references/` pada Sprint 0 agar root proyek Laravel tetap bersih.

### C. Bagian Teknis yang Diserahkan kepada Implementer
- Struktur folder internal komponen React (`resources/js/components/`, `layouts/`, `pages/`, `hooks/`) dan tipe TypeScript bersama.
- Implementasi komponen SVG/chart kustom (mengikuti pola bersih `Dashboard-dribble.html`) agar tidak membengkakkan bundle dengan library chart berat.
- Pemilihan paket Composer/NPM pendukung yang kompatibel dengan PHP 8.5 / Laravel 13 untuk QR Code generator & scanner (`html5-qrcode`) serta ekspor `.xlsx` & `.pdf`.
- Isi detail *database seeder* (daftar lengkap gedung kampus contoh, ruangan, kategori, fasilitas termasuk *Vending Machine Gedung A Lantai 1*, serta riwayat laporan sampel untuk mempopulasi grafik awal).
