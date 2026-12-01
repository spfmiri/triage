/**
 * TRIAGE — backend Google Apps Script
 * Seksyen Penguatkuasaan Farmasi Bahagian Miri, CPF Sarawak
 *
 * Fungsi:
 *  - Sahkan log masuk Google (ID token) dan hadkan kepada domain/e-mel yang dibenarkan
 *  - Simpan data (produk ditahan, produk disampel, log saringan) dalam Google Sheet ini
 *  - Panggil Gemini API untuk analisis gambar (API key disimpan dalam Script Properties)
 *
 * Script Properties yang diperlukan (Project Settings → Script Properties):
 *   GEMINI_API_KEY    : API key dari Google AI Studio
 *   GEMINI_MODEL      : (pilihan) nama model, contoh gemini-3.8-flash
 *   GOOGLE_CLIENT_ID  : OAuth Client ID (Web) untuk butang "Sign in with Google"
 *   ALLOWED_DOMAINS   : domain e-mel dibenarkan, dipisah koma, contoh moh.gov.my
 *   ALLOWED_EMAILS    : (pilihan) e-mel tambahan dibenarkan, dipisah koma
 *   ADMIN_EMAILS      : e-mel admin (boleh kemas kini data), dipisah koma
 *   SESSION_DAYS      : (pilihan) tempoh sesi dalam hari, lalai 30
 *   SESSION_SECRET    : dijana automatik; padam untuk log keluar semua peranti
 */

const SHEETS = {
  PRODUK: { name: 'Produk', head: ['Tarikh','Produk','Kuantiti','Pintu masuk','Sumber','No sampel','Keputusan','Kategori','Alasan ditahan','Negara asal'] },
  SAMPEL: { name: 'Sampel', head: ['No sampel','Tarikh','Nama sampel','Jenis sampel','Kategori','Klasifikasi','Jenis analisa','Pengilang/pengedar','Racun dikesan','Status kimia','Keputusan PBKD','Keputusan kosmetik','Ringkasan keputusan'] },
  LOG:    { name: 'LogSaringan', head: ['Cap masa','E-mel pegawai','Saluran','Cadangan TRIAGE','Skor','Keputusan pegawai','Alasan pegawai','Produk (nama | kategori | cadangan)'] },
  META:   { name: 'Meta', head: ['Kunci','Nilai'] }
};

// REF (data rujukan: kriteria GP, prinsip & respon NPRA, FDI, Negative List) ditakrifkan dalam fail
// Rujukan.gs yang TIDAK disimpan dalam repo ini (diberi berasingan). Tambah fail itu dalam projek Apps Script yang sama.

/* ---------- Setup (jalankan sekali) ---------- */
function setupSheets() {
  if (typeof REF === 'undefined') throw new Error('Fail Rujukan.gs belum ditambah dalam projek Apps Script.');
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.values(SHEETS).forEach(s => {
    let sh = ss.getSheetByName(s.name);
    if (!sh) sh = ss.insertSheet(s.name);
    if (sh.getLastRow() === 0) { sh.appendRow(s.head); sh.setFrozenRows(1); }
  });
  setMeta_('dataVersion', String(Date.now()));
  Logger.log('Siap. Helaian: ' + ss.getSheets().map(s => s.getName()).join(', '));
}

/* ---------- HTTP ---------- */
function doGet() {
  return json_({ ok: true, app: 'TRIAGE', note: 'Gunakan POST.' });
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'Permintaan tidak sah.' }); }
  try {
    const user = req.session ? session_(req.session) : auth_(req.idToken);
    switch (req.action) {
      case 'whoami':  return json_({ ok: true, email: user.email, admin: user.admin, session: req.session || issueSession_(user.email) });
      case 'data':    return json_(getData_(req.version));
      case 'analyze': return json_(analyze_(req));
      case 'log':     return json_(writeLog_(user, req.entry));
      case 'addRows':
        if (!user.admin) throw new Error('Hanya admin boleh kemas kini data.');
        return json_(addRows_(req.kind, req.rows, !!req.replace));
      default: throw new Error('Tindakan tidak dikenali.');
    }
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Pengesahan ---------- */
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; }
function list_(k) { return prop_(k).split(',').map(s => s.trim().toLowerCase()).filter(String); }

