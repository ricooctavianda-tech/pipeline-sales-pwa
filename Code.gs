/* =====================================================================
   Pipeline Sales — University Sector
   Google Apps Script backend (Web App)

   PENTING — DEPLOY SEBAGAI:
      Execute as     : "User accessing the web app"
      Who has access : "Anyone within jatis.com"

   Kenapa "User accessing the web app"? Supaya Session.getActiveUser()
   mengembalikan email ASLI user yang login (untuk kolom "Updated By" +
   validasi domain). Konsekuensinya: skrip berjalan dengan hak user,
   jadi **bagikan (share) spreadsheet dengan akses Edit ke tim** yang
   akan memakai aplikasi.

   CARA DEPLOY (ringkas — lengkap di README.md):
   1. Buka spreadsheet → menu Extensions → Apps Script → tempel file ini.
      (WAJIB dibuat DARI spreadsheet / container-bound, bukan lewat
       script.google.com, supaya getActiveSpreadsheet() mengarah benar.)
   2. (Opsional) Sesuaikan SHEET_NAME dan DOMAIN di bawah.
   3. Deploy → New deployment → Web app (set sesuai "PENTING" di atas).
   4. Salin URL Web App (…/exec) ke CONFIG.SCRIPT_URL di config.js.

   LOGIN & DOMAIN:
   - Login = Google Sign-In yang ditangani Apps Script sendiri (BUKAN
     Google Cloud OAuth Client). Saat user membuka ?action=login dan
     belum sign-in, Google memaksa sign-in; deployment gate membatasi
     hanya akun @jatis.com.
   - Endpoint ?action=me mengembalikan email user (untuk frontend
     menentukan status login).

   CATATAN CORS & LOGIN CROSS-ORIGIN:
   Frontend memanggil endpoint lewat JSONP (tag <script> + param `callback`)
   supaya cookie login Google ikut terkirim. fetch() cross-origin TIDAK
   mengirim cookie, sehingga tidak bisa membaca sesi login pengguna.
   Karena itu SEMUA action (list/meta/me/add/update/delete) dilayani lewat
   GET + JSONP; doPost tetap ada sebagai cadangan.
   ===================================================================== */

var SHEET_NAME = "Pipeline";   // nama tab di spreadsheet
var DOMAIN     = "jatis.com";  // domain email yang diizinkan

var HEADERS = [
  "ID", "Nama BD", "Nama GH", "Nama VP", "Nama Universitas", "Stage",
  "Mitra", "Go to Market", "Client PIC", "Target Peserta", "Last Update",
  "Next Step", "Notes", "Created At", "Updated At", "Updated By"
];

/* Kolom yang boleh ditulis dari form (sisanya system-generated) */
var EDITABLE_FIELDS = [
  "Nama BD", "Nama GH", "Nama VP", "Nama Universitas", "Stage", "Mitra",
  "Go to Market", "Client PIC", "Target Peserta", "Last Update", "Next Step", "Notes"
];

/* ----------------------- entry point GET ----------------------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var action = p.action || "list";
  if (action === "login") return loginPage(p.redirect);
  var callback = p.callback || p.prefix || "";
  var result;
  try {
    if (action === "list") {
      result = listRows();
    } else if (action === "meta") {
      result = { ok: true, domain: DOMAIN, headers: HEADERS };
    } else if (action === "me") {
      result = me();
    } else if (action === "add" || action === "update" || action === "delete") {
      var body = parsePayload(p);
      var user = resolveUser(body, getSessionUser());
      if (action === "add") result = addRow(body.values || {}, user);
      else if (action === "update") result = updateRow(body, user);
      else result = deleteRow(body, user);
    } else {
      result = { ok: false, error: "Action tidak dikenal: " + action };
    }
  } catch (err) {
    result = { ok: false, error: String(err) };
  }
  var out = ContentService.createTextOutput();
  if (callback) {
    out.setMimeType(ContentService.MimeType.JAVASCRIPT);
    out.setContent(callback + "(" + JSON.stringify(result) + ");");
  } else {
    out.setMimeType(ContentService.MimeType.JSON);
    out.setContent(JSON.stringify(result));
  }
  return out;
}

/* ----------------------- entry point POST ---------------------- */
function doPost(e) {
  return respond(function () {
    var body = parseBody(e);
    var action = body.action || ((e && e.parameter) ? e.parameter.action : "");
    var user = resolveUser(body, getSessionUser());
    if (action === "add")    return addRow(body.values || {}, user);
    if (action === "update") return updateRow(body, user);
    if (action === "delete") return deleteRow(body, user);
    return { ok: false, error: "Action tidak dikenal: " + action };
  });
}

