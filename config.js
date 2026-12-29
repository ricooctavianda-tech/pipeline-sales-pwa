/* =====================================================================
   Pipeline Sales — University Sector
   FILE KONFIGURASI — edit hanya file ini untuk menyesuaikan aplikasi.
   ===================================================================== */

const CONFIG = {

  /* URL Google Apps Script Web App (diakhiri /exec).
     Berfungsi SEKALIGUS sebagai:
       - backend data (baca/tambah/update baris di Google Sheet), dan
       - lapisan login (Google menangani sign-in + gate domain @jatis.com).
     Kosongkan ("") untuk menjalankan DEMO MODE (data contoh, tanpa backend). */
  SCRIPT_URL: "https://script.google.com/a/macros/jatis.com/s/AKfycbyCrx6LqV1-86H67P2WnkFb9iKfKV4ExzCxCfHg3P1CC7vi-2p99QQ-VwP0jQuS19zYqg/exec",

  /* Domain email yang diizinkan login (harus @jatis.com) */
  DOMAIN: "jatis.com",

  /* Opsi dropdown — ganti sesuai tim / kebutuhan.
     Nama BD : Sales Business Development
     Nama GH : Group Head
     Nama VP : Vice President / Sales VP                        */
  BD_OPTIONS: [
    "Rico Dwi Octavianda",
    "Budi Santoso",
    "Siti Rahayu",
    "Andi Pratama",
  ],

  GH_OPTIONS: [
    "Rico",
    "Adi Nugroho",
    "Rina Kartika",
  ],

  VP_OPTIONS: [
    "Odi",
    "Hendra Wijaya",
    "Maya Sari",
  ],

  PARTNER_OPTIONS: [
    "Jatis Internal",
    "PT. Mitra Edukasi",
    "Partner LMS",
    "Vendor Konten",
  ],

  /* Saran autocomplete untuk "Nama Universitas" (tetap bisa diketik bebas) */
  UNIVERSITAS_OPTIONS: [
    "Universitas Indonesia",
    "Universitas Gadjah Mada",
    "Institut Teknologi Bandung",
    "Universitas Airlangga",
    "Universitas Brawijaya",
    "Universitas Diponegoro",
    "Universitas Padjadjaran",
    "Institut Teknologi Sepuluh Nopember",
    "Universitas Sebelas Maret",
    "IPB University",
    "Universitas Bina Nusantara",
    "Universitas Telkom",
    "Universitas Gunadarma",
    "Universitas Andalas",
    "Universitas Hasanuddin",
    "Universitas Trisakti",
    "Universitas Atma Jaya",
    "Universitas Parahyangan",
    "Universitas Udayana",
    "Universitas Sumatera Utara",
  ],

  /* Daftar Stage (ubah hanya jika memang perlu) */
  STAGES: ["Pitching", "Meeting", "Nego", "Agreement", "Live"],
};
