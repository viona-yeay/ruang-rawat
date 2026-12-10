# Sprint Plan & Product Backlog — RuangRawat

- **Produk:** RuangRawat (*Campus Facility Care & Reporting*)
- **Tanggal:** 9 Desember 2026
- **Total Cakupan:** 4 Sprint (`Sprint 0` – `Sprint 3`, total 26 Backlog Items)
- **Tech Stack:** Laravel 13 + Inertia.js v3 + React 19 (TS) + Tailwind v4 + Laravel Reverb + MySQL (Laragon → TiDB Ready)
- **Dokumen Terkait:**
  - Spesifikasi Desain Induk: [2026-12-09-ruangrawat-design.md](file:///c:/laragon/www/ruangrawat/docs/superpowers/specs/2026-12-09-ruangrawat-design.md)
  - Product Requirements Document: [PRD.md](file:///c:/laragon/www/ruangrawat/docs/PRD.md)

---

## 1. Ikhtisar Sprint & Target Increment

| Sprint | Fokus & Tema Utama | Jumlah Item | Target Deliverable (Dapat Diuji di Browser) |
| :--- | :--- | :---: | :--- |
| **Sprint 0** | Arsip Referensi, Fondasi Laravel 13, Skema MySQL→TiDB & Glass Shell | 6 (`S0-01`..`S0-06`) | Proyek jalan di Laragon + Reverb, login 3 peran berfungsi, *Glass Bento Shell* dari `Dashboard-dribble.html` siap pakai, test auth/RBAC lulus. |
| **Sprint 1** | Master Data Kampus, QR Code & Pelaporan Inti + Pembatalan | 7 (`S1-01`..`S1-07`) | Admin kelola gedung/ruangan/kategori/fasilitas/teknisi & cetak QR massal; Pelapor scan QR *Vending Machine Lt. 1*, lapor + foto, deteksi duplikat/watch, & batal tiket `menunggu`. |
| **Sprint 2** | Triage Admin, Eksekusi Teknisi, Temuan Invalid & Real-Time Reverb | 7 (`S2-01`..`S2-07`) | Alur penuh *Pelapor → Admin → Teknisi → Konfirmasi Selesai* (plus *flag invalid* & tolak pasca-penugasan) berjalan *real-time* via WebSocket Reverb tanpa reload. |
| **Sprint 3** | Dashboard Bento Analitik, SLA, Rating, Ekspor & Polish | 6 (`S3-01`..`S3-06`) | Ketiga Dashboard Bento penuh grafik & metrik akurat, rating pelapor, ekspor CSV/XLSX/PDF, uji mobile 375px, & kesiapan migrasi MySQL → TiDB terverifikasi. |

---

## 2. Definition of Ready (DoR) & Definition of Done (DoD)

### Definition of Ready (Sebelum Item Dikerjakan)
- Kontrak rute, skema tabel, aturan otorisasi, dan desain UI terdefinisi di [2026-12-09-ruangrawat-design.md](file:///c:/laragon/www/ruangrawat/docs/superpowers/specs/2026-12-09-ruangrawat-design.md).
- Ketergantungan item sprint sebelumnya sudah berstatus selesai (`[x]`).

### Definition of Done (Setiap Sprint & Item)
- Seluruh Acceptance Criteria terpenuhi dan terverifikasi secara manual di browser maupun otomatis melalui test.
- Seluruh tes backend (`php artisan test`), type-check TypeScript (`npx tsc --noEmit`), dan production build (`npm.cmd run build`) lulus tanpa error.
- Perubahan skema database tetap mematuhi standar portabilitas **MySQL → TiDB** (tanpa SQL `ENUM`, memakai `InnoDB` + `utf8mb4_unicode_ci` + explicit PK).

---

## 3. Backlog Terperinci per Sprint

### Sprint 0 — Pengarsipan Referensi, Fondasi Laravel 13 & Glass UI Shell

- [x] **`S0-01` | Fondasi Proyek & Pengarsipan Referensi**
  - **Modul / Peran:** Infrastruktur · **Prioritas:** `P0` · **Dependensi:** —
  - **User Story:** Sebagai developer, saya ingin proyek Laravel 13 + Inertia React (TS) + Tailwind v4 + Laravel Reverb terpasang rapi di Laragon dan terhubung ke MySQL lokal agar seluruh fitur dibangun di atas fondasi resmi.
  - **Acceptance Criteria:**
    - Kedua file HTML lama (`RuangRawat_revisi_role_admin_teknisi (1).html`, `Dashboard-dribble.html`) dipindahkan ke `docs/references/`.
    - Laravel 13 React Starter Kit, Laravel Reverb, dan Echo (`laravel-echo`, `pusher-js`) terpasang dan terkonfigurasi.
    - Database MySQL `ruangrawat` di Laragon terhubung; `config/database.php` mendukung `MYSQL_ATTR_SSL_CA` via `.env` untuk migrasi TiDB.
    - Skrip `composer run dev` dapat menjalankan web server, Reverb (`reverb:start`), dan Vite (`npm.cmd run dev`).

- [x] **`S0-02` | Skema Migrasi Portabel MySQL → TiDB (11 Tabel) & Seeder Kampus**
  - **Modul / Peran:** Database & Domain · **Prioritas:** `P0` · **Dependensi:** `S0-01`
  - **User Story:** Sebagai sistem, saya membutuhkan 11 tabel database portabel MySQL/TiDB beserta data awal kampus agar aplikasi langsung siap diuji.
  - **Acceptance Criteria:**
    - Migrasi membuat 11 tabel (`users`, `buildings`, `rooms`, `damage_categories`, `facilities`, `daily_report_sequences`, `reports`, `report_logs`, `report_photos`, `report_watchers`, `notifications`) menggunakan `InnoDB`, `utf8mb4_unicode_ci`, explicit PK, serta `VARCHAR` + PHP Backed Enums (`ReportStatus`, `ReportPriority`, `UserRole`, `TechnicianSpecialty`, `FacilityCondition`, `PhotoType`, `ReportLogAction`).
    - Seluruh indeks komposit pada `reports`, `report_logs`, `report_photos`, dan `report_watchers` terbentuk.
    - Database seeder membuat akun demo untuk `pelapor`, `admin`, dan beberapa `teknisi` (termasuk *Budi Santoso* spesialisasi `elektronik_vending`), plus gedung, ruangan, kategori, dan fasilitas sampel termasuk **Vending Machine Gedung A Lantai 1 (`VM-GDA-01`)**.

- [x] **`S0-03` | Autentikasi, Middleware Role & Policies Dasar**
  - **Modul / Peran:** Keamanan & Auth · **Prioritas:** `P0` · **Dependensi:** `S0-02`
  - **User Story:** Sebagai pengguna, saya harus login sesuai peran saya agar hak akses Pelapor, Admin, dan Teknisi terisolasi aman.
  - **Acceptance Criteria:**
    - Registrasi `/register` selalu membuat user ber-role `pelapor` dan langsung aktif login tanpa terblokir verifikasi email di v1.
    - User dengan `is_active = false` ditolak login dan sesinya dibatalkan jika dinonaktifkan saat sedang masuk.
    - Middleware `role:...` menolak akses lintas peran dengan HTTP `403`.
    - Login mempertahankan *intended redirect* (krusial untuk alur scan `/qr/{qr_token}`).

- [x] **`S0-04` | Implementasi `AppShell` Glass & UI Kit (`Dashboard-dribble.html`)**
  - **Modul / Peran:** UI Design System · **Prioritas:** `P0` · **Dependensi:** `S0-01`, `S0-03`
  - **User Story:** Sebagai pengguna di ketiga peran, saya ingin merasakan tampilan *glassmorphism + bento* yang konsisten dengan navigasi top-pill sesuai peran saya.
  - **Acceptance Criteria:**
    - Google Font `Outfit` & `tabular-nums`, shell gradient teal-slate, top navigation pill dinamis (`Pelapor`, `Admin`, `Teknisi`), search pill kanan, lonceng notifikasi, dan dropdown profil berfungsi.
    - Komponen reusable tersedia: `GlassKpiCard`, `BentoCard`, `DarkSpotlightCard`, `StatusBadge` (8 status), `PriorityBadge`, `LiveStatusPill`, `Modal/Drawer`, dan `Toast`.

- [x] **`S0-05` | Halaman Auth (`/login`, `/register`) & Profil (`/profile`)**
  - **Modul / Peran:** Auth & Profil · **Prioritas:** `P1` · **Dependensi:** `S0-04`
  - **User Story:** Sebagai pengguna, saya ingin halaman masuk, daftar, dan pengelolaan profil saya menyatu dengan gaya visual RuangRawat.
  - **Acceptance Criteria:**
    - Halaman `/login` dan `/register` memakai latar gradient shell + kartu kaca/putih terpusat dalam Bahasa Indonesia.
    - Halaman `/profile` mendukung edit nama, nomor telepon, NIM/NIP, avatar, dan ubah password.

- [x] **`S0-06` | Fondasi Automated Testing (MySQL & SQLite)**
  - **Modul / Peran:** QA / Testing · **Prioritas:** `P0` · **Dependensi:** `S0-03`
  - **User Story:** Sebagai developer, saya ingin fondasi test otomatis untuk memvalidasi regresi sejak awal sprint.
  - **Acceptance Criteria:**
    - `phpunit.xml` siap dijalankan pada MySQL lokal (`ruangrawat_testing`) dan SQLite `:memory:`.
    - Feature tests awal mencakup registrasi pelapor, login 3 peran, penolakan akun nonaktif, dan guard middleware role.

---

### Sprint 1 — Master Data Kampus, QR Code & Pelaporan Inti

- [x] **`S1-01` | CRUD Master Data Admin (Gedung, Ruangan, Kategori Kerusakan)**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S0-04`, `S0-06`
  - **User Story:** Sebagai Admin, saya ingin mengelola data gedung, ruangan/lantai, dan kategori kerusakan agar pelaporan terstruktur rapi.
  - **Acceptance Criteria:**
    - Halaman CRUD `/admin/buildings`, `/admin/rooms`, dan `/admin/categories` mendukung tambah, ubah, pencarian, serta aktif/nonaktif dengan validasi server & toast umpan balik.
    - Kategori kerusakan menyimpan nama, slug unik, dan ikon Lucide (tanpa field SLA per kategori).

- [x] **`S1-02` | CRUD Fasilitas/Aset & Generator + Cetak Label QR Massal**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S1-01`
  - **User Story:** Sebagai Admin, saya ingin mengelola fasilitas kampus dan mencetak label QR Code massal untuk ditempel pada setiap aset seperti Vending Machine Lantai 1.
  - **Acceptance Criteria:**
    - CRUD `/admin/facilities` menghasilkan `qr_token` UUID unik otomatis per aset, menampilkan `condition_status` sebagai badge *read-only* hasil sinkronisasi sistem.
    - Tersedia unduh QR satuan (PNG/SVG) dan halaman `/admin/facilities/qr-print` berlayout grid siap cetak A4 berisi QR Code, kode aset, nama fasilitas, dan lokasi gedung/ruangan.

- [x] **`S1-03` | Manajemen Akun Teknisi & Pengguna oleh Admin**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S0-03`, `S0-04`
  - **User Story:** Sebagai Admin, saya ingin menambah akun teknisi beserta spesialisasinya serta mengelola status aktif akun pengguna dengan aman.
  - **Acceptance Criteria:**
    - `/admin/technicians` mendukung pembuatan/pengubahan akun teknisi dengan pilihan 7 key spesialisasi preset (`elektronik_vending`, `listrik`, `pendingin_ac`, `sanitasi_air`, `jaringan_wifi`, `furnitur_bangunan`, `umum`).
    - `/admin/users` mendukung manajemen akun pengguna dan penambahan akun `admin` baru; Admin tidak bisa menonaktifkan/menurunkan perannya sendiri.
    - Penonaktifan atau perubahan peran teknisi yang masih memegang tugas aktif (`ditugaskan`, `dalam_perbaikan`, `tertunda`, `menunggu_konfirmasi`) diblokir (HTTP 422) dengan pesan jumlah tugas aktif + tautan filter `/reports?technician_id={id}`.

- [x] **`S1-04` | Flow Scan QR (`/qr/{qr_token}`), Scanner Kamera & Halaman Shared `/facilities/{facility}`**
  - **Modul / Peran:** Pelapor / Admin / Teknisi · **Prioritas:** `P0` · **Dependensi:** `S1-02`
  - **User Story:** Sebagai pengguna kampus, saya ingin memindai QR Code pada fasilitas dan langsung diarahkan ke halaman yang sesuai dengan peran saya.
  - **Acceptance Criteria:**
    - Halaman `/facilities` (Pelapor) menampilkan direktori aset kampus dan pemindai QR kamera browser (`html5-qrcode`).
    - Endpoint `/qr/{qr_token}` mengarahkan Guest -> `/login` (intended), Pelapor -> `/reports/create?facility={id}`, Teknisi -> langsung ke `/reports/{id}` jika punya tepat 1 tugas aktif pada aset itu atau `/facilities/{facility}` jika 0 / >1 / tugas orang lain, dan Admin -> `/facilities/{facility}`.
    - Halaman `/facilities/{facility}` menerapkan `FacilityPolicy@view` dengan menyembunyikan PII pelapor dari non-Admin dan menjaga agar Teknisi tidak bisa membuka tiket yang bukan miliknya.

- [x] **`S1-05` | Form Buat Laporan Kerusakan + Upload Multi-Foto `before`**
  - **Modul / Peran:** Pelapor · **Prioritas:** `P0` · **Dependensi:** `S1-02`, `S1-04`
  - **User Story:** Sebagai Pelapor, saya ingin melaporkan kerusakan fasilitas kampus dengan mudah melalui form atau hasil scan QR beserta foto bukti kerusakan.
  - **Acceptance Criteria:**
    - Form `/reports/create` mendukung pemilih bertingkat Gedung → Ruangan → Fasilitas (auto-fill jika dari `?facility=`), `location_detail`, `damage_category_id`, `priority`, `description`, serta upload 0–3 foto `before` (maks 5 MB/file, `jpg/jpeg/png/webp`).
    - Backend menghasilkan kode `RR-YYYYMMDD-XXXX` secara atomik via `daily_report_sequences` (`lockForUpdate`), menghitung `sla_due_at` (`4j/24j/72j`), menyinkronkan `facilities.condition_status` via `FacilityConditionService`, dan mencatat `report_logs` (`created`).

- [x] **`S1-06` | Deteksi Laporan Duplikat & Fitur "Ikuti Laporan" (`report_watchers`)**
  - **Modul / Peran:** Pelapor · **Prioritas:** `P0` · **Dependensi:** `S1-05`
  - **User Story:** Sebagai Pelapor, saya ingin tahu jika kerusakan pada aset yang kupilih sudah pernah dilaporkan agar saya cukup mengikutinya tanpa membuat tiket ganda.
  - **Acceptance Criteria:**
    - Memilih fasilitas yang memiliki laporan aktif memunculkan kartu peringatan aman berisi kode, status, prioritas, kategori, lokasi, ringkasan deskripsi (maks 160 karakter), waktu, dan nama teknisi—**tanpa** PII pelapor awal maupun foto.
    - Tombol **"Ikuti Laporan Ini"** (`POST /reports/{id}/watch`) menambahkan user ke `report_watchers`; opsi **"Tetap Buat Laporan Baru"** tetap tersedia.

- [x] **`S1-07` | Daftar Laporan Pelapor, Pembatalan (`dibatalkan`) & Detail + Timeline**
  - **Modul / Peran:** Pelapor · **Prioritas:** `P0` · **Dependensi:** `S1-05`, `S1-06`
  - **User Story:** Sebagai Pelapor, saya ingin memantau daftar laporan saya maupun yang saya ikuti, membatalkan tiket yang salah input saat masih `Menunggu`, dan melihat linimasa progresnya.
  - **Acceptance Criteria:**
    - `/reports` (Pelapor) menyediakan tab `Laporan Saya` & `Laporan yang Diikuti` dengan pencarian serta filter status/prioritas.
    - `/reports/{report}` menampilkan kartu teknisi tertugas, galeri foto lightbox, *vertical timeline*, dan tombol **Batalkan Laporan** (`POST /reports/{id}/cancel`, aktif hanya untuk pemilik saat `menunggu`) yang mengubah status ke `dibatalkan` serta memulihkan kondisi fasilitas bila tak ada tiket aktif lain.
    - Identitas pelapor awal pada detail laporan disamarkan menjadi `"Pelapor Terdaftar"` bagi *Watcher*.
    - Feature Test lulus untuk create report, sequence atomic code, cancel, duplicate watch, watcher privacy, dan `ReportPolicy`.

---

### Sprint 2 — Penugasan Teknisi, Eksekusi Lapangan & Real-Time Engine (Reverb)

- [x] **`S2-01` | State Machine & Domain Service Transisi Laporan (8 Status + Invalid Flag)**
  - **Modul / Peran:** Backend Domain · **Prioritas:** `P0` · **Dependensi:** `S1-07`
  - **User Story:** Sebagai sistem, saya harus menjamin seluruh transisi 8 status laporan dan bendera temuan invalid hanya dilakukan oleh aktor yang sah sesuai aturan bisnis.
  - **Acceptance Criteria:**
    - `ReportTransitionService` memvalidasi seluruh transisi pada Bagian 3.2 Design Doc (termasuk `cancel`, `flag-invalid`, `dismiss-invalid-flag`, dan penolakan pasca-penugasan).
    - Transisi ilegal ditolak dengan HTTP `422`/`403`, setiap perubahan selalu memanggil `FacilityConditionService` dan menulis `report_logs`.

- [x] **`S2-02` | Admin Triage: Penugasan Teknisi, Ubah Prioritas, Penolakan Pasca-Penugasan & Dismiss Flag**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S1-03`, `S2-01`
  - **User Story:** Sebagai Admin, saya ingin meninjau laporan masuk, menugaskan teknisi berdasarkan spesialisasi dan beban kerja, serta menindaklanjuti laporan tidak valid meski sudah ditugaskan.
  - **Acceptance Criteria:**
    - `/reports` (Admin) menyediakan pencarian & filter multi-kriteria (status, prioritas, gedung, kategori, teknisi, filter cepat *Lewat SLA*, *Menunggu Konfirmasi*, dan *Temuan Invalid*).
    - Picker teknisi menampilkan *Nama · Spesialisasi · Jumlah Tugas Aktif*.
    - Mengubah prioritas menghitung ulang `sla_due_at` dari `now()`; menolak laporan (`reject`) berlaku untuk `menunggu`, `ditugaskan`, `dalam_perbaikan`, dan `tertunda` dengan alasan wajib min. 10 karakter; jika ada bendera invalid dari teknisi, Admin dapat memilih **Tolak Laporan** atau **Abaikan Temuan & Lanjutkan Kerja**.

- [x] **`S2-03` | Workspace Teknisi ("Tugas Saya", Aksi Lapangan Mobile & Temuan Tidak Valid)**
  - **Modul / Peran:** Teknisi · **Prioritas:** `P0` · **Dependensi:** `S2-01`, `S2-02`
  - **User Story:** Sebagai Teknisi, saya ingin mengelola antrean tugas saya dari ponsel, memulai perbaikan langsung, mencatat kendala atau temuan laporan palsu, dan mengirim bukti selesai.
  - **Acceptance Criteria:**
    - `/technician/tasks` hanya menampilkan tugas milik teknisi aktif, terurut prioritas tertinggi & `sla_due_at` terdekat.
    - Pada detail laporan mobile-first: teknisi dapat menekan **Mulai Perbaikan** (`dalam_perbaikan`), **Tandai Tertunda** (`tertunda` + catatan wajib), **Lanjutkan Perbaikan**, **Laporkan Tidak Valid / Duplikat** (`flag-invalid` dengan alasan min 10 karakter + 0–3 foto `inspection` opsional), dan **Ajukan Selesai** (`menunggu_konfirmasi` + wajib 1–3 foto `after` via kamera `capture="environment"` + catatan perbaikan wajib).

- [x] **`S2-04` | Verifikasi Akhir Admin (`Konfirmasi Selesai` & `Minta Perbaikan Ulang`)**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S2-03`
  - **User Story:** Sebagai Admin, saya ingin memeriksa foto bukti perbaikan sebelum menutup laporan agar mutu perbaikan di kampus terjamin.
  - **Acceptance Criteria:**
    - Panel perbandingan foto *Before* & *After* tampil pada laporan berstatus `menunggu_konfirmasi`.
    - Tombol **Konfirmasi Selesai** menutup status menjadi `selesai` (`resolved_at = now()`) dan memulihkan kondisi fasilitas; tombol **Minta Perbaikan Ulang** wajib catatan revisi min. 10 karakter, mengosongkan `submitted_at`, mengembalikan ke `dalam_perbaikan`, dan menampilkan banner peringatan di layar Teknisi.

- [x] **`S2-05` | Real-Time Broadcasting via Laravel Reverb & Laravel Echo**
  - **Modul / Peran:** Real-Time Engine · **Prioritas:** `P0` · **Dependensi:** `S2-02`, `S2-03`, `S2-04`
  - **User Story:** Sebagai Pelapor, Admin, dan Teknisi, saya ingin melihat pembaruan status, nama teknisi, dan timeline muncul otomatis di layar tanpa perlu menekan tombol refresh.
  - **Acceptance Criteria:**
    - Private channels `App.Models.User.{id}`, `admin.reports`, dan `report.{reportId}` terotorisasi di `routes/channels.php`.
    - Event menggunakan `ShouldBroadcastNow`; layar Pelapor langsung menampilkan nama teknisi & status terbaru begitu Admin menugaskan maupun saat Teknisi menekan *Mulai Perbaikan*, *Tertunda*, *Ajukan Selesai*, hingga *Selesai*.
    - Indikator `Live · Terhubung` / `Menyambung ulang...` akurat mengikuti state koneksi Echo.

- [x] **`S2-06` | Notifikasi Persisten, Lonceng Topbar & Toast Real-Time**
  - **Modul / Peran:** Shared (Semua Peran) · **Prioritas:** `P0` · **Dependensi:** `S2-05`
  - **User Story:** Sebagai pengguna, saya ingin menerima notifikasi toast saat aktif dan riwayat notifikasi di lonceng topbar meskipun saya sempat offline.
  - **Acceptance Criteria:**
    - Seluruh kejadian penting tersimpan ke tabel `notifications`; badge jumlah belum dibaca di lonceng topbar bertambah/berkurang seketika.
    - Popover lonceng & halaman `/notifications` mendukung tandai sudah dibaca satuan dan tandai semua dibaca.

- [ ] **`S2-07` | Automated Feature & Broadcast Tests Alur End-to-End** *(Dilewati sementara atas permintaan user untuk percepat eksekusi fitur)*
  - **Modul / Peran:** QA / Testing · **Prioritas:** `P0` · **Dependensi:** `S2-01`..`S2-06`
  - **User Story:** Sebagai tim pengembang, saya ingin seluruh alur perpindahan status dan penyiaran event teruji otomatis agar bebas bug otorisasi.
  - **Acceptance Criteria:**
    - Feature test menguji seluruh transisi sah, penolakan transisi ilegal, `cancel`, `flag-invalid`, `dismiss-invalid-flag`, penolakan pasca-penugasan, revisi admin, pemblokiran antar teknisi, penghitungan `submitted_at` & `sla_due_at`, dan `Event::assertDispatched` untuk event broadcast utama.

---

### Sprint 3 — Dashboard Bento Analitik, SLA, Rating, Ekspor & Quality Polish

- [ ] **`S3-01` | Dashboard Bento Penuh Peran Admin**
  - **Modul / Peran:** Admin · **Prioritas:** `P0` · **Dependensi:** `S2-05`
  - **User Story:** Sebagai Admin, saya ingin memantau seluruh KPI, tren laporan, kepatuhan SLA, dan beban teknisi dalam tampilan *glass bento* yang hidup.
  - **Acceptance Criteria:**
    - 4 Glass KPI Cards, Lollipop Chart `Tren Laporan Kerusakan` (`Hari | Minggu | Bulan`), 180° Segmented Radial Gauge `Tingkat Penyelesaian` (mengecualikan `ditolak`/`dibatalkan`), Dark Spotlight Card `Prioritas Kritis & Kapasitas` (4 slot/teknisi, `Kepatuhan SLA`, dan sorotan bendera invalid / lewat SLA), `Distribusi Status`, `Teknisi Bertugas` (3 pastel tiles dari 7 spesialisasi), serta `Arus Penanganan Laporan` akurat dan ter-update real-time.

- [ ] **`S3-02` | Dashboard Bento Penuh Peran Pelapor & Teknisi**
  - **Modul / Peran:** Pelapor & Teknisi · **Prioritas:** `P0` · **Dependensi:** `S2-05`
  - **User Story:** Sebagai Pelapor dan Teknisi, saya ingin dashboard saya menampilkan ringkasan progres, antrean tugas, dan sorotan tiket terkini dengan gaya *glass bento* yang seragam.
  - **Acceptance Criteria:**
    - `Dashboard/Pelapor` menampilkan 4 Glass KPI Cards, laporan aktif beserta chip nama teknisi, Dark Card stepper progres tiket terbaru, daftar laporan diikuti, akses cepat fasilitas populer, dan pengingat rating.
    - `Dashboard/Teknisi` menampilkan 4 Glass KPI Cards, antrean tugas prioritas, 180° Radial Gauge `Tepat SLA` (`submitted_at <= sla_due_at`), Dark Card tugas mendesak/revisi admin, serta halaman `/technician/history`.

- [ ] **`S3-03` | Rating Kepuasan & Ulasan Pelapor**
  - **Modul / Peran:** Pelapor & Teknisi · **Prioritas:** `P1` · **Dependensi:** `S2-04`, `S3-02`
  - **User Story:** Sebagai Pelapor, saya ingin memberi bintang dan ulasan setelah fasilitas selesai diperbaiki agar kualitas layanan teknisi terukur.
  - **Acceptance Criteria:**
    - Hanya Pelapor pemilik laporan yang dapat mengirim rating 1–5 & komentar satu kali saat status `selesai` (`POST /reports/{id}/rate`).
    - Rating tampil pada detail laporan, daftar riwayat teknisi (`/technician/history`), dan rata-rata KPI teknisi.

- [ ] **`S3-04` | Ekspor Laporan Multi-Format (CSV, Excel `.xlsx`, PDF)**
  - **Modul / Peran:** Admin · **Prioritas:** `P1` · **Dependensi:** `S2-02`
  - **User Story:** Sebagai Admin, saya ingin mengekspor data laporan kerusakan ke CSV, Excel, maupun PDF sesuai filter aktif untuk laporan berkala ke pimpinan kampus.
  - **Acceptance Criteria:**
    - `GET /reports/export` mendukung parameter `format=csv|xlsx|pdf` dengan mewarisi seluruh filter query aktif pada halaman `/reports`.
    - File hasil ekspor terunduh bersih dengan kolom lengkap (kode, tanggal, gedung/ruangan, fasilitas, pelapor, teknisi, prioritas, status, SLA, catatan penyelesaian, rating).

- [ ] **`S3-05` | Audit Responsif Mobile (375px) & Aksesibilitas**
  - **Modul / Peran:** UI / UX · **Prioritas:** `P1` · **Dependensi:** `S3-01`, `S3-02`, `S3-03`
  - **User Story:** Sebagai pengguna di HP maupun laptop, saya ingin seluruh halaman nyaman digunakan tanpa teks terpotong atau tabel pecah.
  - **Acceptance Criteria:**
    - Seluruh halaman, modal, scanner QR, form lapor, dan aksi teknisi teruji di viewport `1440px` dan `375px` tanpa *horizontal overflow* halaman yang tidak disengaja, kontras teks memenuhi WCAG AA, dan fokus keyboard terlihat jelas.

- [ ] **`S3-06` | Regression Test Suite, Verifikasi Migrasi MySQL/TiDB & Final Build**
  - **Modul / Peran:** QA & Rilis · **Prioritas:** `P0` · **Dependensi:** `S3-01`..`S3-05`
  - **User Story:** Sebagai tim pengembang, saya ingin memastikan seluruh fitur, build frontend, dan portabilitas database ke TiDB terverifikasi sebelum rilis.
  - **Acceptance Criteria:**
    - `php artisan test` lulus 100% (termasuk uji pada MySQL lokal), `npx tsc --noEmit` nol error, dan `npm.cmd run build` berhasil bersih.
    - Checklist Migrasi MySQL → TiDB (Bagian 4) diverifikasi seluruhnya dan panduan setup lokal/deploy tersedia.

---

## 4. Checklist Kesiapan Migrasi MySQL Lokal → TiDB

Gunakan daftar periksa ini sebelum memindahkan database dari **MySQL Laragon** lokal ke **TiDB Cloud / self-hosted**:

- [ ] Seluruh migrasi membuat tabel dengan engine `InnoDB`, charset `utf8mb4`, dan collation `utf8mb4_unicode_ci`.
- [ ] Tidak ada satu pun kolom SQL bertipe `ENUM(...)` di file migrasi; seluruh enum memakai `VARCHAR` dengan validasi PHP Backed Enums.
- [ ] Seluruh 11 tabel memiliki *explicit Primary Key* (`id` atau `report_date` pada `daily_report_sequences`).
- [ ] Tidak menggunakan *stored procedures*, *triggers*, *views*, maupun sintaks query non-standar MySQL.
- [ ] Generator kode tiket `RR-YYYYMMDD-XXXX` memakai tabel `daily_report_sequences` dengan `DB::transaction()` + `lockForUpdate()`.
- [ ] Variabel lingkungan produksi TiDB (`.env`) dikonfigurasi lengkap: `DB_HOST`, `DB_PORT=4000`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, dan `MYSQL_ATTR_SSL_CA` menunjuk sertifikat CA TLS TiDB.
- [ ] Uji coba `php artisan migrate:fresh --seed` berhasil bersih langsung pada instance TiDB target atau database MySQL lokal sebelum rilis.

---

## 5. Skenario Uji Penerimaan End-to-End (UAT — Studi Kasus Kampus)

1. **UAT-01: Alur Normal Real-Time (*Vending Machine Lantai 1*)**
   - Pelapor A scan QR `VM-GDA-01` → login → diarahkan ke `/reports/create?facility=...` → kirim laporan prioritas `Tinggi` + foto `before`.
   - Tab Admin otomatis menerima laporan baru via Reverb (`admin.reports`) → Admin menugaskan teknisi **Budi Santoso**.
   - Tab Pelapor A **tanpa reload** langsung berubah ke `Ditugaskan` + menampilkan nama **"Budi Santoso"**.
   - Tab Budi Santoso menerima tugas → klik **Mulai Perbaikan** (`Dalam Perbaikan` muncul real-time di Pelapor A) → unggah foto `after` + catatan perbaikan → klik **Ajukan Selesai** (`Menunggu Konfirmasi`).
   - Admin membandingkan foto *before/after* → klik **Konfirmasi Selesai** (`Selesai`) → Pelapor A menerima toast & notifikasi selesai, lalu mengirim rating bintang 5.

2. **UAT-02: Pencegahan Duplikat & Privasi Watcher**
   - Saat laporan *Vending Machine Lantai 1* masih aktif, Pelapor B memilih aset yang sama di `/reports/create`.
   - Sistem menampilkan kartu peringatan duplikat **tanpa** nama/kontak Pelapor A → Pelapor B klik **Ikuti Laporan Ini**.
   - Pelapor B melihat laporan pada tab *Laporan yang Diikuti* dengan identitas Pelapor A disamarkan menjadi `"Pelapor Terdaftar"`, dan tetap menerima update *real-time* saat status berubah hingga `Selesai`.

3. **UAT-03: Pembatalan Mandiri oleh Pelapor (Opsi A)**
   - Pelapor A membuat laporan salah pilih ruangan (`Menunggu`) → `condition_status` fasilitas menjadi `rusak` → Pelapor A klik **Batalkan Laporan** → status berubah menjadi `Dibatalkan`, kondisi fasilitas kembali `normal`, dan Admin menerima pembaruan real-time.

4. **UAT-04: Temuan *False Alarm* & Penolakan Pasca-Penugasan (Opsi A)**
   - Setelah ditugaskan ke sebuah laporan AC (`Ditugaskan`/`Dalam Perbaikan`), Teknisi mendapati AC hanya dalam kondisi mati saklar/laporan palsu → Teknisi klik **Laporkan Tidak Valid / Duplikat** + isi alasan (tanpa wajib foto perbaikan).
   - Admin melihat sorotan bendera invalid di Dashboard/Tabel → Admin klik **Tolak Laporan** dengan alasan resmi → status berubah ke `Ditolak`, kondisi fasilitas kembali `normal`, dan Pelapor menerima notifikasi alasan penolakan secara *real-time*.