/* ------------------------- helpers ----------------------------- */
function respond(fn) {
  var out = ContentService.createTextOutput();
  out.setMimeType(ContentService.MimeType.JSON);
  try {
    out.setContent(JSON.stringify(fn()));
  } catch (err) {
    out.setContent(JSON.stringify({ ok: false, error: String(err) }));
  }
  return out;
}

function parseBody(e) {
  var raw = "";
  if (e && e.postData && e.postData.contents) raw = e.postData.contents;
  if (!raw && e && e.parameter && e.parameter.payload) raw = e.parameter.payload;
  try { return JSON.parse(raw || "{}"); }
  catch (err) { return {}; }
}

/* Ambil body dari parameter GET (payload = JSON string). */
function parsePayload(p) {
  var body = {};
  if (p && p.payload) { try { body = JSON.parse(p.payload); } catch (err) { body = {}; } }
  if (p && p.id) body.id = p.id;
  return body;
}

function isDomainAllowed(email) {
  email = String(email || "").toLowerCase().trim();
  return email.indexOf("@" + DOMAIN) >= 0;
}

/* Email user yang sedang login (bekerja pada deploy "User accessing"). */
function getSessionUser() {
  try { return Session.getActiveUser().getEmail() || ""; }
  catch (err) { return ""; }
}

/* Prioritaskan sesi Google (sumber kebenaran). Body.user hanya fallback. */
function resolveUser(body, sessionUser) {
  if (isDomainAllowed(sessionUser)) return String(sessionUser).trim();
  if (isDomainAllowed(body && body.user)) return String(body.user).trim();
  if (sessionUser) throw new Error("Akses ditolak untuk domain: " + sessionUser);
  return "";
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  ensureHeaders(sheet);
  return sheet;
}

function ensureHeaders(sheet) {
  var first = sheet.getRange(1, 1).getValue();
  if (!first || String(first).trim() === "") {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
}

function sheetTimeZone() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSpreadsheetTimeZone() || Session.getScriptTimeZone() || "Asia/Jakarta";
}

function fmt(v) {
  if (v instanceof Date) return Utilities.formatDate(v, sheetTimeZone(), "yyyy-MM-dd'T'HH:mm:ss");
  return v;
}

function clean(v) {
  if (v === null || v === undefined) return "";
  return String(v);
}

/* --------------------- login & identity ------------------------- */
function me() {
  var email = getSessionUser();
  if (!email) return { ok: false, error: "Belum login", needLogin: true };
  if (!isDomainAllowed(email)) return { ok: false, error: "Domain tidak diizinkan: " + email };
  return { ok: true, email: email, name: email.split("@")[0], domain: DOMAIN };
}

