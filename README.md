# TRIAGE — PWA Saringan Pintu Masuk

**T**ool for **R**egulatory **I**dentification and **A**ssessment of **G**oods at **E**ntry
Seksyen Penguatkuasaan Farmasi Bahagian Miri, Cawangan Penguatkuasaan Farmasi, JKN Sarawak.

Pegawai muat naik gambar produk dan label parcel. TRIAGE (Gemini) membaca label dan mencadangkan **TAHAN / KUIRI / RUJUK NPRA / LEPAS** berdasarkan:
- GP Saringan Pengimportan di Pintu Masuk Kastam K-GU-04/2 (2026)
- DRGD Appendix 1 (FDI) dan Negative List FDI
- Respon pengkelasan NPRA
- Sejarah produk pernah ditahan di pintu masuk Sarawak (eDPF) dan produk yang disampel

Keputusan muktamad dibuat oleh pegawai. Pengkelasan rasmi kekal di bawah NPRA.

## Seni bina

| Bahagian | Lokasi | Kandungan |
|---|---|---|
| Antara muka (PWA) | Repo ini → GitHub Pages | Kod sahaja. **Tiada data dalam repo.** |
| Backend | Google Apps Script (akaun Google kerajaan) | `apps-script/Code.gs` (dalam repo) + `Rujukan.gs` (data rujukan TERHAD, **tidak** dalam repo) |
| Data | Google Sheet (Drive kerajaan) | Produk ditahan, produk disampel, log saringan |

Semua data hanya dihantar selepas pegawai log masuk dengan akaun yang dibenarkan. Gambar dihantar ke Gemini untuk dianalisis dan **tidak disimpan**. Data penerima parcel hanya dipaparkan dan tidak disimpan.

---

## Pemasangan (sekali sahaja)

### Langkah 1 — Cipta Google Sheet dan Apps Script
1. Log masuk Google dengan **akaun kerajaan**. Buka https://sheets.new — Sheet kosong baharu dibuka.
2. Namakan Sheet itu, contoh **TRIAGE Database** (klik "Untitled spreadsheet" di kiri atas).
3. Menu **Extensions → Apps Script**. Tab baharu dibuka dengan fail `Code.gs` yang mengandungi `function myFunction() {}`.
4. Dalam `Code.gs`, **padam semua kod** (Ctrl+A, Delete).
5. Buka fail `apps-script/Code.gs` dalam repo ini (GitHub → klik fail → butang **Copy raw file**). **Tampal** ke Apps Script.
6. Tekan ikon **Simpan** (disket) atau Ctrl+S.
6a. Di menu kiri, sebelah **Files**, tekan **+ → Script**, namakan **`Rujukan`** (jadi `Rujukan.gs`). Padam kod contoh di dalamnya, dan **tampal kandungan fail `Rujukan.gs`** yang diberi berasingan (fail ini mengandungi data rujukan TERHAD dan **tidak** disimpan dalam GitHub). Simpan.
7. Di bar atas, dropdown fungsi (sebelah butang ▶ Run): pilih **`setupSheets`**, kemudian tekan **▶ Run**.
8. Kali pertama, Google minta kebenaran: **Review permissions** → pilih akaun anda → jika keluar "Google hasn't verified this app", tekan **Advanced → Go to (nama projek) (unsafe)** → **Allow**. (Ini skrip anda sendiri.)
9. Lihat **Execution log** di bawah. Ia sepatutnya menunjukkan `Siap. Helaian: ... Produk, Sampel, LogSaringan, Meta`. Kembali ke tab Sheet — helaian-helaian itu sudah dicipta.

### Langkah 2 — Dapatkan Gemini API key
1. Buka https://aistudio.google.com/apikey dengan akaun Google yang sama.
2. Tekan **Create API key** → salin key itu (jangan kongsi dengan sesiapa).

### Langkah 3 — Cipta OAuth Client ID (untuk butang log masuk Google)
1. Buka https://console.cloud.google.com/ → pilih atau cipta projek (contoh "TRIAGE").
2. **APIs & Services → OAuth consent screen**: pilih **Internal** jika ada (akaun Workspace), isi nama app "TRIAGE" dan e-mel sokongan → Save.
3. **APIs & Services → Credentials → Create credentials → OAuth client ID**.
4. Application type: **Web application**. Nama: TRIAGE.
5. **Authorized JavaScript origins**: tambah `https://spfmiri.github.io`
6. Tekan **Create** → salin **Client ID** (berakhir dengan `.apps.googleusercontent.com`).

### Langkah 4 — Tetapkan Script Properties
1. Kembali ke Apps Script → ikon ⚙️ **Project Settings** (menu kiri).
2. Skrol ke **Script Properties** → **Add script property**, tambah satu per satu:

