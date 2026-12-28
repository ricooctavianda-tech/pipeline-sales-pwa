# Pipeline Sales — University Sector (PWA)

Aplikasi web **PWA mobile-first** untuk update pipeline sales sektor universitas, dengan backend **Google Spreadsheet** via **Google Apps Script Web App**. Bisa di-install di HP (Android/iOS), mendukung offline caching dasar, dan login wajib dengan akun Google **`@jatis.com`** — **tanpa perlu Google Cloud Console**.

---

## 1. Struktur folder

```
pipeline-sales-pwa/
├── index.html          # UI single-page (login + dashboard + form + modal edit)
├── config.js           # ⭐ SEMUA konfigurasi (URL backend + opsi dropdown)
├── app.js              # Logika aplikasi (auth, fetch API, render, form)
├── styles.css          # Styling mobile-first (ganti warna di :root)
├── manifest.json       # Konfigurasi PWA (install ke homescreen)
├── sw.js               # Service worker (offline caching dasar)
├── Code.gs             # Backend + login Google Apps Script (tempel ke script.google.com)
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-512-maskable.png
│   ├── icon-180.png    # apple-touch-icon
│   └── icon.svg
└── README.md           # Panduan ini
```

**Mode demo:** saat `SCRIPT_URL` masih kosong di `config.js`, aplikasi berjalan dalam *demo mode* — data contoh tersimpan di `localStorage`, jadi seluruh alur (tambah/edit/cari/filter) bisa dicoba tanpa backend. Cocok untuk preview sebelum deploy.

---

## 2. Struktur data & header Spreadsheet

Header **baris pertama** pada tab `Pipeline` (atau nama tab sesuai `SHEET_NAME` di `Code.gs`). `Code.gs` otomatis menulis header ini jika baris 1 kosong, jadi Anda tidak wajib mengetik manual — tapi untuk sheet yang sudah ada, sesuaikan urutannya:

| # | Kolom | Keterangan |
|---|-------|-----------|
| A | `ID` | System-generated (UUID) |
| B | `Nama BD` | Dropdown, **wajib** |
| C | `Nama GH` | Dropdown |
| D | `Nama VP` | Dropdown |
| E | `Nama Universitas` | Combobox/autocomplete, **wajib** |
| F | `Stage` | `Pitching` / `Meeting` / `Nego` / `Agreement` / `Live`, **wajib** |
| G | `Mitra` | Dropdown |
| H | `Go to Market` | Textarea |
| I | `Client PIC` | Free text |
| J | `Target Peserta` | Free text |
| K | `Last Update` | Textarea |
| L | `Next Step` | Textarea |
| M | `Notes` | Textarea |
| N | `Created At` | System-generated (tanggal & jam input) |
| O | `Updated At` | System-generated (tanggal & jam terakhir diubah) |
| P | `Updated By` | System-generated (email `@jatis.com` yang login) |

**Update** selalu meng-update baris yang sama berdasarkan `ID` (tidak membuat baris baru).

---

## 3. Deploy Google Apps Script (backend + login)