function loginPage(redirect) {
  var email = getSessionUser() || "";
  // Sentuh spreadsheet di sini supaya izin akses spreadsheet ikut diminta
  // saat login (untuk user baru). Pada akses top-level (buka tab login),
  // Apps Script menampilkan layar "Authorization required" bila scope
  // belum diizinkan user tersebut, lalu kembali ke halaman ini setelah Allow.
  getSheet();
  // Sanitasi URL redirect (hanya http/https, tanpa kutip/spasi/<>).
  var safe = String(redirect || "");
  if (!/^https?:\/\/[^\s"<>']+$/.test(safe)) safe = "";
  var t = HtmlService.createTemplate(
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<? if (redirect) { ?><meta http-equiv="refresh" content="1.5; url=<?!= redirect ?>"><? } ?>' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<style>body{font-family:-apple-system,Segoe UI,Roboto,sans-serif;background:#4f46e5;color:#fff;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center}.box{background:rgba(255,255,255,.12);padding:32px 28px;border-radius:18px}</style>' +
    '</head><body><div class="box">' +
    '<h2 style="margin:0 0 8px">&#10004; Login berhasil</h2>' +
    '<p style="margin:0 0 16px;opacity:.9">Login sebagai <b><?= email ?></b></p>' +
    '<? if (redirect) { ?>' +
    '<p style="margin:0;opacity:.9">Kembali ke aplikasi…</p>' +
    '<p style="margin:12px 0 0"><a href="<?!= redirect ?>" style="color:#fff;font-weight:600;text-decoration:underline">Klik di sini kalau tidak kembali otomatis</a></p>' +
    '<? } else { ?>' +
    '<p style="margin:0;opacity:.8;font-size:14px">Tutup tab ini lalu kembali ke aplikasi.</p>' +
    '<? } ?>' +
    '</div></body></html>'
  );
  t.email = email || "akun @jatis.com";
  t.redirect = safe;
  return t.evaluate().setTitle("PIPELINE SALES OLIMPIADE AI — Login");
}

/* ------------------------- actions ------------------------------ */
function listRows() {
  var sheet = getSheet();
  var last = sheet.getLastRow();
  var values = last > 1 ? sheet.getRange(2, 1, last - 1, HEADERS.length).getValues() : [];
  var rows = [];
  for (var i = 0; i < values.length; i++) {
    var r = values[i];
    if (!String(r[0]).trim() && !String(r[3]).trim()) continue; // lewati baris kosong
    var obj = { row: i + 2 };
    for (var c = 0; c < HEADERS.length; c++) obj[HEADERS[c]] = fmt(r[c]);
    rows.push(obj);
  }
  return { ok: true, headers: HEADERS, rows: rows, count: rows.length };
}

function findRowById(sheet, id) {
  if (!id) return -1;
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var col = sheet.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < col.length; i++) {
    if (String(col[i][0]).trim() === String(id).trim()) return i + 2;
  }
  return -1;
}

function addRow(values, user) {
  var sheet = getSheet();
  var now = new Date();
  var id = Utilities.getUuid();
  var row = [];
  for (var c = 0; c < HEADERS.length; c++) {
    var key = HEADERS[c];
    if (key === "ID")          row.push(id);
    else if (key === "Created At") row.push(now);
    else if (key === "Updated At") row.push(now);
    else if (key === "Updated By") row.push(user || "");
    else                       row.push(clean(values[key]));
  }
  var last = sheet.getLastRow();
  var insertAt = last >= 1 ? last + 1 : 2;
  sheet.getRange(insertAt, 1, 1, HEADERS.length).setValues([row]);
  return { ok: true, id: id, row: insertAt, message: "Pipeline ditambahkan" };
}

function updateRow(body, user) {
  var id = String(body.id || "").trim();
  if (!id) return { ok: false, error: "ID wajib diisi untuk update" };
  var sheet = getSheet();
  var target = findRowById(sheet, id);
  if (target === -1) return { ok: false, error: "Pipeline dengan ID " + id + " tidak ditemukan" };
  var existing = sheet.getRange(target, 1, 1, HEADERS.length).getValues()[0];
  var values = body.values || {};
  var updated = [];
  for (var c = 0; c < HEADERS.length; c++) {
    var key = HEADERS[c];
    if (key === "ID")          updated.push(existing[c]);
    else if (key === "Created At") updated.push(existing[c]);
    else if (key === "Updated At") updated.push(new Date());
    else if (key === "Updated By") updated.push(user || "");
    else if (values.hasOwnProperty(key)) updated.push(clean(values[key]));
    else                       updated.push(existing[c]);
  }
  sheet.getRange(target, 1, 1, HEADERS.length).setValues([updated]);
  return { ok: true, id: id, row: target, message: "Pipeline diperbarui" };
}

function deleteRow(body, user) {
  var id = String(body.id || "").trim();
  if (!id) return { ok: false, error: "ID wajib diisi" };
  var sheet = getSheet();
  var target = findRowById(sheet, id);
  if (target === -1) return { ok: false, error: "Pipeline dengan ID " + id + " tidak ditemukan" };
  sheet.deleteRow(target);
  return { ok: true, id: id, message: "Pipeline dihapus" };
}