| Property | Nilai |
|---|---|
| `GEMINI_API_KEY` | key dari Langkah 2 |
| `GEMINI_MODEL` | `gemini-3.6-flash` |
| `GEMINI_FALLBACK_MODEL` | `gemini-3.5-flash` (dipakai bila model utama sibuk; jalankan `testModels` untuk semak model yang berfungsi) |
| `GOOGLE_CLIENT_ID` | Client ID dari Langkah 3 |
| `ALLOWED_DOMAINS` | `moh.gov.my` |
| `ALLOWED_EMAILS` | (pilihan) e-mel lain yang dibenarkan, dipisah koma |
| `ADMIN_EMAILS` | e-mel admin (boleh kemas kini data), contoh `m.zhariff@moh.gov.my` |

3. Tekan **Save script properties**.
4. Kembali ke **Editor** (ikon `< >`), pilih fungsi **`testGemini`** dalam dropdown → **▶ Run**. Execution log sepatutnya menunjukkan `200` dan perkataan `OK`. Jika ralat 400/403, semak API key atau nama model.

### Langkah 5 — Deploy backend sebagai Web app
1. Butang biru **Deploy → New deployment**.
2. Ikon ⚙️ sebelah "Select type" → **Web app**.
3. Description: `TRIAGE v1`. **Execute as: Me**. **Who has access: Anyone**.
   (Perlu "Anyone" supaya PWA boleh memanggilnya; keselamatan dikawal oleh semakan log masuk Google dalam kod — hanya akaun dalam `ALLOWED_DOMAINS`/`ALLOWED_EMAILS` boleh guna.)
4. **Deploy** → salin **Web app URL** (berakhir dengan `/exec`).
5. Setiap kali `Code.gs` dikemas kini: **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy** (URL kekal sama).

### Langkah 6 — Isi `config.js` dan aktifkan GitHub Pages
1. Dalam repo ini, edit `config.js`: tampal **Web app URL** (Langkah 5) dan **Client ID** (Langkah 3) → Commit.
2. Repo → **Settings → Pages** → Source: **Deploy from a branch** → Branch: `main`, folder `/ (root)` → Save.
3. Selepas 1–2 minit, app tersedia di **https://spfmiri.github.io/triage/**

### Langkah 7 — Muat naik data awal
1. Buka app, log masuk dengan e-mel admin. Tab **Admin** akan muncul.
2. **Produk pernah ditahan → Pilih fail** → pilih `TRIAGE_Database_Produk_Lengkap.csv`.
3. **Produk disampel → Pilih fail** → pilih fail yang sama (`TRIAGE_Database_Produk_Lengkap.csv`) atau fail Daftar Sampel (.xlsx).

### Langkah 8 — Pasang di telefon
- **Android (Chrome):** buka URL app → menu ⋮ → **Install app / Add to Home screen**.
- **iPhone (Safari):** buka URL app → butang Share → **Add to Home Screen**.

---

## Kemas kini mingguan (admin)
- **Produk ditahan:** eDPF → Pintu Masuk → Pos / Kurier (dan Kargo) → Daftar Tahanan / Rampasan → tapis tempoh minggu itu → eksport **CSV** → TRIAGE tab Admin → Produk pernah ditahan → pilih fail. Rekod baharu ditambah; rekod sama diabaikan. Nama dan alamat pengimport dalam CSV **tidak dihantar** ke backend.
- **Sampel:** muat naik fail Daftar Sampel (.xlsx) terkini. Keputusan makmal baharu menggantikan rekod lama ikut no. sampel.

## Fungsi luar talian
- Semakan produk (tab **Semak produk**) dan tab **Rujukan** berfungsi tanpa internet selepas data dimuat sekali.
- Gambar yang diambil semasa luar talian disimpan dalam baris gilir dan dianalisis secara automatik bila kembali dalam talian (perlu log masuk yang masih sah). Gambar dipadam selepas analisis.

## Had yang perlu diketahui
- Peraturan K2 (racun melalui pos tidak lebih kerap sekali sebulan) tidak disemak automatik kerana PWA tidak menyimpan sejarah pengimport — app memberi peringatan untuk semak eDPF.
- Padanan produk berdasarkan perkataan dalam nama; varian jenama yang sama juga sepadan.
- Sahkan dengan pegawai ICT KKM: penggunaan Gemini API untuk gambar label parcel (mengandungi nama/alamat penerima), dan akses domain.

## Struktur fail
```
index.html            Antara muka
styles.css, pwa.css   Gaya
app.js                Logik app (log masuk, analisis, padanan, offline)
config.js             URL backend dan Client ID (isi sendiri)
sw.js                 Service worker (cache luar talian)
manifest.webmanifest  Maklumat PWA
icons/                Ikon app
apps-script/Code.gs   Backend Google Apps Script
```
