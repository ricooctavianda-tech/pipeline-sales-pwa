/* =====================================================================
   Pipeline Sales — University Sector  (PWA)
   Logika aplikasi: auth, data, render, form.
   ===================================================================== */

"use strict";

/* ---------------- state ---------------- */
let session = null;             // { email, name, picture }
let pipelines = [];             // data mentah dari backend / demo
let state = { q: "", stage: "", bd: "", gh: "" };
let editingId = null;           // ID yang sedang diedit (null = tambah baru)

/* ---------------- metadata field ---------------- */
const FIELD_META = [
  { key: "Nama BD",          type: "select",   options: () => CONFIG.BD_OPTIONS,   required: true,  placeholder: "Pilih Nama BD" },
  { key: "Nama GH",          type: "select",   options: () => CONFIG.GH_OPTIONS,   required: true,  placeholder: "Pilih Nama GH" },
  { key: "Nama VP",          type: "select",   options: () => CONFIG.VP_OPTIONS,   required: true,  placeholder: "Pilih Nama VP" },
  { key: "Nama Universitas", type: "combobox", required: true,  placeholder: "Ketik / pilih universitas" },
  { key: "Stage",            type: "select",   options: () => CONFIG.STAGES,       required: true,  placeholder: "Pilih Stage" },
  { key: "Mitra",            type: "text",     required: false, placeholder: "Nama mitra / partner" },
  { key: "Go to Market",     type: "textarea", required: false, placeholder: "Strategi go-to-market…", rows: 2 },
  { key: "Client PIC",       type: "text",     required: false, placeholder: "Nama PIC di klien" },
  { key: "Target Peserta",   type: "text",     required: false, placeholder: "cth: 400" },
  { key: "Last Update",      type: "textarea", required: false, placeholder: "Update terakhir…", rows: 2 },
  { key: "Next Step",        type: "textarea", required: false, placeholder: "Langkah berikutnya…", rows: 2 },
  { key: "Notes",            type: "textarea", required: false, placeholder: "Catatan…", rows: 2 },
];

const STAGE_COLORS = {
  Pitching:  "#2563eb",
  Meeting:   "#d97706",
  Nego:      "#7c3aed",
  Agreement: "#0d9488",
  Live:      "#16a34a",
};

/* Deteksi ponsel: paksa layout mobile walau viewport terbaca lebar
   (mis. iPhone dengan "Request Desktop Website" -> innerWidth 980px). */
const IS_PHONE = /iPhone|iPod|Android.*Mobile|Windows Phone|iPad/i.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ||
  (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 500);

const IS_IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
  (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

/* ---------------- helpers ---------------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function short(s, n) {
  s = String(s == null ? "" : s);
  n = n || 120;
  return s.length > n ? s.slice(0, n) + "…" : s;
}

function fmtDate(s) {
  if (!s) return "";
  s = String(s);
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})/);
  if (m) return m[1] + " " + m[2];
  return s;
}

function isDemoMode() { return !isConfigured(); }
function isConfigured() { return !!CONFIG.SCRIPT_URL; }

/* safe storage (works on file:// & private browsing) */
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  remove(k) { try { localStorage.removeItem(k); } catch (e) {} },
};

/* ---------------- toast & loading ---------------- */
let toastTimer = null;
function showToast(msg, type) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "toast show " + (type || "info");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = "toast"; }, 3200);
}
function showLoading(on) { $("#loadingOverlay").classList.toggle("show", on); }

/* Deteksi viewport "desktop" (980px) di perangkat layar kecil — tanda
   Safari dalam mode "Request Desktop Website". Tampilkan banner bantuan. */
function checkViewportHint() {
  const el = document.getElementById("desktopHint");
  if (!el) return;
  const phoneScreen = Math.min(screen.width, screen.height) <= 600;
  const wideViewport = window.innerWidth >= 900;
  el.classList.toggle("hidden", !(phoneScreen && wideViewport));
}

/* ---------------- session ---------------- */
function loadSession() {
  const raw = store.get("pipeline_session");
  if (raw) { try { session = JSON.parse(raw); } catch (e) { session = null; } }
}
function saveSession() { store.set("pipeline_session", JSON.stringify(session)); }