1. Siapkan **Google Spreadsheet** yang akan jadi database (buat baru lewat <https://sheets.new>, atau pakai yang sudah ada khusus untuk aplikasi ini).
2. Rename tab pertama menjadi `Pipeline` (atau sesuaikan konstanta `SHEET_NAME` di skrip).
3. Dari spreadsheet, buka menu **Extensions → Apps Script** → hapus isi default → **tempel seluruh isi `Code.gs`** dari project ini.
   > Penting: skrip harus dibuat **dari spreadsheet** (container-bound) supaya `SpreadsheetApp.getActiveSpreadsheet()` mengarah ke sheet yang benar. Jangan buat lewat `script.google.com` (standalone) — di sana `getActiveSpreadsheet()` akan kosong.
4. (Opsional) Cek `SHEET_NAME` (nama tab) dan `DOMAIN` di bagian atas skrip.
5. **Bagikan (Share) spreadsheet** dengan akses **Edit** ke semua anggota tim yang akan memakai aplikasi.
6. Klik **Deploy → New deployment → Web app**:
   - **Description**: bebas (mis. `Pipeline Sales API`).
   - **Execute as**: `User accessing the web app` ← supaya `Session.getActiveUser()` mengembalikan email asli user (dipakai untuk `Updated By` + validasi domain).
   - **Who has access**: `Anyone within jatis.com` ← ini kunci login + keamanan sisi server.
7. Klik **Deploy** → authorize → salin **Web app URL** (berakhiran `/exec`).
8. Tempel URL itu ke `SCRIPT_URL` di `config.js`.

> **Login tanpa Google Cloud:** login ditangani oleh Apps Script sendiri. Saat user belum sign-in, Google memaksa sign-in; gate *"Anyone within jatis.com"* membatasi hanya akun `@jatis.com`. Tidak perlu OAuth Client ID di Google Cloud Console.

> **Catatan CORS:** Web App Apps Script otomatis membalas header `Access-Control-Allow-Origin`. Frontend mengirim POST dengan `Content-Type: text/plain` (bukan `application/json`) supaya tidak memicu preflight `OPTIONS` yang tidak didukung Apps Script — sudah ditangani di `app.js`.

> **Tes cepat:** buka `…/exec?action=meta` di browser. Jika muncul `{"ok":true,...}` berarti deploy sukses; jika minta login Google, itu normal (gate domain).

**API contract:**

| Metode | Action | Fungsi |
|--------|--------|--------|
| `GET` `?action=list` | list | Ambil semua baris → `{ok, headers, rows, count}` |
| `GET` `?action=meta` | meta | Cek koneksi → `{ok, domain, headers}` |
| `GET` `?action=me` | me | Info user yang login → `{ok, email, name}` |
| `GET` `?action=login` | login | Halaman login (Google sign-in + gate domain) |
| `POST` body `{action:"add", values:{...}}` | add | Tambah baris baru (+ ID, Created/Updated At, Updated By) |
| `POST` body `{action:"update", id, values:{...}}` | update | Update baris berdasarkan ID (perbarui Updated At/By) |
| `POST` body `{action:"delete", id}` | delete | Hapus baris berdasarkan ID |

---

## 4. Cara kerja login (`@jatis.com`)

1. Saat aplikasi dibuka, `app.js` memanggil `?action=me`.
2. Jika sudah login (akun `@jatis.com`), Apps Script mengembalikan email → aplikasi langsung masuk.
3. Jika belum, muncul tombol **"Masuk dengan akun @jatis.com"**. Tombol ini membuka `?action=login` di tab baru:
   - Google memaksa sign-in (kalau belum login).
   - Gate deployment memastikan hanya akun `@jatis.com` yang lolos.
   - Halaman menunjukkan *"Login berhasil — tutup tab ini"*.
4. User menutup tab, kembali ke aplikasi → aplikasi otomatis mendeteksi login (via event *focus* + cek ulang `?action=me`).

**Validasi domain dua lapis:**
- **Server**: deployment gate *"Anyone within jatis.com"* + `Session.getActiveUser()` di `Code.gs`.
- **Client**: `app.js` menolak email yang tidak berakhiran `@jatis.com`.

---

## 5. Deploy PWA

### Opsi A — GitHub Pages (gratis, tanpa build)
1. Push isi folder ke repo GitHub (file statis, tidak perlu build step).
2. Repo → **Settings → Pages → Source: Deploy from a branch → pilih `main` / root**.
3. Tunggu beberapa menit → akses `https://<username>.github.io/<repo>/`.
4. Pastikan `start_url` dan scope `./` di `manifest.json` cocok dengan sub-path (sudah `./`, aman untuk sub-path).

### Opsi B — Netlify (drag & drop)
1. Buka <https://app.netlify.com/drop>.
2. Seret folder `pipeline-sales-pwa` → otomatis ter-deploy dengan HTTPS.

### Opsi C — Vercel
1. `npm i -g vercel` → `vercel` di dalam folder → `vercel --prod`.

Setelah ter-deploy:
- Buka situs di HP → browser akan menawarkan **"Add to Home Screen"** (Android) / **Share → Add to Home Screen** (iOS).
- Karena ada `manifest.json` + `sw.js` + ikon, aplikasi ter-install sebagai PWA standalone dengan offline caching dasar.

---

## 6. Mengubah opsi dropdown

Semua opsi ada di `config.js` (ganti tanpa menyentuh kode lain):
- `BD_OPTIONS` — daftar Nama BD
- `GH_OPTIONS` — daftar Nama GH
- `VP_OPTIONS` — daftar Nama VP
- `PARTNER_OPTIONS` — daftar Mitra
- `UNIVERSITAS_OPTIONS` — saran autocomplete Nama Universitas
- `STAGES` — daftar stage (default sudah sesuai spek)

Warna utama UI bisa diganti lewat variabel `:root` di `styles.css` (mis. `--primary`).

---

## 7. Catatan keamanan

- Jangan pernah deploy dengan **Who has access: Anyone** — selalu `Anyone within jatis.com`.
- `SCRIPT_URL` di `config.js` adalah endpoint publik; keamanan sesungguhnya ada di gate deployment + validasi domain Apps Script.
- **"Execute as: User accessing the web app"** berarti skrip berjalan dengan hak user → bagikan spreadsheet (Edit) hanya ke anggota tim, dan user perlu authorize sekali saat pertama membuka endpoint.
- Service worker hanya aktif di origin HTTPS (atau `localhost`), sehingga offline caching baru berfungsi setelah di-host, bukan saat dibuka via `file://`.
