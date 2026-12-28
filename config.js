/* =====================================================================
   Pipeline Sales — University Sector
   FILE KONFIGURASI — edit hanya file ini untuk menyesuaikan aplikasi.
   ===================================================================== */

const CONFIG = {

  /* 1) URL Google Apps Script Web App (diakhiri /exec)
     Contoh: "https://script.google.com/macros/s/AKfy.../exec"
     Kosongkan ("") untuk menjalankan DEMO MODE (data contoh, tanpa backend). */
  SCRIPT_URL: "",

  /* 2) Google OAuth Client ID (untuk Google Sign-In @jatis.com)
     Kosongkan ("") untuk DEMO MODE (login tanpa Google).
     Cara membuatnya ada di README.md. */
  GOOGLE_CLIENT_ID: "",

  /* 3) Domain email yang diizinkan login */
  DOMAIN: "jatis.com",

  /* 4) Opsi dropdown — ganti sesuai tim / kebutuhan.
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

  /* 5) Daftar Stage (ubah hanya jika memang perlu) */
  STAGES: ["Pitching", "Meeting", "Nego", "Agreement", "Live"],
};