/* ---------------- demo data ---------------- */
const DEMO_SEED = [
  { ID: "d-1001", "Nama BD": "Aliya", "Nama GH": "Rico", "Nama VP": "Odi",
    "Nama Universitas": "Universitas Indonesia", Stage: "Agreement", Mitra: "Jatis Internal",
    "Go to Market": "Kerjasama LMS untuk fakultas teknik", "Client PIC": "Bu Ratna (Kepala Unit TIK)",
    "Target Peserta": "5000", "Last Update": "Sudah kirim proposal final + demo lanjutan",
    "Next Step": "Tanda tangan kontrak minggu depan", Notes: "Top 30, prioritas tinggi",
    "Created At": "2026-12-01T09:00:00", "Updated At": "2026-12-20T15:30:00", "Updated By": "demo@jatis.com" },
  { ID: "d-1002", "Nama BD": "Kiki", "Nama GH": "Zacky", "Nama VP": "Vica",
    "Nama Universitas": "Universitas Gadjah Mada", Stage: "Pitching", Mitra: "PT. Mitra Edukasi",
    "Go to Market": "Program sertifikasi digital bersama", "Client PIC": "Pak Andi (Direktur Kemahasiswaan)",
    "Target Peserta": "3000", "Last Update": "Presentasi awal ke dekanat",
    "Next Step": "Kirim proposal dalam 3 hari", Notes: "",
    "Created At": "2026-12-03T10:00:00", "Updated At": "2026-12-18T11:00:00", "Updated By": "demo@jatis.com" },
  { ID: "d-1003", "Nama BD": "Rere", "Nama GH": "Fathur", "Nama VP": "Vica",
    "Nama Universitas": "Institut Teknologi Bandung", Stage: "Live", Mitra: "Jatis Internal",
    "Go to Market": "Implementasi mobile payment kampus", "Client PIC": "Bu Dewi (CIO)",
    "Target Peserta": "12000", "Last Update": "Go-live tahap 1 sukses",
    "Next Step": "Monitoring + rencana go-live tahap 2", Notes: "Kontrak 2 tahun",
    "Created At": "2026-11-10T08:30:00", "Updated At": "2026-12-22T16:00:00", "Updated By": "demo@jatis.com" },
  { ID: "d-1004", "Nama BD": "Dendy", "Nama GH": "Rico", "Nama VP": "Odi",
    "Nama Universitas": "Universitas Brawijaya", Stage: "Meeting", Mitra: "Partner LMS",
    "Go to Market": "Pilot LMS 3 fakultas", "Client PIC": "Pak Budi (Warek III)",
    "Target Peserta": "2500", "Last Update": "Meeting lanjutan dengan tim IT",
    "Next Step": "Siapkan demo teknis", Notes: "",
    "Created At": "2026-12-08T13:00:00", "Updated At": "2026-12-21T09:20:00", "Updated By": "demo@jatis.com" },
  { ID: "d-1005", "Nama BD": "Aliya", "Nama GH": "Rico", "Nama VP": "Odi",
    "Nama Universitas": "Universitas Airlangga", Stage: "Nego", Mitra: "Vendor Konten",
    "Go to Market": "Paket learning management + konten", "Client PIC": "Bu Sari (Ka. Subdit Akademik)",
    "Target Peserta": "7000", "Last Update": "Nego harga tahap akhir",
    "Next Step": "Finalisasi pricing & legal", Notes: "Sensitive: kompetitor ikut bidding",
    "Created At": "2026-12-05T14:00:00", "Updated At": "2026-12-23T10:00:00", "Updated By": "demo@jatis.com" },
  { ID: "d-1006", "Nama BD": "Kiki", "Nama GH": "Zacky", "Nama VP": "Vica",
    "Nama Universitas": "Universitas Diponegoro", Stage: "Meeting", Mitra: "Jatis Internal",
    "Go to Market": "Transformasi digital layanan mahasiswa", "Client PIC": "Pak Eko (Sekretaris Univ.)",
    "Target Peserta": "8000", "Last Update": "Kunjungan site + discovery",
    "Next Step": "Buat POC kecil", Notes: "",
    "Created At": "2026-12-12T11:00:00", "Updated At": "2026-12-19T13:40:00", "Updated By": "demo@jatis.com" },
];

function getDemoData() {
  let d = null;
  try { d = JSON.parse(store.get("pipeline_demo")); } catch (e) {}
  if (!d || !Array.isArray(d)) { d = JSON.parse(JSON.stringify(DEMO_SEED)); saveDemo(d); }
  return d;
}
function saveDemo(d) { store.set("pipeline_demo", JSON.stringify(d)); }