function auth_(idToken) {
  if (!idToken) throw new Error('Sila log masuk.');
  const cache = CacheService.getScriptCache();
  const key = 'tok_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, idToken));
  const hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken), { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('Sesi tamat. Sila log masuk semula.');
  const t = JSON.parse(res.getContentText());
  if (t.aud !== prop_('GOOGLE_CLIENT_ID')) throw new Error('Token tidak sah untuk app ini.');
  if (String(t.email_verified) !== 'true') throw new Error('E-mel belum disahkan.');
  const email = String(t.email).toLowerCase();
  const domain = email.split('@')[1];
  const ok = list_('ALLOWED_DOMAINS').includes(domain) || list_('ALLOWED_EMAILS').includes(email);
  if (!ok) throw new Error('Akaun ' + email + ' tidak dibenarkan menggunakan TRIAGE.');
  const user = { email: email, admin: list_('ADMIN_EMAILS').includes(email) };
  const ttl = Math.max(60, Math.min(3000, Number(t.exp) - Math.floor(Date.now() / 1000) - 60));
  cache.put(key, JSON.stringify(user), ttl);
  return user;
}

/* ---------- Sesi panjang (supaya pegawai tidak perlu log masuk Google setiap jam) ----------
 * Selepas log masuk Google sekali, backend memberi token sesi bertandatangan (HMAC) yang sah
 * SESSION_DAYS hari (lalai 30). Untuk membatalkan semua sesi serta-merta: padam property
 * SESSION_SECRET dalam Script Properties (rahsia baharu akan dijana automatik). */
function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SESSION_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SESSION_SECRET', s); }
  return s;
}
function sign_(data) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(data, secret_())).replace(/=+$/, '');
}
function issueSession_(email) {
  const days = Number(prop_('SESSION_DAYS')) || 30;
  const data = Utilities.base64EncodeWebSafe(JSON.stringify({ e: email, x: Date.now() + days * 864e5 })).replace(/=+$/, '');
  return data + '.' + sign_(data);
}
function session_(tok) {
  const parts = String(tok).split('.');
  if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) throw new Error('Sesi tidak sah. Sila log masuk semula.');
  const pl = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0] + '==='.slice((parts[0].length + 3) % 4))).getDataAsString());
  if (Date.now() > pl.x) throw new Error('Sesi tamat. Sila log masuk semula.');
  const email = String(pl.e).toLowerCase(), domain = email.split('@')[1];
  if (!(list_('ALLOWED_DOMAINS').includes(domain) || list_('ALLOWED_EMAILS').includes(email))) throw new Error('Akaun ' + email + ' tidak lagi dibenarkan.');
  return { email: email, admin: list_('ADMIN_EMAILS').includes(email) };
}

/* ---------- Data ---------- */
function sheet_(def) {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(def.name);
  if (!sh) throw new Error('Helaian ' + def.name + ' tiada. Jalankan setupSheets dahulu.');
  return sh;
}
function rows_(def) {
  const sh = sheet_(def), n = sh.getLastRow() - 1;
  if (n <= 0) return [];
  return sh.getRange(2, 1, n, def.head.length).getDisplayValues();
}
function getMeta_(k) {
  const r = rows_(SHEETS.META).find(x => x[0] === k);
  return r ? r[1] : '';
}
function setMeta_(k, v) {
  const sh = sheet_(SHEETS.META), rows = rows_(SHEETS.META);
  const i = rows.findIndex(x => x[0] === k);
  if (i >= 0) sh.getRange(i + 2, 2).setValue(v); else sh.appendRow([k, v]);
}

function getData_(clientVersion) {
  const v = getMeta_('dataVersion');
  if (clientVersion && clientVersion === v) return { ok: true, unchanged: true, version: v };
  return {
    ok: true, version: v, updated: getMeta_('dataUpdated'),
    produk: rows_(SHEETS.PRODUK), sampel: rows_(SHEETS.SAMPEL),
    ref: { K: REF.K, P: REF.P, N: REF.N, FDI: REF.FDI, NL: REF.NL }
  };
}

const pkey_ = s => String(s).toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();

