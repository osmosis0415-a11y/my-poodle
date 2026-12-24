/**
 * My Poodle photo box. Runs in YOUR Google account.
 * Saves shared polaroids in one Drive folder, and lists them for the admin page.
 * There is no delete command here on purpose: only you can delete, inside Google Drive.
 *
 * Before deploying: Project Settings > Script Properties > add ADMIN_PASSWORD (12 characters or more).
 * Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 */
const FOLDER = 'My Poodle photos';
const HEAD = ['key', 'shared_at', 'puppy', 'title', 'note', 'taken_on', 'consented_at', 'file_id'];
const MAX_PHOTO = 4 * 1024 * 1024; // characters of base64, about 3 MB
const MAX_DAY = 400;               // photos a day from everyone, so a prankster cannot fill the Drive
const MAX_DAY_PHONE = 60;          // photos a day from one phone

function doGet() {
  box_();
  const ok = (props_().getProperty('ADMIN_PASSWORD') || '').length >= 12;
  return ContentService.createTextOutput('My Poodle photo box is working. ' + (ok ? 'Admin password is set.' : 'Add ADMIN_PASSWORD (12 characters or more) in Script Properties.'));
}

function doPost(e) {
  let out;
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.a === 'add') out = add_(d);
    else if (d.a === 'list') out = admin_(d) || list_(d);
    else if (d.a === 'photo') out = admin_(d) || photo_(d);
    else out = {error: 'Unknown request'};
  } catch (err) {
    console.error(err);
    out = {error: 'Something went wrong. Try again.'};
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function add_(d) {
  if (!/^[a-z0-9]{16,40}$/.test(d.phone) || !/^[A-Za-z0-9_-]{1,40}$/.test(d.id)) return {error: 'Bad id', stop: 1};
  if (!d.consented_at || isNaN(new Date(d.consented_at))) return {error: 'No consent', stop: 1};
  if (typeof d.photo !== 'string' || d.photo.length > MAX_PHOTO) return {error: 'Photo too large', stop: 1};
  const bytes = Utilities.base64Decode(d.photo);
  if ((bytes[0] & 255) !== 0xFF || (bytes[1] & 255) !== 0xD8 || (bytes[2] & 255) !== 0xFF) return {error: 'Not a JPEG', stop: 1};
  const key = d.phone + '_' + d.id, lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const b = box_(), sh = b.sheet;
    // The same photo sent twice (weak signal) is saved once.
    if (sh.getLastRow() > 1 && sh.getRange(2, 1, sh.getLastRow() - 1, 1).createTextFinder(key).matchEntireCell(true).findNext()) return {ok: 1};
    const day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd'), p = props_();
    const n = JSON.parse(p.getProperty('COUNT') || '{}'), c = n.day === day ? n : {day: day, all: 0, by: {}};
    if (c.all >= MAX_DAY || (c.by[d.phone] || 0) >= MAX_DAY_PHONE) return {error: 'Daily limit reached. It will retry tomorrow.'};
    const puppy = s_(d.puppy, 40), title = s_(d.title, 80), note = s_(d.note, 240), date = /^\d{4}-\d\d-\d\d$/.test(d.taken_on) ? d.taken_on : day;
    const name = [date, puppy || 'Puppy', title].filter(String).join(' - ').replace(/[\\\/:*?"<>|]/g, ' ') + '.jpg';
    const file = b.folder.createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
    if (note) file.setDescription(note);
    // The leading ' makes Sheets keep the text as text, never as a formula.
    const row = [key, new Date().toISOString(), puppy, title, note, date, new Date(d.consented_at).toISOString(), file.getId()].map(v => "'" + v);
    sh.getRange(sh.getLastRow() + 1, 1, 1, HEAD.length).setValues([row]);
    c.all++; c.by[d.phone] = (c.by[d.phone] || 0) + 1;
    p.setProperty('COUNT', JSON.stringify(Object.keys(c.by).length > 200 ? {day: day, all: c.all, by: {}} : c));
    return {ok: 1};
  } finally { lock.releaseLock(); }
}

function rows_() {
  const sh = box_().sheet, n = sh.getLastRow() - 1;
  return n < 1 ? [] : sh.getRange(2, 1, n, HEAD.length).getDisplayValues().map(r => HEAD.reduce((o, h, i) => (o[h] = r[i], o), {}));
}

function list_(d) {
  let r = rows_();
  const q = s_(d.q, 80).toLowerCase(), from = Math.max(0, d.from | 0);
  if (q) r = r.filter(x => (x.puppy + ' ' + x.title + ' ' + x.note).toLowerCase().indexOf(q) >= 0);
  if (d.order !== 'old') r.reverse();
  return {count: r.length, rows: r.slice(from, from + 24), folder: box_().folder.getUrl()};
}

function photo_(d) {
  const x = rows_().find(r => r.key === d.key); // only files this script saved, nothing else in the Drive
  if (!x) return {error: 'Not found'};
  try { return {photo: Utilities.base64Encode(DriveApp.getFileById(x.file_id).getBlob().getBytes())}; }
  catch (e) { return {error: 'This photo is no longer in the Drive'}; }
}

function admin_(d) {
  const pw = props_().getProperty('ADMIN_PASSWORD') || '', cache = CacheService.getScriptCache(), bad = Number(cache.get('bad') || 0);
  if (pw.length < 12) return {error: 'Set ADMIN_PASSWORD (12 characters or more) in Script Properties first.', login: 1};
  if (bad >= 15) return {error: 'Too many wrong passwords. Wait 10 minutes.', login: 1};
  if (d.pw === pw) return null;
  cache.put('bad', String(bad + 1), 600);
  return {error: 'Wrong password', login: 1};
}

// The folder and its photo list, made the first time they are needed.
function box_() {
  if (box_.v) return box_.v;
  const p = props_(), f = p.getProperty('FOLDER_ID'), s = p.getProperty('SHEET_ID');
  if (f && s) return box_.v = {folder: DriveApp.getFolderById(f), sheet: SpreadsheetApp.openById(s).getSheets()[0]};
  const lock = LockService.getScriptLock(), mine = !lock.hasLock();
  if (mine) lock.waitLock(25000);
  try {
    if (p.getProperty('SHEET_ID')) return box_();
    const folder = f ? DriveApp.getFolderById(f) : DriveApp.createFolder(FOLDER);
    p.setProperty('FOLDER_ID', folder.getId());
    const ss = SpreadsheetApp.create('Photo list (do not edit)');
    DriveApp.getFileById(ss.getId()).moveTo(folder);
    ss.getSheets()[0].getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
    p.setProperty('SHEET_ID', ss.getId());
    return box_.v = {folder: folder, sheet: ss.getSheets()[0]};
  } finally { if (mine) lock.releaseLock(); }
}

function props_() { return PropertiesService.getScriptProperties(); }
function s_(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
