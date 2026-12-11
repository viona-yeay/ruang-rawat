# RuangRawat — Panduan Ringkas Identitas & Logo

## 1. Makna & Varian Logo
- **Ide Utama (*Sudut Rawat*)**: Sudut ruang isometrik `30°` (**Ruang**, Deep Architectural Slate `#183842`) yang bidang lantai serta dinding depannya mengunci menjadi tanda centang pemulihan tiga dimensi (**Rawat**, Luminous Campus Teal `#177E86`).
- **Varian Master (`docs/brand/masters/`)**:
  - **Utama (Horizontal Lockup)**: `ruangrawat-lockup-horizontal-color.svg` (latar terang) & `ruangrawat-lockup-horizontal-on-dark.svg` (latar gelap/teal).
  - **Bertumpuk (Stacked Lockup)**: `ruangrawat-lockup-stacked-color.svg` & `ruangrawat-lockup-stacked-on-dark.svg` (untuk kartu ID teknisi, sampul dokumen, papan tanda vertikal).
  - **Simbol Mandiri**: `ruangrawat-symbol-color.svg` (badge navigasi, stiker QR aset, avatar) & `ruangrawat-symbol-small.svg` (potongan khusus ukuran kecil ≤ `24 px` dengan celah negatif diperlebar ke `28 unit`).
  - **Wordmark Mandiri**: `ruangrawat-wordmark-color.svg` (seluruh huruf sudah dikonversi menjadi *vector path outlines* sehingga bebas ketergantungan font).
- **Paket Siap Pakai (`docs/brand/kit/`)**:
  - `symbol/` — versi 1 warna hitam (`#000000`), putih (`#FFFFFF`), monokrom teal (`#177E86`), monokrom slate (`#183842`), avatar persegi, favicon SVG, serta PNG transparan `512 px` & `1024 px`.
  - `horizontal/` — lockup horizontal 1 warna hitam, putih, monokrom, serta PNG `1200 px`.
  - `web/` & `public/` — `favicon.ico` (`16/32/48`), `favicon.svg`, `apple-touch-icon.png` (`180×180`), `icon-192.png`, `icon-512.png`, `maskable-512.png`, dan `site.webmanifest`.

---

## 2. Ruang Bebas (*Clear Space*)
Sisakan ruang kosong minimal **`1 × W`** di keempat sisi logo, di mana **`W`** adalah ketebalan dinding vertikal kiri pada simbol *Sudut Rawat* (`≈ 18%` dari tinggi simbol). Jangan menempatkan teks, garis batas, atau elemen UI lain di dalam zona ini.

---

## 3. Ukuran Minimum
| Varian | Layar Digital | Media Cetak |
| :--- | :--- | :--- |
| **Horizontal Lockup** | Lebar `110 px` | Lebar `28 mm` |
| **Stacked Lockup** | Lebar `84 px` | Lebar `22 mm` |
| **Simbol Mandiri** | `16 × 16 px` *(gunakan potongan `-small` / `favicon`)* | `6 × 6 mm` |

---

## 4. Palet Warna Resmi
| Peran Warna | Nama | HEX | RGB | CMYK (Cetak) | Pantone (Acuan) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Struktur Ruang (Utama 1)** | *Architectural Slate* | `#183842` | `24, 56, 66` | `82, 43, 38, 62` | PMS 3035 C |
| **Aksi Pemulihan (Utama 2)** | *Rawat Teal* | `#177E86` | `23, 126, 134` | `83, 24, 37, 12` | PMS 7712 C |
| **Aksen Latar Gelap** | *Luminous Mint* | `#5EEAD4` | `94, 234, 212` | `54, 0, 26, 0` | PMS 3375 C |
| **Permukaan Terang** | *Clean Mist* | `#F3F6F7` | `243, 246, 247` | `4, 1, 1, 0` | — |

**Pasangan latar yang disetujui:**
- **Latar putih / abu-abu terang (`#FFFFFF`, `#F3F6F7`)**: gunakan versi `*-color.svg` (`#183842` + `#177E86`).
- **Latar gelap / gradien shell RuangRawat (`#183842`, `#1D4955`)**: gunakan versi `*-on-dark.svg` (`#FFFFFF` + `#5EEAD4`, dengan penipisan optik `~2.5%` untuk mengimbangi efek *irradiation*) atau tempatkan simbol `*-color.svg` di dalam lingkaran badge putih bersih.
- **Cetak hitam-putih / stempel / laser**: gunakan `*-black.svg` atau `*-white.svg`.

---

## 5. Tipografi Pendamping
- **Keluarga Huruf**: **Outfit** (SIL Open Font License 1.1 — bebas penggunaan komersial & identitas).
- **Konstruksi Wordmark**: `"Ruang"` disusun dari *Outfit Medium (500)* dan `"Rawat"` dari *Outfit SemiBold (600)* dengan *optical tracking* `-0.016em` serta jeda optik `+0.022em` pada pertemuan `g` dan `R`, seluruhnya dikonversi ke *vector outlines*.
- **Tipografi Antarmuka**: `Outfit` (`300` Light untuk angka KPI besar, `400` Regular untuk teks isi, `500`/`600` untuk judul & label tombol, ditambah `tabular-nums` untuk kode tiket & SLA).

---

## 6. Larangan Penggunaan (*Don'ts*)
- Jangan menarik atau memipihkan proporsi logo secara tidak proporsional.
- Jangan memutar sudut isometrik `30°` simbol atau membalik urutannya.
- Jangan mengganti warna di luar palet resmi atau menaruh versi `#183842` langsung di atas latar gelap tanpa badge putih / varian `on-dark`.
- Jangan menambahkan efek *drop shadow*, *outer glow*, atau garis tepi (*stroke*) pada simbol.
- Jangan mengetik ulang wordmark `RuangRawat` dengan font standar jika berkas master SVG tersedia.