function addRows_(kind, rows, replace) {
  const def = kind === 'sampel' ? SHEETS.SAMPEL : SHEETS.PRODUK;
  if (!Array.isArray(rows)) throw new Error('Tiada baris.');
  const W = def.head.length;
  rows = rows.map(r => { r = (r || []).slice(0, W).map(x => String(x == null ? '' : x)); while (r.length < W) r.push(''); return r; });
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const sh = sheet_(def);
    let existing = replace ? [] : rows_(def);
    const keyOf = kind === 'sampel' ? (r => r[0].toUpperCase()) : (r => r[0] + '|' + pkey_(r[1]));
    let added = 0, updated = 0;
    if (kind === 'sampel') {
      const map = new Map(existing.map(r => [keyOf(r), r]));
      rows.forEach(r => { if (!r[0]) return; if (map.has(keyOf(r))) updated++; else added++; map.set(keyOf(r), r); });
      existing = Array.from(map.values());
    } else {
      const seen = new Set(existing.map(keyOf));
      rows.forEach(r => { if (!r[1]) return; const k = keyOf(r); if (seen.has(k)) return; seen.add(k); existing.push(r); added++; });
    }
    existing.sort((a, b) => (a[kind === 'sampel' ? 1 : 0] < b[kind === 'sampel' ? 1 : 0] ? 1 : -1));
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, W).clearContent();
    if (existing.length) sh.getRange(2, 1, existing.length, W).setNumberFormat('@').setValues(existing);
    setMeta_('dataVersion', String(Date.now()));
    setMeta_('dataUpdated', new Date().toISOString());
    return { ok: true, added: added, updated: updated, total: existing.length };
  } finally { lock.releaseLock(); }
}

function writeLog_(user, e) {
  e = e || {};
  sheet_(SHEETS.LOG).appendRow([new Date(), user.email, e.saluran || '', e.cadangan || '', e.skor || '', e.keputusan || '', e.alasan || '', (e.produk || []).join(' ; ')]);
  return { ok: true };
}

/* ---------- Analisis Gemini ---------- */
function buildPrompt_(ch, nt, np, nc) {
  const K = REF.K, P = REF.P, N = REF.N, FDI = REF.FDI, NL = REF.NL;
  return `Anda pembantu saringan pintu masuk untuk Pegawai Penguat kuasa Farmasi, Seksyen Penguatkuasaan Farmasi Bahagian Miri, Sarawak, Malaysia.
Gambar 1 hingga ${np} ialah PRODUK. Gambar ${np+1} hingga ${np+nc} ialah PARCEL/label penghantaran.${np?'':' (Tiada gambar produk.)'}${nc?'':' (Tiada gambar parcel.)'}
Saluran: ${ch}. Catatan pegawai: ${nt||'tiada'}.

Tugas: baca label (terjemah jika bahasa asing), kenal pasti setiap produk berbeza, kelaskan, dan cadangkan tindakan mengikut peraturan di bawah. Jangan meneka maklumat yang tidak kelihatan; senaraikan dalam maklumat_tiada.

KRITERIA TAHANAN (GP Saringan Pengimportan di Pintu Masuk Kastam K-GU-04/2, 2026):
${K.map(k=>k.join(' | ')).join('\n')}

GARIS PANDUAN FDI (DRGD Appendix 1). Carta alir: (1) ada ramuan Negative List? → DRUG; (2) dakwaan perubatan/kesihatan? → DRUG; (3) persembahan/pembungkusan seperti ubat? → DRUG; jika tidak → FOOD.
${FDI.map(f=>f.join(' | ')).join('\n')}
NEGATIVE LIST FDI (Jadual I): ${NL.join('; ')}

PRINSIP DARIPADA RESPON NPRA (utamakan; respon NPRA mengatasi carta alir FDI apabila bercanggah, contohnya produk yang NPRA kelaskan makanan walaupun ada dakwaan; jika produk sama atau serupa dengan rekod NPRA, ikut keputusan NPRA):
${P.map(p=>p.join(' | ')).join('\n')}

REKOD RESPON NPRA:
${N.map(n=>n.join(' | ')).join('\n')}

Panduan tambahan: Akta Jualan Dadah 1952 "tujuan perubatan" (rawat/cegah penyakit, diagnosis, kontraseptif, anestesia, ubah fungsi fisiologi, kawal berat badan, penjagaan kesihatan am). Kenal pasti ramuan racun berjadual (Akta Racun 1952), dadah berbahaya, psikotropik, prekursor dan ramuan Negative List FDI yang disyaki. MAL/notifikasi pada label perlu disemak di QUEST3+; jangan anggap sah.
cadangan mesti salah satu: "TAHAN", "KUIRI", "RUJUK NPRA", "LEPAS". Guna "RUJUK NPRA" untuk produk sempadan yang tidak dapat diputuskan; "KUIRI" bila perlu dokumen (lesen, kebenaran, preskripsi, pengecualian).

Jawab dengan JSON SAHAJA, tanpa teks lain, dalam Bahasa Melayu:
{"produk":[{"nama":"","pengeluar_negara":"","bahasa_label":"","ramuan":[""],"bentuk_dos":"","dakwaan":"","no_mal_notifikasi":"","kategori":"Racun berjadual|Ubat bukan racun (OTC)|Tradisional|Suplemen kesihatan|Kosmetik|Makanan (FDI)|Dadah berbahaya/psikotropik|Prekursor|Peranti perubatan|Lain-lain|Tidak pasti","ramuan_disyaki":[""],"padanan_npra":["NPRA-xxx"],"cadangan":"","kod":["K3","P3","FDI-6"],"alasan":"","maklumat_tiada":[""],"keyakinan":"tinggi|sederhana|rendah"}],
"parcel":{"penerima":"","alamat":"","telefon":"","pengirim":"","negara_asal":"","no_tracking":"","kurier":"","deklarasi":"","kuantiti":""},
"ringkasan":"satu ayat"}`;
}

