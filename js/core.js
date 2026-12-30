// Shared helpers: language, escaping, dialogs, messages, dates.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LS = {
  get(k, d = null) { try { const v = localStorage.getItem('nc_' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('nc_' + k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('nc_' + k); } catch {} }
};
const uid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = s => esc(s).replace(/\n/g, '<br>');
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let lang = LS.get('lang', 'ms');
const t = (ms, en) => lang === 'ms' ? ms : en;
const pick = (o, k = 'name') => o ? ((lang === 'en' && o[k + '_en']) || o[k] || '') : '';
const loc = () => lang === 'ms' ? 'ms-MY' : 'en-MY';
const fdate = d => d ? new Date(d).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const ftime = d => new Date(d).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' });
const fdt = d => d ? fdate(d) + ', ' + ftime(d) : '–';
const fsize = b => !b ? '–' : b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB';

function setLang(l) {
  lang = l; LS.set('lang', l); document.documentElement.lang = l; render();
}

// ---------- Messages and dialogs ----------
function toast(msg, bad) {
  const el = $('#toast'); el.textContent = msg; el.className = 'toast show' + (bad ? ' bad' : '');
  if (el.showPopover) { try { el.hidePopover(); } catch {} el.showPopover(); } // keeps messages above open dialogs
  clearTimeout(toast.t); toast.t = setTimeout(() => { el.className = 'toast'; try { el.hidePopover(); } catch {} }, bad ? 6000 : 3200);
}
const ERR = {
  TOO_BIG: () => t('Saiz fail terlalu besar. Sila pilih fail yang tidak melebihi 15 MB.', 'File size is too large. Please select a file that does not exceed 15 MB.'),
  BAD_TYPE: () => t('Jenis fail ini tidak dibenarkan.', 'This file type is not allowed.'),
  BAD_AYAT: () => t('Nombor ayat tidak betul untuk surah ini. Sila semak semula.', 'The ayat numbers are not right for this surah. Please check them.'),
  BAD_DATE: () => t('Tarikh tidak boleh selepas hari ini.', 'The date cannot be after today.'),
  ALREADY: () => t('Anak ini sudah dipautkan dengan akaun anda.', 'This child is already linked to your account.'),
  WRONG_ROLE: () => t('Akaun ini didaftarkan untuk bahagian lain.', 'This account is registered for another section.'),
  SERVER: () => t('Maaf, ada masalah. Sila cuba sekali lagi.', 'Sorry, something went wrong. Please try again.'),
  BAD_CODE: () => t('Kod tidak sah atau telah digunakan.', 'The code is not valid or has been used.'),
  ADMIN_EXISTS: () => t('Akaun pentadbir telah wujud. Sila log masuk.', 'An administrator already exists. Please sign in.'),
  TOO_MANY: () => t('Had cubaan dicapai. Cuba lagi kemudian.', 'Limit reached. Please try again later.'),
  NOT_FOUND: () => t('Kandungan ini tidak lagi tersedia.', 'This content is no longer available.'),
  BAD_INPUT: () => t('Sila semak semula maklumat yang diisi.', 'Please check the details you entered.'),
  LOGIN: () => t('Nama pengguna atau kata laluan salah.', 'Wrong username or password.'),
  EXISTS: () => t('E-mel atau nombor ini telah didaftarkan. Sila log masuk.', 'This email or number is already registered. Please sign in.'),
  WEAK: () => t('Kata laluan terlalu lemah. Gunakan sekurang-kurangnya 10 aksara.', 'Password is too weak. Use at least 10 characters.'),
  CONFIRM: () => t('Matikan "Confirm email" dalam Supabase (lihat panduan), kemudian cuba lagi.', 'Turn off "Confirm email" in Supabase (see the guide), then try again.'),
  EXPIRED: () => t('Sesi tamat. Sila log masuk semula.', 'Your session ended. Please sign in again.'),
  FORBIDDEN: () => t('Anda tidak mempunyai kebenaran untuk tindakan ini.', 'You do not have permission to do this.'),
  FULL: () => t('Storan pelayar demo penuh.', 'The demo browser storage is full.'),
  NETWORK: () => t('Tiada sambungan ke pelayan. Semak internet dan cuba lagi.', 'Cannot reach the server. Check your internet and try again.')
};
function fail(e) { console.error(e); const m = String(e?.message || e); toast(ERR[m] ? ERR[m]() : e?.constructor === Error ? m : ERR.SERVER(), true); }

let modalClose = null, modalFrom = null;
function modal(title, body, { wide, onClose } = {}) {
  if (!$('#modal').open) modalFrom = document.activeElement;
  const d = $('#modal'); modalClose = onClose || null;
  d.className = wide ? 'wide' : '';
  d.innerHTML = `<div class="mhead"><h2>${esc(title)}</h2><button type="button" class="x" data-act="closeModal" aria-label="${t('Tutup', 'Close')}">×</button></div><div class="mbody">${body}</div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function modalDone() { const c = modalClose, b = modalFrom; modalClose = modalFrom = null; $('#modal').innerHTML = ''; b?.focus?.(); c?.(); }
function closeModal() { const d = $('#modal'); if (d.open) { d.close(); modalDone(); } }
function ask(msg, yes) {
  return new Promise(res => {
    let ans = false;
    modal(t('Sahkan', 'Please confirm'), `<p>${esc(msg)}</p><div class="row end"><button class="btn outline" data-act="closeModal">${t('Batal', 'Cancel')}</button><button class="btn danger" id="askyes">${esc(yes)}</button></div>`, { onClose: () => res(ans) });
    $('#askyes').onclick = () => { ans = true; closeModal(); };
  });
}

// ---------- Click handling: <button data-act="name" data-id="..."> runs A.name(element) ----------
const A = { closeModal, lang: () => setLang(lang === 'ms' ? 'en' : 'ms'), menu: () => document.body.classList.toggle('menu-open') };
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = A[el.dataset.act]; if (!fn) return;
  if (el.tagName === 'A') e.preventDefault();
  try { await fn(el, e); } catch (x) { fail(x); }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]'); if (!f) return;
  e.preventDefault();
  const b = $('button[type=submit]', f); if (b?.disabled) return;
  if (b) b.disabled = true;
  try { await F[f.dataset.form](f); } catch (x) { fail(x); } finally { if (b) b.disabled = false; }
});
const F = {};
const vals = f => Object.fromEntries([...new FormData(f)].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]));

// ---------- File rules (the server enforces the same list) ----------
const MIME = { pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm' };
const extOf = n => (String(n).split('.').pop() || '').toLowerCase();
const kindOf = e => /^(jpe?g|png|webp|gif)$/.test(e) ? 'image' : /^(mp3|m4a|wav|ogg)$/.test(e) ? 'audio' : /^(mp4|webm)$/.test(e) ? 'video' : e === 'pdf' ? 'pdf' : 'office';
const EXT = { resources: Object.keys(MIME), submissions: ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'webp', 'mp3', 'm4a', 'wav', 'ogg'], media: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp3', 'm4a', 'wav', 'ogg'], murid: ['jpg', 'jpeg', 'png', 'webp'] };
const MAXMB = 15; // the same limit for every upload; the storage buckets in database.sql enforce it too
const sizeHint = () => t(`Saiz maksimum: ${MAXMB} MB`, `Maximum size: ${MAXMB} MB`);
function checkFile(file, bucket) {
  const e = extOf(file.name);
  if (!EXT[bucket].includes(e)) throw Error(t(`Jenis fail .${e} tidak dibenarkan.`, `File type .${e} is not allowed.`));
  if (file.size > MAXMB * 1048576) throw Error('TOO_BIG');
  if (!file.size) throw Error(t(`"${file.name}" kosong.`, `"${file.name}" is empty.`));
}
// Tell the user straight after choosing, before anything is sent.
document.addEventListener('change', e => {
  const x = e.target; if (x.type !== 'file' || !x.dataset.bucket) return;
  try { [...x.files].forEach(f => checkFile(f, x.dataset.bucket)); } catch (err) { x.value = ''; e.stopImmediatePropagation(); fail(err); }
}, true);
const cleanName = n => { const e = extOf(n); return (n.slice(0, -(e.length + 1)).normalize('NFKD').replace(/[^\w-]+/g, '_').replace(/_+/g, '_').slice(0, 60) || 'fail') + '.' + e; };
