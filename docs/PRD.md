# Product Requirements Document (PRD) — RuangRawat

- **Produk:** RuangRawat (*Campus Facility Care & Reporting*)
- **Versi Dokumen:** 1.0 (Final Draft — Menunggu Persetujuan)
- **Tanggal:** 9 Desember 2026
- **Stack Target:** Laravel 13 + Inertia.js v3 + React 19 (TypeScript) + Tailwind CSS v4 + Laravel Reverb
- **Database:** MySQL (Laragon Lokal) → Siap Migrasi ke TiDB
- **Dokumen Terkait:**
  - Spesifikasi Desain Induk & UI Blueprint: [2026-12-09-ruangrawat-design.md](file:///c:/laragon/www/ruangrawat/docs/superpowers/specs/2026-12-09-ruangrawat-design.md)
  - Rencana Sprint & Backlog Implementasi: [SPRINT-BACKLOG.md](file:///c:/laragon/www/ruangrawat/docs/SPRINT-BACKLOG.md)

---

## 1. Ringkasan Eksekutif & Studi Kasus Kampus

**RuangRawat** adalah aplikasi web pelaporan dan pemeliharaan fasilitas kampus berbasis akun dan *real-time* yang mengintegrasikan tiga peran utama—**Pelapor**, **Admin (Unit Sarana & Prasarana)**, dan **Teknisi**—dalam satu alur kerja yang transparan dan teraudit.

### Studi Kasus Operasional (*Vending Machine Gedung A Lantai 1*)
1. Seorang mahasiswa (**Pelapor**) menemukan *Vending Machine di Gedung A Lantai 1* rusak (layar mati/uang tertelan). Ia login—atau langsung memindai stiker QR Code pada mesin tersebut—lalu mengirim laporan kerusakan lengkap dengan foto dan prioritas **Tinggi**.
2. Jika sudah ada mahasiswa lain yang lebih dulu melaporkan kerusakan yang sama pada vending machine itu, sistem menampilkan peringatan duplikat aman dan memberi opsi **"Ikuti Laporan"** agar tidak tercipta tiket ganda.
3. Laporan berstatus `Menunggu` masuk secara **real-time** ke dashboard **Admin**. Admin meninjau laporan, melihat daftar teknisi lengkap dengan spesialisasi (*Elektronik & Vending*) dan beban tugas aktif, lalu menugaskan **Budi Santoso**.
4. Seketika itu juga tanpa memuat ulang halaman, status di layar Pelapor berubah menjadi **`Ditugaskan`** dan menampilkan nama teknisi **"Budi Santoso"**, sementara Budi langsung menerima notifikasi tugas baru di daftar **Tugas Saya**.
5. Saat tiba di lokasi, Budi menekan **Mulai Perbaikan** (status otomatis berubah menjadi **`Dalam Perbaikan`** di layar Pelapor & Admin). Jika ternyata kendala hanya kabel terlepas / laporan keliru, Budi dapat menandai *"Laporan Tidak Valid / Duplikat"* agar Admin menutupnya sebagai `Ditolak`; jika perlu suku cadang, Budi menandai **`Tertunda`** dengan catatan wajib.
6. Setelah perbaikan selesai, Budi mengunggah foto bukti perbaikan (*after*) dan catatan kerja, sehingga status berubah ke **`Menunggu Konfirmasi`**. Admin membandingkan foto *before* dan *after*, lalu menekan **Konfirmasi Selesai** (`Selesai`). Pelapor mendapat notifikasi *real-time* dan dapat langsung memberikan rating bintang serta ulasan.

Selain vending machine, sistem mencakup seluruh aset kampus seperti AC ruang kelas, proyektor ruang multimedia, toilet umum, *access point* Wi-Fi, hingga furnitur dan kelistrikan gedung.

---

## 2. Tujuan Produk, Non-Goals & Metrik Keberhasilan

### 2.1 Tujuan Utama
- Menyediakan kanal pelaporan kerusakan fasilitas kampus yang terstruktur, mudah diakses di ponsel, dan mendukung pemindaian QR Code per aset.
- Menghilangkan ketidakpastian status bagi pelapor melalui pembaruan *real-time* berbasis WebSocket (Laravel Reverb), termasuk visibilitas nama teknisi yang bertugas dan foto bukti selesai.
- Memberikan kontrol penuh kepada Admin atas *triage* laporan, pemerataan beban teknisi, verifikasi mutu pekerjaan (*hybrid approval*), serta pengelolaan master data aset kampus.
- Menghadirkan antarmuka modern bertema *glassmorphism & bento grid* (mengadaptasi `Dashboard-dribble.html`) tanpa mengorbankan kontras baca untuk kerja operasional.

### 2.2 Non-Goals (v1)
- Aplikasi mobile native terpisah (iOS/Android); kebutuhan lapangan dipenuhi melalui desain web responsif *mobile-first*.
- Integrasi SSO kampus (LDAP, CAS, OAuth2 institusi).
- Modul manajemen stok gudang atau pengadaan suku cadang (*ERP / Purchase Order*).
- Pelaporan anonim tanpa autentikasi akun (seluruh peran wajib login).

### 2.3 Metrik Keberhasilan (*Success Metrics*)
- **Kecepatan Lapor:** Pelapor dapat mengirim laporan baru (termasuk via QR) dalam waktu < 60 detik.
- **Latensi Real-Time:** Perubahan status dan penugasan teknisi muncul di browser pengguna lain dalam < 2 detik via Laravel Reverb tanpa *reload*.
- **Pengurangan Duplikasi Tiket:** Laporan ganda pada aset yang masih memiliki tiket aktif dicegah melalui peringatan otomatis dan mekanisme *Watcher*.
- **Kepatuhan SLA & Akuntabilitas:** 100% laporan tercatat riwayat transisinya di `report_logs`, dengan target penyelesaian **Tinggi ≤ 4 jam**, **Sedang ≤ 24 jam**, dan **Rendah ≤ 72 jam**.

---

## 3. Persona Pengguna & Matriks Hak Akses (RBAC)

| Kemampuan / Akses | Pelapor (Mahasiswa/Dosen/Tendik) | Admin (Unit Sarpras) | Teknisi (Tim Pemeliharaan) |
| :--- | :---: | :---: | :---: |
| Registrasi Mandiri (`/register`) | Ya | Tidak (dibuat Admin) | Tidak (dibuat Admin) |
| Login & Kelola Profil Sendiri | Ya | Ya | Ya |
| Scan QR Aset (`/qr/{qr_token}`) | Ya (ke Form Lapor) | Ya (ke Detail Fasilitas) | Ya (ke Tugas Aktif / Detail Fasilitas) |
| Buat Laporan & Unggah Foto `before` | Ya | Tidak | Tidak |
| Deteksi Duplikat & Ikuti Laporan (`Watcher`) | Ya | Tidak | Tidak |
| Batalkan Laporan Milik Sendiri (`Menunggu`) | Ya | Tidak | Tidak |
| Lihat Daftar Semua Laporan Masuk | Hanya milik sendiri & diikuti | Ya (Seluruh Kampus) | Hanya tugas yang ditugaskan padanya |
| Tugaskan / Alihkan Teknisi & Ubah Prioritas | Tidak | Ya | Tidak |
| Mulai / Tunda / Lanjutkan Perbaikan | Tidak | Tidak | Ya (hanya tugas miliknya) |
| Tandai Temuan Invalid / Duplikat (`flag-invalid`) | Tidak | Tidak | Ya (hanya tugas miliknya) |
| Ajukan Selesai + Wajib Foto `after` | Tidak | Tidak | Ya (hanya tugas miliknya) |
| Konfirmasi Selesai / Minta Revisi / Tolak Laporan | Tidak | Ya | Tidak |
| Beri Rating & Ulasan (`Selesai`) | Ya (hanya pemilik laporan) | Tidak | Tidak |
| CRUD Master Data, Cetak QR Massal, Ekspor Data | Tidak | Ya | Tidak |

---

## 4. Alur End-to-End & Mesin Status (*State Machine*)

### 4.1 Delapan Status Resmi Laporan
1. **`menunggu`** (*Menunggu*) — Laporan baru masuk, menunggu tinjauan Admin (Pelapor dapat membatalkan di tahap ini).
2. **`ditugaskan`** (*Ditugaskan*) — Admin menunjuk teknisi; nama teknisi langsung tampil ke Pelapor secara *real-time*.
3. **`dalam_perbaikan`** (*Dalam Perbaikan*) — Teknisi langsung memulai pengerjaan tanpa perlu persetujuan Admin terlebih dahulu.
4. **`tertunda`** (*Tertunda*) — Teknisi mencatat kendala lapangan/tunggu suku cadang dengan alasan wajib.
5. **`menunggu_konfirmasi`** (*Menunggu Konfirmasi*) — Teknisi mengirim bukti foto *after* (wajib min. 1) dan catatan perbaikan.
6. **`selesai`** (*Selesai*) — Admin mengonfirmasi bukti pekerjaan; Pelapor menerima notifikasi dan dapat memberi rating.
7. **`ditolak`** (*Ditolak*) — Admin menolak laporan tidak valid/salah sasaran/duplikat/*false alarm* (baik dari `menunggu` maupun setelah penugasan) dengan alasan wajib.
8. **`dibatalkan`** (*Dibatalkan*) — Pelapor membatalkan laporannya sendiri saat status masih `menunggu`.

### 4.2 Ringkasan Aturan Transisi & Sinkronisasi Fasilitas
- Seluruh transisi divalidasi oleh service terpusat di backend (`ReportTransitionService`); transisi ilegal ditolak dengan HTTP `422` atau `403`.
- Teknisi pada status `ditugaskan`, `dalam_perbaikan`, atau `tertunda` dapat mengirim aksi **`flag-invalid`** (alasan wajib min. 10 karakter + 0–3 foto `inspection` opsional) untuk memberi sinyal ke Admin bahwa laporan adalah *false alarm*/duplikat tanpa wajib mengunggah foto perbaikan.
- Admin dapat menindaklanjuti bendera tersebut dengan **`reject`** (`ditolak`, wajib alasan) atau **`dismiss-invalid-flag`** (instruksi lanjut kerja ke teknisi).
- **`facilities.condition_status`** (`normal` | `rusak` | `dalam_perbaikan`) selalu disinkronkan otomatis berdasarkan laporan aktif pada fasilitas tsb:
  1. Ada `dalam_perbaikan` atau `tertunda` → **`dalam_perbaikan`**.
  2. Ada `menunggu`, `ditugaskan`, atau `menunggu_konfirmasi` → **`rusak`**.
  3. Hanya tersisa `selesai`, `ditolak`, `dibatalkan`, atau belum ada laporan → **`normal`**.

---

## 5. Spesifikasi Kebutuhan Fungsional (`FR-01` s/d `FR-12`)

| Kode | Modul | Kebutuhan Fungsional & Kriteria Utama |
| :--- | :--- | :--- |
| **`FR-01`** | Autentikasi & RBAC | Login wajib untuk 3 peran, registrasi mandiri khusus `pelapor`, penegakan `is_active` (akun nonaktif tidak dapat login), intended redirect pasca-login (untuk QR), dan kelola profil/password pribadi. |
| **`FR-02`** | Master Data Kampus | Admin mengelola CRUD Gedung (`buildings`), Ruangan/Area per lantai (`rooms`), Kategori Kerusakan (`damage_categories`), dan Fasilitas/Aset (`facilities`) dengan `condition_status` turunan sistem otomatis. |
| **`FR-03`** | QR Code Aset & Scanner | Setiap fasilitas memiliki `qr_token` UUID unik; Admin dapat unduh QR satuan & cetak label QR massal A4 (`/admin/facilities/qr-print`); endpoint `/qr/{qr_token}` mengarahkan sesuai peran dan Pelapor memiliki scanner kamera browser (`/facilities`). |
| **`FR-04`** | Pelaporan Kerusakan | Pelapor mengisi form bertingkat (Gedung → Ruangan → Fasilitas atau via QR), lokasi detail, kategori, prioritas, deskripsi, serta 0–3 foto `before` (maks 5 MB/file). Sistem menghasilkan kode atomik `RR-YYYYMMDD-XXXX` dan menghitung `sla_due_at`. |
| **`FR-05`** | Deteksi Duplikat & Watcher | Memilih fasilitas yang sedang memiliki laporan aktif menampilkan kartu peringatan operasional (tanpa PII pelapor awal/foto) disertai opsi **"Ikuti Laporan"** (`report_watchers`) atau **"Tetap Buat Laporan Baru"**. Identitas pelapor awal disamarkan saat diakses oleh *Watcher*. |
| **`FR-06`** | Pembatalan Pelapor | Pelapor pemilik dapat membatalkan laporan (`POST /reports/{id}/cancel`) selama status masih `menunggu`, otomatis memperbarui kondisi fasilitas dan mengirim log audit. |
| **`FR-07`** | Triage & Penugasan Admin | Admin menyaring daftar laporan (multi-filter termasuk *Lewat SLA*, *Menunggu Konfirmasi*, *Temuan Invalid*), melihat dropdown teknisi berisi **Nama · Spesialisasi Preset · Jumlah Tugas Aktif**, menugaskan/mengalihkan teknisi, mengubah prioritas (hitung ulang `sla_due_at` dari `now()`), dan mengelola akun Teknisi/Admin (blokir nonaktif bila teknisi masih memegang tugas aktif). |
| **`FR-08`** | Eksekusi Lapangan Teknisi | Teknisi hanya mengakses daftar tugas miliknya di `/technician/tasks` terurut prioritas & tenggat SLA. Mendukung aksi mobile-first: **Mulai Perbaikan**, **Tandai Tertunda** (catatan wajib), **Lanjutkan Perbaikan**, **Laporkan Tidak Valid/Duplikat** (`flag-invalid` + 0–3 foto `inspection`), dan **Ajukan Selesai** (wajib 1–3 foto `after` dengan kamera HP + catatan perbaikan). |
| **`FR-09`** | Verifikasi & Penolakan Admin | Pada `menunggu_konfirmasi`, Admin membandingkan foto *Before* & *After* untuk memilih **Konfirmasi Selesai** atau **Minta Perbaikan Ulang** (catatan revisi wajib yang muncul sebagai banner di layar Teknisi). Admin juga dapat menolak laporan (`ditolak`) dari `menunggu`, `ditugaskan`, `dalam_perbaikan`, atau `tertunda`, atau mengabaikan bendera invalid teknisi (`dismiss-invalid-flag`). |
| **`FR-10`** | Rating & Ulasan Pelapor | Setelah laporan berstatus `selesai`, Pelapor pembuat laporan dapat memberikan rating bintang 1–5 dan komentar satu kali, yang tampil pada detail laporan, riwayat teknisi, dan rata-rata performa teknisi. |
| **`FR-11`** | Real-Time Engine & Notifikasi | Menggunakan Laravel Reverb & Laravel Echo pada 3 private channel (`App.Models.User.{id}`, `admin.reports`, `report.{reportId}`) dengan `ShouldBroadcastNow`, didukung persistensi ke tabel `notifications`, badge lonceng topbar, toast notifikasi, dan indikator status koneksi `Live`. |
| **`FR-12`** | Dashboard Bento & Ekspor | Ketiga peran memiliki dashboard bento adaptasi `Dashboard-dribble.html` sesuai perannya (termasuk Lollipop Chart, 180° Segmented Gauge, Dark Spotlight Card, dan status beban teknisi). Admin dapat mengekspor laporan sesuai filter aktif ke **CSV**, **Excel (`.xlsx`)**, dan **PDF**. |

---

## 6. Kebutuhan Non-Fungsional

1. **Portabilitas Database MySQL → TiDB (Mandatori):**
   - Lingkungan dev berjalan di **MySQL Laragon** dan siap dimigrasikan ke **TiDB** tanpa perubahan skema.
   - Seluruh tabel memakai engine `InnoDB`, charset `utf8mb4_unicode_ci`, *explicit primary key*, dan **tidak memakai kolom SQL `ENUM(...)`** (diganti `VARCHAR` + PHP Backed Enums).
   - Penomoran tiket harian memakai tabel sekuens `daily_report_sequences` dengan `lockForUpdate()` yang deterministik di MySQL dan TiDB.
   - Koneksi mendukung SSL CA (`MYSQL_ATTR_SSL_CA` via `.env`).
2. **Keamanan & Privasi:**
   - Seluruh rute dilindungi middleware `auth` dan `role`, serta otorisasi tingkat baris via Laravel Policies (`ReportPolicy`, `FacilityPolicy`, `MasterDataPolicy`, `UserPolicy`).
   - File foto divalidasi MIME (`jpg`, `jpeg`, `png`, `webp`) dan batas ukuran 5 MB di server sebelum disimpan ke disk `public`.
   - Data pribadi pelapor (`name`, `email`, `identity_number`, `phone`) disamarkan dari peringatan duplikat, halaman `/facilities/{facility}` untuk non-Admin, serta tampilan *Watcher*.
3. **Kinerja & Real-Time:**
   - Indeks komposit pada `reports` (`(status, priority, sla_due_at)`, `(reporter_id, created_at)`, `(assigned_technician_id, status)`, `(facility_id, status)`, `(invalid_flagged_at)`) menjaga kueri filter & analitik tetap cepat.
   - Indikator *Overdue* kampus dihitung atas laporan aktif (`now() > sla_due_at`), sedangkan *Tepat SLA* teknisi dihitung pada `submitted_at <= sla_due_at` agar tidak terimbas jeda verifikasi Admin.
4. **Responsif & Aksesibilitas:**
   - Antarmuka bekerja optimal pada viewport desktop (`1440px`) dan ponsel (`375px`), dengan target sentuh minimal `44px` pada kontrol lapangan Teknisi dan form Pelapor.
   - Kontras teks pada tabel, formulir, dan *badge* mengikuti standar WCAG AA di atas kartu putih berketajaman tinggi.

---

## 7. Ringkasan Model Data & Standar UI

### 7.1 Model Data (11 Tabel Relasional)
`users` · `buildings` · `rooms` · `damage_categories` · `facilities` · `daily_report_sequences` · `reports` · `report_logs` · `report_photos` · `report_watchers` · `notifications`.
*(Rincian tipe kolom, constraint, dan indeks lengkap tercantum pada Bagian 4 di [2026-12-09-ruangrawat-design.md](file:///c:/laragon/www/ruangrawat/docs/superpowers/specs/2026-12-09-ruangrawat-design.md).)*

### 7.2 Standar UI Glass Bento (`Dashboard-dribble.html`)
- **Tipografi:** Font `'Outfit', sans-serif` dengan `tabular-nums` pada angka metrik dan waktu.
- **Latar Shell:** Gradien radial-linear teal-slate (`#1d4955` → `#2b5c67` → `#79a3a1` → `#c4d8d6` → `#edf2f3` → `#f3f6f7`).
- **Navigasi:** Top Navigation Pill kaca di tengah header (dinamis per peran), menggantikan sidebar kiri prototipe lama.
- **Tiga Tier Permukaan:**
  1. *Tier 1 (Glass Chrome):* Top pill nav, search pill, bell notifikasi, dan 4 kartu KPI hero (`bg-white/[0.16] backdrop-blur-md border-white/[0.22]`).
  2. *Tier 2 (High-Contrast Operational Cards):* Kartu bento putih (`bg-white/[0.95] rounded-[22px]`) untuk grafik, daftar laporan, tabel triage, form input, dan timeline.
  3. *Tier 3 (Dark Spotlight Card):* Kartu sorotan gelap dengan pendar violet untuk metrik kritis/revisi Admin, pantauan progres tiket terkini Pelapor, dan tugas mendesak Teknisi.