function analyze_(req) {
  const key = prop_('GEMINI_API_KEY');
  if (!key) throw new Error('GEMINI_API_KEY belum ditetapkan dalam Script Properties.');
  const model = prop_('GEMINI_MODEL') || 'gemini-3.6-flash';
  const prod = (req.images && req.images.prod) || [], parc = (req.images && req.images.parc) || [];
  if (!prod.length && !parc.length) throw new Error('Tiada gambar.');
  if (prod.length + parc.length > 10) throw new Error('Maksimum 10 gambar.');
  const parts = [{ text: buildPrompt_(req.saluran || 'Pos / kurier', req.catatan || '', prod.length, parc.length) }];
  prod.concat(parc).forEach(b64 => parts.push({ inline_data: { mime_type: 'image/jpeg', data: b64 } }));
  const body = { contents: [{ role: 'user', parts: parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } };
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent';
  let res, code, txt;
  const models = [model].concat(prop_('GEMINI_FALLBACK_MODEL') ? [prop_('GEMINI_FALLBACK_MODEL')] : []);
  for (let attempt = 0; attempt < 3 * models.length; attempt++) {   // cuba semula bila Gemini sibuk (503) atau had kadar (429); tukar ke model sandaran jika ada
    const m = models[Math.floor(attempt / 3)];
    const u = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(m) + ':generateContent';
    res = UrlFetchApp.fetch(u, { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    code = res.getResponseCode(); txt = res.getContentText();
    if (code !== 503 && code !== 429) break;
    Utilities.sleep(2000 * (attempt + 1));
  }
  if (code === 503 || code === 429) throw new Error('Gemini sedang sibuk. Cuba lagi dalam seminit.');
  if (code !== 200) throw new Error('Gemini API ralat ' + code + ': ' + txt.slice(0, 300));
  const out = JSON.parse(txt);
  const text = (((out.candidates || [])[0] || {}).content || {}).parts ? out.candidates[0].content.parts.map(p => p.text || '').join('') : '';
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0) throw new Error('Jawapan Gemini tidak dalam format JSON.');
  return { ok: true, result: JSON.parse(text.slice(a, b + 1)) };
}

/* ---------- Ujian (pilih dalam dropdown dan Run) ---------- */
function testGemini() {
  const key = prop_('GEMINI_API_KEY'), model = prop_('GEMINI_MODEL') || 'gemini-3.6-flash';
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
    method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: 'Balas dengan perkataan OK sahaja.' }] }] })
  });
  Logger.log(res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
}

/* Senarai model Gemini yang boleh digunakan oleh API key ini (pilih dalam dropdown dan Run) */
function listGeminiModels() {
  const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': prop_('GEMINI_API_KEY') }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) { Logger.log(res.getResponseCode() + ' ' + res.getContentText().slice(0, 300)); return; }
  const ms = (JSON.parse(res.getContentText()).models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent'));
  ms.forEach(m => Logger.log(m.name.replace('models/', '') + '  —  ' + (m.displayName || '')));
}

/* Uji beberapa model sekali gus dan lapor yang berfungsi (pilih dalam dropdown dan Run) */
function testModels() {
  const key = prop_('GEMINI_API_KEY');
  ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-flash-latest', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-2.5-flash-lite', 'gemini-pro-latest'].forEach(m => {
    const res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + m + ':generateContent', {
      method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, muteHttpExceptions: true,
      payload: JSON.stringify({ contents: [{ parts: [{ text: 'Balas OK sahaja.' }] }] })
    });
    const code = res.getResponseCode();
    Logger.log((code === 200 ? '✅ ' : '❌ ') + m + '  →  ' + code + (code === 200 ? '' : '  ' + (JSON.parse(res.getContentText()).error || {}).status));
  });
}