function demoAdd(values) {
  const d = getDemoData();
  const now = new Date().toISOString();
  const id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "id-" + Date.now();
  const row = { ID: id, "Created At": now, "Updated At": now, "Updated By": session ? session.email : "" };
  Object.assign(row, values);
  d.push(row);
  saveDemo(d);
  return { ok: true, id: id };
}
function demoUpdate(id, values) {
  const d = getDemoData();
  const idx = d.findIndex((r) => String(r.ID) === String(id));
  if (idx === -1) return { ok: false, error: "Pipeline tidak ditemukan" };
  Object.assign(d[idx], values, { "Updated At": new Date().toISOString(), "Updated By": session ? session.email : "" });
  saveDemo(d);
  return { ok: true };
}
function demoDelete(id) {
  saveDemo(getDemoData().filter((r) => String(r.ID) !== String(id)));
  return { ok: true };
}

/* ---------------- API ---------------- */
function apiUrl(action) {
  const sep = CONFIG.SCRIPT_URL.indexOf("?") >= 0 ? "&" : "?";
  return CONFIG.SCRIPT_URL + sep + "action=" + encodeURIComponent(action);
}

/* JSONP: muat Apps Script lewat <script> supaya cookie login Google ikut
   terkirim. fetch() cross-origin tidak mengirim cookie, jadi tidak bisa
   membaca sesi login. */
function jsonp(url) {
  return new Promise((resolve, reject) => {
    const cb = "jp_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
    const s = document.createElement("script");
    window[cb] = (data) => { cleanup(); resolve(data); };
    s.src = url + (url.indexOf("?") >= 0 ? "&" : "?") + "callback=" + cb;
    s.onerror = () => { cleanup(); reject(new Error("Gagal menghubungi server (belum login / koneksi)")); };
    document.head.appendChild(s);
    function cleanup() {
      try { delete window[cb]; } catch (e) {}
      if (s.parentNode) s.parentNode.removeChild(s);
    }
  });
}

function api(action, params) {
  let url = apiUrl(action);
  if (params) {
    Object.keys(params).forEach((k) => { url += "&" + encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); });
  }
  return jsonp(url);
}

async function apiGet(action) {
  return api(action);
}

async function apiPost(payload) {
  const body = Object.assign({}, payload);
  if (session && session.email) body.user = session.email;
  return api(payload.action, { payload: JSON.stringify(body) });
}

/* ---------------- init ---------------- */
document.addEventListener("DOMContentLoaded", init);

function init() {
  document.body.classList.toggle("is-phone", IS_PHONE);
  loadSession();
  $("#univList").innerHTML = CONFIG.UNIVERSITAS_OPTIONS.map((u) => `<option value="${esc(u)}">`).join("");
  bindEvents();
  registerSW();
  checkViewportHint();
  startApp();
}

/* Tentukan tampilan awal: demo (lokal) vs verifikasi login via Apps Script. */
async function startApp() {
  if (!isConfigured()) {
    if (session) showApp(); else renderLogin();
    return;
  }
  const ok = await checkAuth();
  if (ok) showApp();
  else renderLogin();
}

function registerSW() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") return;
  // iOS: service worker yang mengontrol navigasi memicu bug viewport 980px
  // di Safari (meta viewport width=device-width diabaikan). Jangan daftarkan
  // SW di iOS, dan bersihkan registrasi lama supaya tidak lagi mengontrol halaman.
  if (IS_IOS) {
    navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister())).catch(() => {});
    return;
  }
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

