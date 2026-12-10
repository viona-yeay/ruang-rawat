# RuangRawat — Campus Facility Care & Reporting

Aplikasi pelaporan dan pemeliharaan fasilitas lingkungan kampus secara _real-time_ untuk **3 peran** (**Pelapor**, **Admin Sarpras**, dan **Teknisi**) berbasis **Laravel 13**, **Inertia.js v3**, **React 19 (TypeScript)**, **Tailwind CSS v4**, dan **Laravel Reverb**.

---

## Fitur Utama

- **Pelapor (`/dashboard`, `/reports`, `/reports/create`, `/facilities`):**
    - Pindai QR Code aset fasilitas kampus (`/qr/{qr_token}` atau kamera browser di `/facilities`) untuk auto-fill aset yang rusak.
    - Unggah hingga 3 foto kerusakan awal (`before`), deteksi laporan duplikat tanpa membocorkan PII pelapor awal, serta tombol **Ikuti Laporan Ini** (`report_watchers`).
    - Batalkan laporan berstatus `Menunggu`, pantau progres + nama teknisi tertugas secara _real-time_ via WebSocket Reverb, dan beri rating 1–5 bintang + ulasan setelah laporan berstatus `Selesai`.
- **Admin Sarpras (`/dashboard`, `/reports`, `/admin/*`):**
    - Dashboard Bento analitik (4 Glass KPI Cards, Lollipop Chart `Hari | Minggu | Bulan`, Radial Gauge penyelesaian & SLA, Dark Spotlight kapasitas 4 slot/teknisi, distribusi status, arus laporan).
    - Triage laporan masuk: filter multi-kriteria (termasuk _Lewat SLA_, _Menunggu Konfirmasi_, _Temuan Invalid_), penugasan/pengalihan teknisi sesuai spesialisasi & beban tugas, ubah prioritas (rekalibrasi SLA dari waktu terkini), perbandingan foto _Before vs After_, konfirmasi selesai / minta perbaikan ulang, dan tindak lanjut temuan invalid dari teknisi.
    - Kelola Master Data (Gedung, Ruangan, Kategori Kerusakan, Fasilitas + cetak label QR A4, Teknisi, Pengguna) dan **ekspor laporan multi-format** (`CSV`, `Excel .xlsx`, `PDF`) mengikuti filter aktif.
- **Teknisi (`/dashboard`, `/technician/tasks`, `/technician/history`):**
    - Antrean tugas mobile-first terurut prioritas tertinggi & tenggat SLA terdekat.
    - Aksi lapangan cepat: _Mulai Perbaikan_, _Tandai Tertunda_, _Lanjutkan Perbaikan_, _Laporkan Tidak Valid / Duplikat_ (+ 0–3 foto inspeksi), serta _Ajukan Selesai_ (wajib 1–3 foto bukti selesai via kamera/galeri + catatan tindakan).
    - Riwayat penyelesaian beserta metrik ketepatan SLA (`submitted_at <= sla_due_at`) dan rating pelapor.
- **Notifikasi Real-Time & Persisten (`/notifications`):**
    - Popover notifikasi di lonceng topbar, toast langsung saat ada perubahan status/penugasan, serta pusat notifikasi untuk riwayat saat _offline_.

---

## Persiapan & Menjalankan Secara Lokal (Laragon + MySQL)

1. **Instal dependensi PHP & Node.js:**
    ```bash
    composer install
    npm.cmd install
    ```
2. **Konfigurasi environment:**
    ```bash
    copy .env.example .env
    php artisan key:generate
    ```
    Pastikan database MySQL lokal di Laragon aktif dan cocok dengan konfigurasi di `.env`:
    ```env
    DB_CONNECTION=mysql
    DB_HOST=127.0.0.1
    DB_PORT=3306
    DB_DATABASE=ruangrawat
    DB_USERNAME=root
    DB_PASSWORD=
    ```
3. **Jalankan migrasi, seeder demo, dan tautan storage foto:**
    ```bash
    php artisan migrate --seed
    php artisan storage:link
    ```
4. **Jalankan server pengembangan lengkap (Laravel + Reverb WebSocket + Queue + Vite):**
    ```bash
    composer run dev
    ```
    Atau kompilasi aset produksi dengan:
    ```bash
    npm.cmd run build
    ```

### Akun Demo (`CampusDemoSeeder`, password: `password`)

| Peran             | Email                     | Keterangan                                           |
| :---------------- | :------------------------ | :--------------------------------------------------- |
| **Admin Sarpras** | `admin@ruangrawat.test`   | Triage, penugasan, master data, verifikasi, & ekspor |
| **Pelapor**       | `pelapor@ruangrawat.test` | Andi Saputra (Mahasiswa)                             |
| **Pelapor**       | `siti@ruangrawat.test`    | Siti Rahma                                           |
| **Teknisi**       | `budi@ruangrawat.test`    | Budi Santoso (`Elektronik & Vending Machine`)        |
| **Teknisi**       | `andi@ruangrawat.test`    | Andi Pratama (`Pendingin & AC`)                      |
| **Teknisi**       | `rudi@ruangrawat.test`    | Rudi Hartono (`Jaringan & Wi-Fi`)                    |
| **Teknisi**       | `dimas@ruangrawat.test`   | Dimas Saputra (`Umum`)                               |

---

## Migrasi ke TiDB Cloud / TiDB Self-Hosted

Seluruh 11 tabel inti RuangRawat dirancang portabel untuk MySQL dan TiDB (`InnoDB`, `utf8mb4_unicode_ci`, _explicit primary key_, kolom status/peran berbasis `VARCHAR` + PHP Backed Enums tanpa `ENUM(...)` DDL, tanpa trigger/stored procedure, dan penomoran tiket atomik memakai tabel `daily_report_sequences` dengan `lockForUpdate()`).

Untuk mengarah ke instance **TiDB** (mis. TiDB Cloud Serverless/Dedicated port `4000`):

```env
DB_CONNECTION=mysql
DB_HOST=<cluster-host>.tidbcloud.com
DB_PORT=4000
DB_DATABASE=ruangrawat
DB_USERNAME=<user>
DB_PASSWORD=<password>
MYSQL_ATTR_SSL_CA=/path/to/isrgrootx1.pem
```

Lalu jalankan pada target TiDB:

```bash
php artisan migrate --seed --force
```

---

## Verifikasi Kualitas & Build

```bash
composer lint:check
composer types:check
npm.cmd run check
npm.cmd run types:check
npm.cmd run build
php artisan test
```
