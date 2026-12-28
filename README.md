# Pipeline Sales — University Sector (PWA)

Aplikasi web **PWA mobile-first** untuk update pipeline sales sektor universitas, dengan backend **Google Spreadsheet** via **Google Apps Script Web App**. Bisa di-install di HP (Android/iOS), mendukung offline caching dasar, dan login wajib dengan akun Google **`@jatis.com`**.

---

## 1. Struktur folder

```
pipeline-sales-pwa/
├── index.html          # UI single-page (login + dashboard + form + modal edit)
├── config.js           # ⭐ SEMUA konfigurasi (URL backend, Client ID, opsi dropdown)
├── app.js              # Logika aplikasi (auth, fetch API, render, form)
├── styles.css          # Styling mobile-first (ganti warna di :root)
├── manifest.json       # Konfigurasi PWA (install ke homescreen)
├── sw.js               # Service worker (offline caching dasar)
├── Code.gs             # Backend Google Apps Script (tempel ke script.google.com)
├── icons/
│   ├── icon-192.png
│   ├── icon-512.png
│   ├── icon-512-maskable.png
│   ├── icon-180.png    # apple-touch-icon
│   └── icon.svg
└── README.md           # Panduan ini
```

**Mode demo:** saat `SCRIPT_URL` dan `GOOGLE_CLIENT_ID` masih kosong di `config.js`, aplikasi berjalan dalam *demo mode* — data contoh tersimpan di `localStorage`, jadi seluruh alur (tambah/edit/cari/filter) bisa dicoba tanpa backend. Cocok untuk preview sebelum deploy.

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

## 3. Deploy Google Apps Script (backend)

1. Buka <https://script.google.com> → **New project**.
2. Hapus isi `Code.gs` bawaan, lalu **tempel seluruh isi `Code.gs`** dari project ini.
3. (Opsional) Sesuaikan `SHEET_NAME` (nama tab) dan `DOMAIN` di bagian atas skrip.
4. Buka Spreadsheet tujuan, lalu dari editor Apps Script klik ikon **+ Library / folder** → pilih Spreadsheet yang diinginkan (skrip memakai `SpreadsheetApp.getActiveSpreadsheet()`).
5. Klik **Deploy → New deployment → Web app**:
   - **Description**: bebas (mis. `Pipeline Sales API`).
   - **Execute as**: `Me (email Anda @jatis.com)`.
   - **Who has access**: `Anyone within jatis.com` ← ini kunci keamanan sisi server.
6. Klik **Deploy** → authorize → salin **Web app URL** (berakhiran `/exec`).
7. Tempel URL itu ke `SCRIPT_URL` di `config.js`.

> **Catatan CORS:** Web App Apps Script otomatis membalas header `Access-Control-Allow-Origin`. Frontend mengirim POST dengan `Content-Type: text/plain` (bukan `application/json`) supaya tidak memicu preflight `OPTIONS` yang tidak didukung Apps Script — sudah ditangani di `app.js`.

> **Tes cepat:** buka `…/exec?action=meta` di browser. Jika muncul `{"ok":true,...}` berarti deploy sukses; jika minta login Google, itu normal (gate domain).

**API contract:**

| Metode | Action | Fungsi |
|--------|--------|--------|
| `GET` `?action=list` | list | Ambil semua baris → `{ok, headers, rows, count}` |
| `GET` `?action=meta` | meta | Cek koneksi → `{ok, domain, headers}` |
| `POST` body `{action:"add", values:{...}}` | add | Tambah baris baru (+ ID, Created/Updated At, Updated By) |
| `POST` body `{action:"update", id, values:{...}}` | update | Update baris berdasarkan ID (perbarui Updated At/By) |
| `POST` body `{action:"delete", id}` | delete | Hapus baris berdasarkan ID |

---

## 4. Setting Google OAuth Client ID (`@jatis.com`)

1. Buka <https://console.cloud.google.com/apis/credentials>.
2. Buat/piilh project → **Create credentials → OAuth client ID → Web application**.
3. Di **Authorized JavaScript origins**, tambahkan origin tempat PWA di-hosting, mis.:
   - GitHub Pages: `https://<username>.github.io`
   - Netlify: `https://<nama-app>.netlify.app`
   - Vercel: `https://<nama-app>.vercel.app`
   - Lokal (testing): `http://localhost:8765` dan `http://localhost`
4. Tambahkan juga origin ini ke **Authorized redirect URIs** (untuk Google Identity Services, biasanya cukup origin + `/`).
5. Klik **Create** → salin **Client ID** (format `….apps.googleusercontent.com`).
6. Tempel ke `GOOGLE_CLIENT_ID` di `config.js`.
7. **OAuth consent screen**: pilih *Internal* (hanya untuk pengguna dalam organisasi Jatis) jika memungkinkan, dan pastikan scope `email`, `profile`, `openid` diizinkan.

**Validasi domain** dilakukan dua lapis:
- **Client**: `app.js` mendekode JWT kredensial dan menolak email yang tidak berakhiran `@jatis.com` (pesan error jelas).
- **Server**: deployment gate *"Anyone within jatis.com"* + validasi `Session.getActiveUser()` di `Code.gs`.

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
- Service worker hanya aktif di origin HTTPS (atau `localhost`), sehingga offline caching baru berfungsi setelah di-host, bukan saat dibuka via `file://`.