/* ---------------- auth ---------------- */
function renderLogin() {
  $("#loginScreen").classList.remove("hidden");
  $("#appShell").classList.add("hidden");
  const a = $("#loginAction");
  if (isDemoMode()) {
    a.innerHTML =
      '<button class="btn btn-primary btn-block" id="demoLoginBtn">Masuk (Demo Mode)</button>' +
      '<p class="hint">SCRIPT_URL belum diisi — login demo tanpa backend. Isi <code>config.js</code> untuk produksi.</p>';
    $("#demoLoginBtn").onclick = () => {
      session = { email: "demo@jatis.com", name: "Demo User", picture: "" };
      saveSession();
      showApp();
    };
  } else {
    a.innerHTML =
      '<button class="btn btn-primary btn-block" id="appLoginBtn">Masuk dengan akun @' + esc(CONFIG.DOMAIN) + "</button>" +
      '<p class="hint">Login dibuka lewat Google (hanya akun @' + esc(CONFIG.DOMAIN) + "). Tutup tab login lalu kembali ke aplikasi.</p>";
    $("#appLoginBtn").onclick = () => {
      // Login di jendela yang sama; setelah berhasil Apps Script otomatis
      // mengalihkan kembali ke app (param redirect) -> langsung dashboard.
      location.href = apiUrl("login") + "&redirect=" + encodeURIComponent(location.origin + location.pathname);
    };
  }
}

/* Cek status login lewat Apps Script (?action=me) via JSONP. */
async function checkAuth() {
  try {
    const data = await api("me");
    if (data.ok && data.email && String(data.email).toLowerCase().endsWith("@" + CONFIG.DOMAIN)) {
      session = { email: data.email, name: data.name || data.email.split("@")[0], picture: "" };
      saveSession();
      return true;
    }
    return false;
  } catch (e) {
    return false; // belum login / koneksi
  }
}

/* Dipanggil saat window kembali fokus setelah tab login ditutup. */
function onFocusCheck() {
  checkAuth().then((ok) => { if (ok) showApp(); });
}

function logout() {
  store.remove("pipeline_session");
  session = null;
  location.reload();
}

/* ---------------- app shell ---------------- */
function showApp() {
  $("#loginScreen").classList.add("hidden");
  $("#appShell").classList.remove("hidden");
  $("#demoBanner").classList.toggle("hidden", isConfigured());
  renderUser();
  checkViewportHint();
  loadPipelines();
}

function renderUser() {
  const name = session ? session.name : "";
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  const avatarBtn = $("#avatarBtn");
  if (session && session.picture) {
    avatarBtn.innerHTML = `<img src="${esc(session.picture)}" alt="">`;
  } else {
    avatarBtn.textContent = initial;
  }
  $("#profileAvatar").textContent = initial;
  $("#profileName").textContent = name || "—";
  $("#profileEmail").textContent = session ? session.email : "";
  const dbg = document.getElementById("profileDebug");
  if (dbg) dbg.textContent = "Diagnosa: viewport " + window.innerWidth + "px · screen " + screen.width + "x" + screen.height + " · phone=" + (IS_PHONE ? "ya" : "tidak");
}

/* ---------------- data ---------------- */
function normalizeRow(r) {
  const o = {};
  FIELD_META.forEach((f) => { o[f.key] = r[f.key] != null ? String(r[f.key]) : ""; });
  o.ID = r.ID != null ? String(r.ID) : "";
  o.row = r.row;
  o["Created At"] = r["Created At"] || "";
  o["Updated At"] = r["Updated At"] || "";
  o["Updated By"] = r["Updated By"] || "";
  return o;
}

async function loadPipelines() {
  if (!isConfigured()) {
    pipelines = getDemoData().map(normalizeRow);
    renderDashboard();
    return;
  }
  showLoading(true);
  try {
    const res = await apiGet("list");
    if (!res.ok) throw new Error(res.error || "Gagal memuat data");
    pipelines = (res.rows || []).map(normalizeRow);
    renderDashboard();
  } catch (e) {
    showToast("Gagal memuat pipeline: " + e.message, "error");
    pipelines = [];
    renderDashboard();
  } finally {
    showLoading(false);
  }
}

/* ---------------- dashboard ---------------- */
function renderDashboard() {
  renderSummary();
  populateBdFilter();
  populateGhFilter();
  applyFilters();
}

