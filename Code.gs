/* =====================================================================
   Pipeline Sales — University Sector
   Google Apps Script backend (Web App)

   CARA DEPLOY (ringkas — lengkap di README.md):
   1. Buka https://script.google.com → New project → tempel file ini.
   2. (Opsional) Sesuaikan konstanta SHEET_NAME dengan nama tab sheet.
   3. Deploy → New deployment → Web app.
      - Execute as     : Me
      - Who has access : Anyone within jatis.com
   4. Salin URL Web App (…/exec) ke CONFIG.SCRIPT_URL di config.js.

   CATATAN CORS:
   Web App Apps Script otomatis membalas dengan header Access-Control-Allow-Origin.
   Frontend mengirim POST dengan Content-Type text/plain (bukan application/json)
   agar tidak memicu preflight OPTIONS yang tidak didukung Apps Script.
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
  return respond(function () {
    var action = (e && e.parameter && e.parameter.action) || "list";
    if (action === "list") return listRows();
    if (action === "meta") return { ok: true, domain: DOMAIN, headers: HEADERS };
    return { ok: false, error: "Action tidak dikenal: " + action };
  });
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

function isDomainAllowed(email) {
  email = String(email || "").toLowerCase().trim();
  return email.indexOf("@" + DOMAIN) >= 0;
}

/* Email dari sesi Google (bisa kosong pada deploy tertentu). */
function getSessionUser() {
  try { return Session.getActiveUser().getEmail() || ""; }
  catch (err) { return ""; }
}

/* Prioritaskan user yang dikirim frontend (lebih andal), lalu sesi Google. */
function resolveUser(body, sessionUser) {
  if (isDomainAllowed(body && body.user)) return String(body.user).trim();
  if (isDomainAllowed(sessionUser)) return String(sessionUser).trim();
  if (sessionUser) throw new Error("Akses ditolak untuk domain: " + sessionUser);
  return ""; // kosong -> gate deployment ("Anyone within jatis.com") yang menjaga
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