function renderSummary() {
  const counts = {};
  CONFIG.STAGES.forEach((s) => { counts[s] = 0; });
  pipelines.forEach((p) => { if (counts[p.Stage] != null) counts[p.Stage]++; });
  const total = pipelines.length;
  const live = counts["Live"] || 0;
  const active = state.stage;

  const hero =
    '<div class="hero-card">' +
      '<div class="hero-glow"></div>' +
      '<div class="hero-info">' +
        '<div class="hero-label">Total Pipeline</div>' +
        '<div class="hero-count">' + total + '</div>' +
        '<div class="hero-sub">University Sector · Olimpiade AI</div>' +
      '</div>' +
      '<div class="hero-stats">' +
        '<div class="hero-stat"><span class="hero-stat-num">' + live + '</span><span class="hero-stat-lbl">Live</span></div>' +
        '<div class="hero-stat"><span class="hero-stat-num">' + (total - live) + '</span><span class="hero-stat-lbl">Pipeline</span></div>' +
      '</div>' +
    '</div>';

  let chips = '<div class="stage-chips"><button class="chip chip-total ' + (!active ? "active" : "") + '" data-stage="">Semua <b>' + total + '</b></button>';
  CONFIG.STAGES.forEach((s) => {
    chips += '<button class="chip chip-stage ' + (active === s ? "active" : "") + '" data-stage="' + esc(s) + '"><span class="dot" style="background:' + STAGE_COLORS[s] + '"></span>' + esc(s) + ' <b>' + counts[s] + '</b></button>';
  });
  chips += '</div>';

  $("#summary").innerHTML = hero + chips;
}

function populateBdFilter() {
  const bdSet = new Set(pipelines.map((p) => p["Nama BD"]).filter(Boolean));
  const sel = $("#bdFilter");
  const current = sel.value;
  sel.innerHTML =
    '<option value="">Semua BD</option>' +
    Array.from(bdSet).sort().map((b) => `<option value="${esc(b)}">${esc(b)}</option>`).join("");
  sel.value = current;
}

function populateGhFilter() {
  const ghSet = new Set(pipelines.map((p) => p["Nama GH"]).filter(Boolean));
  const sel = $("#ghFilter");
  const current = sel.value;
  sel.innerHTML =
    '<option value="">Semua GH</option>' +
    Array.from(ghSet).sort().map((g) => `<option value="${esc(g)}">${esc(g)}</option>`).join("");
  sel.value = current;
}

function applyFilters() {
  const q = state.q.toLowerCase().trim();
  const keys = ["Nama Universitas", "Nama BD", "Client PIC", "Mitra", "Nama GH", "Nama VP"];
  const filtered = pipelines.filter((p) => {
    const okQ = !q || keys.some((k) => String(p[k] || "").toLowerCase().includes(q));
    const okStage = !state.stage || p.Stage === state.stage;
    const okBD = !state.bd || p["Nama BD"] === state.bd;
    const okGH = !state.gh || p["Nama GH"] === state.gh;
    return okQ && okStage && okBD && okGH;
  });
  $("#resultCount").textContent = filtered.length + " dari " + pipelines.length + " pipeline";
  renderList(filtered);
}

/* ---------------- list rendering ---------------- */
function renderList(items) {
  const container = $("#listContainer");
  if (!items.length) {
    container.innerHTML =
      '<div class="empty"><div class="emoji">📭</div><p>Belum ada pipeline yang cocok.</p>' +
      '<button class="btn btn-primary" id="emptyAddBtn">＋ Tambah Pipeline</button></div>';
    const b = $("#emptyAddBtn");
    if (b) b.onclick = () => openForm("add");
    return;
  }
  const isDesktop = !IS_PHONE && window.matchMedia("(min-width: 768px)").matches;
  container.innerHTML = isDesktop ? tableHTML(items) : cardsHTML(items);
}

function stageBadge(stage) {
  const c = STAGE_COLORS[stage] || "#a1a1aa";
  return `<span class="badge" style="background:${c}"><span class="badge-dot"></span>${esc(stage || "—")}</span>`;
}

function cardsHTML(items) {
  return items.map((p, i) => {
    const stage = STAGE_COLORS[p.Stage] || "#a1a1aa";
    return `
    <article class="card" data-id="${esc(p.ID)}" style="--stage:${stage}; --i:${i}">
      <div class="card-top">
        <div class="card-title">${esc(p["Nama Universitas"] || "—")}</div>
        ${stageBadge(p.Stage)}
      </div>
      <div class="card-meta">
        <span class="meta-pill"><b>BD</b> ${esc(p["Nama BD"] || "—")}</span>
        <span class="meta-pill"><b>GH</b> ${esc(p["Nama GH"] || "—")}</span>
        <span class="meta-pill"><b>VP</b> ${esc(p["Nama VP"] || "—")}</span>
      </div>
      <div class="card-grid">
        <div><label>Mitra</label><span>${esc(p.Mitra || "—")}</span></div>
        <div><label>Client PIC</label><span>${esc(p["Client PIC"] || "—")}</span></div>
        <div><label>Target Peserta</label><span>${esc(p["Target Peserta"] || "—")}</span></div>
        <div><label>Last Update</label><span>${esc(short(p["Last Update"]))}</span></div>
      </div>
      ${p["Next Step"] ? `<div class="card-next"><label>Next Step</label><p>${esc(short(p["Next Step"], 160))}</p></div>` : ""}
      <div class="card-foot">
        <span class="updated"><span class="updated-dot"></span>${esc(p["Updated By"] || "—")}${p["Updated At"] ? " · " + fmtDate(p["Updated At"]) : ""}</span>
        <button class="btn btn-mini btn-primary" data-action="edit" data-id="${esc(p.ID)}">Edit</button>
      </div>
    </article>`;
  }).join("");
}

function tableHTML(items) {
  return `<div class="table-wrap"><table>
    <thead><tr>
      <th>Universitas</th><th>Stage</th><th>BD</th><th>GH</th><th>VP</th>
      <th>Mitra</th><th>PIC</th><th>Target</th><th>Last Update</th><th>Updated By</th><th></th>
    </tr></thead>
    <tbody>
    ${items.map((p) => `<tr data-id="${esc(p.ID)}">
      <td class="td-strong">${esc(p["Nama Universitas"] || "—")}</td>
      <td>${stageBadge(p.Stage)}</td>
      <td>${esc(p["Nama BD"] || "—")}</td>
      <td>${esc(p["Nama GH"] || "—")}</td>
      <td>${esc(p["Nama VP"] || "—")}</td>
      <td>${esc(p.Mitra || "—")}</td>
      <td>${esc(p["Client PIC"] || "—")}</td>
      <td>${esc(p["Target Peserta"] || "—")}</td>
      <td>${esc(short(p["Last Update"]))}</td>
      <td>${esc(p["Updated By"] || "")}</td>
      <td><button class="btn btn-mini btn-primary" data-action="edit" data-id="${esc(p.ID)}">Edit</button></td>
    </tr>`).join("")}
    </tbody></table></div>`;
}

/* ---------------- form ---------------- */
function fieldHTML(f, value) {
  const v = value == null ? "" : String(value);
  const req = f.required ? ' <span class="req">*</span>' : "";
  let control = "";
  if (f.type === "select") {
    const opts = f.options().map((o) => `<option value="${esc(o)}" ${o === v ? "selected" : ""}>${esc(o)}</option>`).join("");
    control = `<select name="${esc(f.key)}"><option value="">${esc(f.placeholder || "— Pilih —")}</option>${opts}</select>`;
  } else if (f.type === "combobox") {
    control = `<input name="${esc(f.key)}" list="univList" value="${esc(v)}" placeholder="${esc(f.placeholder)}" autocomplete="off">`;
  } else if (f.type === "textarea") {
    control = `<textarea name="${esc(f.key)}" rows="${f.rows || 2}" placeholder="${esc(f.placeholder)}">${esc(v)}</textarea>`;
  } else {
    control = `<input name="${esc(f.key)}" type="text" value="${esc(v)}" placeholder="${esc(f.placeholder)}">`;
  }
  return `<label class="field"><span class="flabel">${esc(f.key)}${req}</span>${control}</label>`;
}

function openForm(mode, row) {
  editingId = mode === "edit" ? row.ID : null;
  $("#formTitle").textContent = mode === "edit" ? "Edit Pipeline" : "Tambah Pipeline";
  $("#formBody").innerHTML = FIELD_META.map((f) => fieldHTML(f, mode === "edit" ? row[f.key] : "")).join("");
  $("#formDelete").style.display = mode === "edit" ? "" : "none";
  $("#formSheet").classList.add("open");
}
function closeForm() { $("#formSheet").classList.remove("open"); }

function handleFormSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const values = {};
  FIELD_META.forEach((f) => {
    const el = form.elements[f.key];
    if (el) values[f.key] = el.value.trim();
  });

  const missing = FIELD_META.filter((f) => f.required && !values[f.key]).map((f) => f.key);
  if (missing.length) { showToast("Lengkapi field wajib: " + missing.join(", "), "error"); return; }

  showLoading(true);
  const done = (ok, msg) => {
    showLoading(false);
    showToast(msg, ok ? "success" : "error");
    if (ok) { closeForm(); loadPipelines(); }
  };

  if (!isConfigured()) {
    const r = editingId ? demoUpdate(editingId, values) : demoAdd(values);
    done(!!r.ok, r.ok ? (editingId ? "Pipeline diperbarui (demo)" : "Pipeline ditambahkan (demo)") : (r.error || "Gagal"));
    return;
  }

  const payload = editingId ? { action: "update", id: editingId, values } : { action: "add", values };
  apiPost(payload)
    .then((res) => done(!!res.ok, res.ok ? (res.message || "Tersimpan") : (res.error || "Gagal menyimpan")))
    .catch((err) => done(false, "Gagal menyimpan: " + err.message));
}

function handleDelete() {
  if (!editingId) return;
  if (!confirm("Hapus pipeline ini?")) return;
  showLoading(true);
  const after = (res) => {
    showLoading(false);
    const ok = !!res.ok;
    showToast(ok ? "Pipeline dihapus" : (res.error || "Gagal"), ok ? "success" : "error");
    if (ok) { closeForm(); loadPipelines(); }
  };
  if (!isConfigured()) { after(demoDelete(editingId)); return; }
  apiPost({ action: "delete", id: editingId }).then(after).catch(() => { showLoading(false); showToast("Gagal menghapus", "error"); });
}

/* ---------------- sheets ---------------- */
function openProfile() { renderUser(); $("#profileSheet").classList.add("open"); }
function closeSheets() { $$(".sheet").forEach((s) => s.classList.remove("open")); }
function setActiveNav(id) { $$(".nav-btn").forEach((b) => b.classList.toggle("active", b.id === id)); }

/* ---------------- events ---------------- */
function bindEvents() {
  $("#searchInput").addEventListener("input", (e) => { state.q = e.target.value; applyFilters(); });
  $("#bdFilter").addEventListener("change", (e) => { state.bd = e.target.value; applyFilters(); });
  $("#ghFilter").addEventListener("change", (e) => { state.gh = e.target.value; applyFilters(); });

  $("#summary").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    const st = chip.getAttribute("data-stage") || "";
    state.stage = (state.stage === st) ? "" : st;
    renderSummary();
    applyFilters();
  });

  $("#listContainer").addEventListener("click", (e) => {
    const btn = e.target.closest('[data-action="edit"]');
    if (!btn) return;
    const id = btn.getAttribute("data-id");
    const row = pipelines.find((p) => String(p.ID) === String(id));
    if (row) openForm("edit", row);
  });

  $("#navDashboard").addEventListener("click", () => { closeSheets(); setActiveNav("navDashboard"); loadPipelines(); });
  $("#navAdd").addEventListener("click", () => openForm("add"));
  $("#addBtn").addEventListener("click", () => openForm("add"));
  $("#navProfile").addEventListener("click", () => { setActiveNav("navProfile"); openProfile(); });
  $("#avatarBtn").addEventListener("click", openProfile);

  $("#formClose").addEventListener("click", closeForm);
  $("#formDelete").addEventListener("click", handleDelete);
  $("#pipelineForm").addEventListener("submit", handleFormSubmit);

  $("#profileClose").addEventListener("click", () => $("#profileSheet").classList.remove("open"));
  $("#logoutBtn").addEventListener("click", logout);

  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSheets(); });
  window.addEventListener("resize", () => { checkViewportHint(); if (session && $("#appShell").classList.contains("hidden") === false) renderList(pipelines.filter(() => true)); });

  // Install PWA (Chrome/Android): pakai prompt bawaan Chrome
  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const b = document.getElementById("installBtn");
    if (b) b.style.display = "";
  });
  const installBtn = document.getElementById("installBtn");
  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        deferredInstallPrompt = null;
        installBtn.style.display = "none";
      } else {
        showToast("Buka menu ⋮ Chrome → 'Install app' / 'Tambahkan ke layar utama'", "info");
      }
    });
  }
  // iOS: tidak ada beforeinstallprompt, tampilkan petunjuk manual
  if (/iPhone|iPad|iPod/i.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches) {
    const h = document.getElementById("installHint");
    if (h) { h.style.display = ""; h.textContent = "iOS: buka di Safari → Share (kotak+panah) → Add to Home Screen"; }
  }
}
