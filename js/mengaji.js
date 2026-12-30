// Kelas Mengaji: Nafis's Quran class (admin portal), the student page and the parent portal (public site).
// Who may see or change what is decided by the database rules in setup/database.sql, never by this file.
const RATE = { lancar: ['😄', 'Lancar', 'Fluent'], latihan: ['😐', 'Perlu latihan', 'Needs practice'], belum: ['😫', 'Belum lancar', 'Not fluent yet'] };
const DONE = { selesai: ['Selesai', 'Completed', ''], belum: ['Belum selesai', 'Not finished', 'pending'], tangguh: ['Tangguh', 'Postponed', 'draft'] };
const WHY = [['Tidak sihat', 'Unwell'], ['Cuti panjang', 'Long holiday'], ['Tidak hadir kelas', 'Absent from class'], ['Perlu pengulangan', 'Needs repetition'], ['Lain-lain', 'Other']];
const CK = { galakan: ['🌟', 'Pujian dan galakan', 'Praise and encouragement'], baiki: ['🌱', 'Perlu diperbaiki', 'To improve'], umum: ['💬', 'Komen umum', 'General comment'] };
const KIND = { hafazan: ['📖', 'Hafazan', 'Memorisation'], murajaah: ['🔁', 'Murajaah', 'Revision'] };
const MSEC = {
  mengaji: ['Ringkasan kelas', 'Class summary', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'], murid: ['Senarai Murid', 'Student list', 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM3 20q0-6 6-6t6 6M16 5q3 1 3 3.500T16 12M18 15q3 1 3 5'],
  hafazan: ['Rekod Hafazan', 'Memorisation records', 'M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v14'], murajaah: ['Rekod Murajaah', 'Revision records', 'M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5'],
  sasaran: ['Sasaran Bulanan', 'Monthly targets', 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'], ranking: ['Ranking', 'Ranking', 'M7 4h10v6a5 5 0 0 1-10 0zM12 15v4M8 20h8M7 6H4q0 5 3 5M17 6h3q0 5-3 5'],
  kehadiran: ['Kehadiran', 'Attendance', 'M4 6h16v14H4zM8 3v5M16 3v5M8 14l3 3 5-6'], komen: ['Komen Guru', 'Teacher comments', 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5'],
  penjaga: ['Ibu Bapa / Penjaga', 'Parents / Guardians', 'M12 20S3 15 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 6-9 11-9 11z'], laporan: ['Laporan', 'Reports', 'M6 3h9l4 4v14H6zM9 17v-4M12 17v-7M15 17v-2']
};
let G = { students: [], sum: {}, last: {} }, NOTES = [], RK = { kind: 'hafazan', when: 'month' }, SM = 0, KD = '', REPM = '0', RPT = null;

// ---------- Small helpers ----------
const ymd = d => d.toLocaleDateString('en-CA'), today = () => ymd(new Date());
const dday = d => d ? fdate(d + 'T00:00') : '–';
const monthOf = (n = 0) => { const d = new Date(); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); };
const nextMonth = m => { const d = new Date(m + 'T00:00'); return ymd(new Date(d.getFullYear(), d.getMonth() + 1, 1)); };
const mname = m => new Date(m + 'T00:00').toLocaleDateString(loc(), { month: 'long', year: 'numeric' });
const ageOf = s => s.birth_year ? new Date().getFullYear() - s.birth_year : null;
const span = r => `${surahName(r.surah)} ${r.ayat_from}–${r.ayat_to}`;
const pageTxt = r => r.page ? t('muka surat ', 'page ') + r.page : '';
const why = r => { const w = WHY.find(x => x[0] === r.reason); return w ? t(...w) : r.reason || ''; };
const byId = id => G.students.find(s => s.id === id);
const photo = (s, big) => `<span class="face ${big ? 'big' : ''}" ${s.photo_path ? `data-photo="${esc(s.photo_path)}"` : ''} aria-hidden="true">${esc((s.name || '?').trim()[0].toUpperCase())}</span>`;
const head = (ms, en, pms, pen, right = '') => `<div class="pagehead row"><div><h1>${t(ms, en)}</h1><p>${t(pms, pen)}</p></div>${right}</div>`;
const none = (icon, ms, en, more = '') => `<div class="card empty"><div class="emptyicon">${icon}</div><p>${t(ms, en)}</p>${more}</div>`;
const newBtn = () => `<button class="btn" data-act="mgStudent">＋ ${t('Tambah Murid', 'Add student')}</button>`;
const RORD = 'date.desc,created_at.desc';

const PURL = {};
async function paintPhotos() {
  for (const el of $$('[data-photo]')) {
    const p = el.dataset.photo; el.removeAttribute('data-photo');
    try { const c = PURL[p]; const u = c && c.until > Date.now() ? c.u : (PURL[p] = { u: await DB.url('murid', p), until: Date.now() + 3e6 }).u; const i = new Image(); i.alt = ''; i.onload = () => el.replaceChildren(i); i.src = u; } catch (e) { console.error(e); }
  }
}
// Same counting rule as mg_done() in the database: hafazan counts each ayat once, murajaah counts every completed revision.
function doneIn(recs, kind, from, to) {
  const l = recs.filter(r => r.kind === kind && r.status === 'selesai');
  if (kind === 'murajaah') return l.filter(r => r.date >= from && r.date < to).reduce((n, r) => n + r.ayat_to - r.ayat_from + 1, 0);
  const first = {}; l.forEach(r => { for (let a = r.ayat_from; a <= r.ayat_to; a++) { const k = r.surah + ':' + a; if (!first[k] || r.date < first[k]) first[k] = r.date; } });
  return Object.values(first).filter(d => d >= from && d < to).length;
}
function goalBar(kind, done, goal) {
  const pc = goal ? Math.min(100, Math.round(100 * done / goal)) : 0, left = Math.max(0, goal - done);
  return `<div class="goal"><div class="row"><b>${KIND[kind][0]} ${t(KIND[kind][1], KIND[kind][2])}</b>${goal ? `<span class="status ${pc >= 100 ? '' : 'pending'}">${pc >= 100 ? '🎉 ' + t('Tercapai', 'Achieved') : pc + '%'}</span>` : ''}</div>${goal ? `<div class="progress tall" role="img" aria-label="${pc}%"><span style="width:${pc}%"></span></div><small>${t('Sasaran', 'Target')} <b>${goal}</b> · ${t('Selesai', 'Done')} <b>${done}</b> · ${t('Baki', 'Left')} <b>${left}</b> ayat</small>` : `<small>${t(`Sasaran belum ditetapkan. ${done} ayat selesai bulan ini.`, `No target set yet. ${done} ayat completed this month.`)}</small>`}</div>`;
}
const faces = r => `<div class="emojis" role="group" aria-label="${t('Prestasi', 'Performance')}">${Object.entries(RATE).map(([k, v]) => `<button data-act="mgRate" data-id="${esc(r.id)}" data-r="${k}" aria-pressed="${r.rating === k}" title="${t(v[1], v[2])}" aria-label="${t(v[1], v[2])}">${v[0]}</button>`).join('')}</div>`;
const rateTag = r => RATE[r.rating] ? `<span class="rate">${RATE[r.rating][0]} ${t(RATE[r.rating][1], RATE[r.rating][2])}</span>` : '';
function recRow(r, edit, name) {
  return `<div class="item rec"><div class="grow"><strong>${name ? esc(name) + ': ' : ''}${esc(span(r))}</strong><small>${[dday(r.date), pageTxt(r), r.repeats ? r.repeats + t(' kali ulang', r.repeats === 1 ? ' repetition' : ' repetitions') : '', r.status === 'tangguh' ? why(r) : ''].filter(Boolean).map(esc).join(' · ')}</small>${r.remarks ? `<small class="said">💬 ${nl(r.remarks)}</small>` : ''}</div>${edit ? faces(r) : rateTag(r)}<span class="status ${DONE[r.status][2]}">${t(...DONE[r.status])}</span>${edit ? `<div class="acts"><button class="btn outline small" data-act="mgEdit" data-id="${esc(r.id)}">${t('Sunting', 'Edit')}</button></div>` : ''}</div>`;
}
const longList = (rows, n = 8) => rows.length <= n ? rows.join('') : rows.slice(0, n).join('') + `<details class="more"><summary>${t(`Lihat ${rows.length - n} lagi`, `Show ${rows.length - n} more`)}</summary>${rows.slice(n).join('')}</details>`;

// ---------- Loading ----------
async function loadG(month = monthOf()) {
  const [st, sum, h, m] = await Promise.all([DB.list('mg_students', { order: 'name.asc' }), DB.rpc('mg_summary', { p_month: month }), DB.rpc('mg_latest', { p_kind: 'hafazan' }), DB.rpc('mg_latest', { p_kind: 'murajaah' })]);
  G.students = st; G.sum = Object.fromEntries(sum.map(x => [x.student_id, x])); G.last = { hafazan: Object.fromEntries(h.map(x => [x.student_id, x])), murajaah: Object.fromEntries(m.map(x => [x.student_id, x])) };
}
const active = () => G.students.filter(s => s.active), sumOf = id => G.sum[id] || {};
async function loadChild(id) {
  const eq = { student_id: id }, [s, recs, goals, att, com] = await Promise.all([DB.list('mg_students', { eq: { id } }), DB.list('mg_records', { eq, order: RORD }), DB.list('mg_targets', { eq, order: 'month.desc' }), DB.list('mg_attendance', { eq, order: 'date.desc' }), DB.list('mg_comments', { eq })]);
  return s[0] ? { s: s[0], recs, goals, att, com } : null;
}

// ---------- One child's page: teacher, parent and student all see the same information ----------
function childBody(c, teacher) {
  const { s, recs, goals, att, com } = c, m = monthOf(), nx = nextMonth(m), goal = k => goals.find(g => g.kind === k && g.month === m)?.ayat || 0, all = k => recs.filter(r => r.kind === k);
  const block = k => {
    const l = all(k), cur = l[0], ok = l.find(r => r.status === 'selesai'), total = doneIn(recs, k, '1900-01-01', '2200-01-01'), haf = k === 'hafazan', cell = (ms, en, v) => `<div><small>${t(ms, en)}</small><b>${v}</b></div>`;
    return `<section class="card list" id="sec-${k}"><div class="row"><h2>${KIND[k][0]} ${haf ? t('Kemajuan Hafazan', 'Memorisation progress') : t('Kemajuan Murajaah', 'Revision progress')}</h2>${teacher ? `<a class="btn small" href="#/${k}/${encodeURIComponent(s.id)}">＋ ${t('Tambah rekod', 'Add record')}</a>` : ''}</div>${l.length ? `<div class="facts">${cell(haf ? 'Surah semasa' : 'Surah terkini', haf ? 'Current surah' : 'Latest surah', esc(surahName(cur.surah)))}${cell('Ayat selesai terkini', 'Latest completed ayat', ok ? esc(span(ok)) : '–')}${cell('Muka surat al-Quran', 'Quran page', (ok || cur).page || '–')}${cell(haf ? 'Jumlah hafazan selesai' : 'Jumlah murajaah selesai', haf ? 'Total memorised' : 'Total revised', total + ' ayat')}</div><h3>${t('Senarai rekod', 'All records')}</h3>${longList(l.map(r => recRow(r, teacher)))}` : `<p class="empty">${t('Belum ada rekod. Rekod akan muncul selepas kelas.', 'No records yet. They will appear after class.')}</p>`}</section>`;
  };
  const here = att.filter(a => a.status === 'hadir').length, fix = com.filter(x => x.kind === 'baiki'), comRow = x => `<div class="said big">${CK[x.kind][0]} <span><b>${t(CK[x.kind][1], CK[x.kind][2])}</b><br>${nl(x.body)}<small>${fdate(x.created_at)}</small></span></div>`;
  return `<section class="card" id="sec-goal"><h2>🎯 ${t('Sasaran', 'Targets for')} ${mname(m)}</h2><div class="grid two flat">${goalBar('hafazan', doneIn(recs, 'hafazan', m, nx), goal('hafazan'))}${goalBar('murajaah', doneIn(recs, 'murajaah', m, nx), goal('murajaah'))}</div></section>
  ${block('hafazan')}${block('murajaah')}
  <div class="grid two"><section class="card"><h2>💌 ${t('Maklum Balas Guru', 'Teacher’s feedback')}</h2>${fix.length ? `<p class="muted">${t('Perlu diperbaiki: ', 'To improve: ')}${esc(fix[0].body)}</p>` : ''}${longList(com.map(comRow), 4) || `<p class="empty">${t('Belum ada komen daripada cikgu.', 'No comments from the teacher yet.')}</p>`}</section>
  <section class="card list"><h2>📅 ${t('Kehadiran', 'Attendance')}</h2>${att.length ? `<div class="facts"><div><small>${t('Hadir', 'Present')}</small><b>${here} ${t('kelas', here === 1 ? 'class' : 'classes')}</b></div><div><small>${t('Tidak hadir', 'Absent')}</small><b>${att.length - here} ${t('kelas', att.length - here === 1 ? 'class' : 'classes')}</b></div></div>${longList(att.map(a => `<div class="item"><div class="grow"><strong>${dday(a.date)}</strong>${a.note ? `<small>${esc(a.note)}</small>` : ''}</div><span class="status ${a.status === 'hadir' ? '' : 'pending'}">${a.status === 'hadir' ? '✓ ' + t('Hadir', 'Present') : t('Tidak hadir', 'Absent')}</span></div>`), 5)}` : `<p class="empty">${t('Belum ada rekod kehadiran.', 'No attendance records yet.')}</p>`}</section></div>`;
}
const childHead = (s, extra = '') => `<section class="card childhead">${photo(s, 1)}<div class="grow"><h1>${esc(s.name)}</h1><p>${[ageOf(s) !== null ? ageOf(s) + t(' tahun', ' years old') : '', s.class_name, t('Daftar ', 'Joined ') + dday(s.registered_on), s.active ? '' : t('Tidak aktif', 'Not active')].filter(Boolean).map(esc).join(' · ')}</p></div>${extra}</section>`;

// ============================================================ TEACHER (admin portal)
async function viewMengaji(sec, id) {
  if (!DB.live) return none('🧪', 'Kelas Mengaji memerlukan pangkalan data sebenar dan tidak tersedia dalam mod demo.', 'The Quran class needs the real database and is not available in demo mode.');
  await loadG(sec === 'sasaran' ? monthOf(SM) : undefined); const s = id && byId(id); if (id && !s) return notFound();
  if (sec === 'mengaji') return tHome();
  if (sec === 'murid') return s ? tStudent(s) : tList();
  if (sec === 'hafazan' || sec === 'murajaah') return s ? tRecord(sec, s) : tPick(sec);
  if (sec === 'komen') return s ? tComment(s) : tPick(sec);
  if (sec === 'laporan') return s ? tReport(s) : tPick(sec);
  return { sasaran: tGoals, ranking: tRank, kehadiran: tAttend, penjaga: tParents }[sec]();
}
const noStudents = () => none('🌱', 'Belum ada murid. Tambah murid pertama untuk bermula.', 'No students yet. Add the first student to begin.', newBtn());
function attention(s) {
  const h = G.last.hafazan[s.id], m = G.last.murajaah[s.id], l = !h ? m : !m ? h : h.date >= m.date ? h : m;
  if (!l) return t('Belum ada rekod', 'No records yet');
  const days = Math.round((new Date(today()) - new Date(l.date)) / 864e5);
  if (days > 14) return t(`Tiada rekod sejak ${days} hari`, `No records for ${days} days`);
  const bad = [h, m].find(x => x?.rating === 'belum'); if (bad) return `😫 ${span(bad)}`;
  const late = [h, m].find(x => x?.status === 'tangguh'); return late ? `${t('Tangguh', 'Postponed')}: ${span(late)}` : '';
}
async function tHome() {
  if (!G.students.length) return head('Kelas Mengaji', 'Quran class', 'Urus murid, hafazan dan murajaah di sini.', 'Manage students, memorisation and revision here.') + noStudents();
  const [recs, links] = await Promise.all([DB.list('mg_records', { order: 'updated_at.desc', limit: 6 }), DB.list('mg_links')]), a = active(), hit = a.filter(s => { const x = sumOf(s.id); return (x.h_target && x.h_month >= x.h_target) || (x.m_target && x.m_month >= x.m_target); }), care = a.map(s => [s, attention(s)]).filter(x => x[1]), wait = links.filter(l => l.status === 'menunggu').length, up = allEvents().filter(e => e.kind === 'kelas' && new Date(e.end_at || e.start_at) > Date.now()).slice(0, 3);
  const st = (ic, n, ms, en) => `<div class="card stat"><div><div class="num">${n}</div><small>${t(ms, en)}</small></div><div class="bubble">${ic}</div></div>`, quick = (h, ic, ms, en) => `<a class="card action" href="${h}"><span>${ic}</span><b>${t(ms, en)}</b></a>`, who1 = (s, sub) => `<a class="item person" href="#/murid/${encodeURIComponent(s.id)}">${photo(s)}<div class="grow"><strong>${esc(s.name)}</strong><small>${esc(sub)}</small></div></a>`;
  return `${head('Kelas Mengaji', 'Quran class', 'Pilih apa yang anda mahu lakukan hari ini.', 'Choose what you would like to do today.')}
  ${wait ? `<a class="notice block" href="#/penjaga">👋 ${wait} ${t('ibu bapa menunggu kelulusan anda.', 'parent(s) waiting for your approval.')}</a>` : ''}
  <div class="grid four"><button class="card action" data-act="mgStudent"><span>🧒</span><b>${t('Tambah Murid', 'Add student')}</b></button>${quick('#/hafazan', '📖', 'Kemaskini Hafazan', 'Update memorisation')}${quick('#/murajaah', '🔁', 'Rekod Murajaah', 'Record revision')}${quick('#/murid', '🌟', 'Lihat Kemajuan', 'See progress')}</div>
  <div class="grid four">${st('🎒', G.students.length, 'Jumlah murid', 'Total students')}${st('✅', a.length, 'Murid aktif', 'Active students')}${st('🎯', hit.length, 'Capai sasaran bulan ini', 'Reached a target this month')}${st('🤝', care.length, 'Perlu perhatian', 'Need attention')}</div>
  <div class="grid two"><section class="card list"><h2>${t('Kemas kini terkini', 'Latest updates')}</h2>${recs.map(r => `<a class="item person" href="#/murid/${encodeURIComponent(r.student_id)}"><span class="bubble">${KIND[r.kind][0]}</span><div class="grow"><strong>${esc(byId(r.student_id)?.name || '')}</strong><small>${esc(span(r))} · ${dday(r.date)}</small></div>${rateTag(r)}</a>`).join('') || `<p class="empty">${t('Belum ada rekod.', 'No records yet.')}</p>`}</section>
  <section class="card list"><h2>${t('Perlu perhatian', 'Need attention')}</h2>${longList(care.map(([s, x]) => who1(s, x)), 6) || `<p class="empty">${t('Alhamdulillah, semua murid berjalan lancar.', 'Alhamdulillah, every student is doing well.')}</p>`}</section></div>
  <div class="grid two"><section class="card list"><h2>${t('Capai sasaran bulan ini', 'Reached a target this month')}</h2>${hit.map(s => who1(s, '🎉 ' + t('Tahniah!', 'Well done!'))).join('') || `<p class="empty">${t('Belum ada lagi bulan ini.', 'None yet this month.')}</p>`}</section>
  <section class="card list"><div class="row"><h2>${t('Kelas akan datang', 'Upcoming classes')}</h2><a href="#/events">${t('Urus jadual', 'Manage schedule')} →</a></div>${up.map(evRow).join('') || `<p class="empty">${t('Tiada kelas dalam jadual.', 'No classes in the schedule.')}</p>`}</section></div>`;
}
const pcard = (s, href, sub) => `<a class="card person" href="${href}" data-name="${esc(norm(s.name + ' ' + (s.class_name || '')))}">${photo(s)}<div class="grow"><strong>${esc(s.name)}</strong><small>${sub}</small></div><span class="go" aria-hidden="true">›</span></a>`;
const finder = n => n > 6 ? `<div class="toolbar"><input type="search" id="mgfind" placeholder="${t('Cari nama murid…', 'Search student name…')}" aria-label="${t('Cari nama murid', 'Search student name')}"></div>` : '';
document.addEventListener('input', e => { if (e.target.id === 'mgfind') $$('[data-name]').forEach(x => x.hidden = !x.dataset.name.includes(norm(e.target.value))); });
function tList() {
  if (!G.students.length) return head('Senarai Murid', 'Student list', 'Semua murid kelas mengaji.', 'All Quran class students.') + noStudents();
  const row = s => pcard(s, '#/murid/' + encodeURIComponent(s.id), esc([s.class_name, G.last.hafazan[s.id] ? span(G.last.hafazan[s.id]) : t('Belum ada rekod', 'No records yet')].filter(Boolean).join(' · '))), off = G.students.filter(s => !s.active);
  return `${head('Senarai Murid', 'Student list', 'Tekan nama murid untuk melihat kemajuannya.', 'Press a student’s name to see their progress.', newBtn())}${finder(G.students.length)}<div class="grid three">${active().map(row).join('')}</div>${off.length ? `<h2 class="sec">${t('Tidak aktif', 'Not active')}</h2><div class="grid three faded">${off.map(row).join('')}</div>` : ''}`;
}
function tPick(sec) {
  if (!active().length) return head(MSEC[sec][0], MSEC[sec][1], 'Tambah murid dahulu.', 'Add a student first.') + noStudents();
  const sub = s => { const r = G.last[sec]?.[s.id]; return esc(sec in KIND ? r ? `${t('Terakhir', 'Last')}: ${span(r)}` : t('Belum ada rekod', 'No records yet') : s.class_name || ''); };
  return `${head(MSEC[sec][0], MSEC[sec][1], 'Pilih murid.', 'Choose a student.')}${finder(active().length)}<div class="grid three">${active().map(s => pcard(s, `#/${sec}/${encodeURIComponent(s.id)}`, sub(s))).join('')}</div>`;
}
const back = (h, ms, en) => `<a class="back" href="${h}">← ${t(ms, en)}</a>`;
async function tStudent(s) {
  const [c, links, codes, pr] = await Promise.all([loadChild(s.id), DB.list('mg_links', { eq: { student_id: s.id } }), DB.list('mg_codes', { eq: { student_id: s.id } }), DB.list('profiles')]); G.recs = c.recs;
  const live = codes.filter(x => !x.used_at && new Date(x.expires_at) > Date.now()), e = encodeURIComponent(s.id);
  return `${back('#/murid', 'Senarai Murid', 'Student list')}${childHead(s, `<div class="acts"><button class="btn outline small" data-act="mgStudent" data-id="${esc(s.id)}">${t('Sunting maklumat', 'Edit details')}</button><a class="btn outline small" href="#/komen/${e}">${t('Tulis komen', 'Write comment')}</a><a class="btn outline small" href="#/laporan/${e}">${t('Laporan', 'Report')}</a></div>`)}${childBody(c, true)}
  <section class="card list"><div class="row"><h2>👪 ${t('Ibu bapa dan akaun murid', 'Parents and student account')}</h2><div class="acts"><button class="btn small" data-act="mgCode" data-id="${esc(s.id)}" data-k="penjaga">＋ ${t('Kod ibu bapa', 'Parent code')}</button><button class="btn outline small" data-act="mgCode" data-id="${esc(s.id)}" data-k="murid">＋ ${t('Kod murid', 'Student code')}</button></div></div>${s.guardian_name ? `<p class="muted">${t('Penjaga', 'Guardian')}: ${esc(s.guardian_name)}</p>` : ''}${links.map(l => linkRow(l, pr, s)).join('')}${live.map(x => codeRow(x, s)).join('')}${links.length + live.length ? '' : `<p class="empty">${t('Belum dipautkan. Jana kod dan hantar kepada ibu bapa.', 'Not linked yet. Create a code and send it to the parents.')}</p>`}</section>`;
}

// ---------- Records ----------
function recForm(kind, s, r) {
  const last = G.last[kind]?.[s.id]; let d = r;
  if (!d) { d = { date: today(), status: 'selesai' }; if (last) { const n = SURAH_AYAT[last.surah - 1]; if (last.status !== 'selesai') Object.assign(d, { surah: last.surah, ayat_from: last.ayat_from, ayat_to: last.ayat_to, page: last.page }); else if (last.ayat_to < n) Object.assign(d, { surah: last.surah, ayat_from: last.ayat_to + 1, ayat_to: '', page: quranPage(last.surah, last.ayat_to + 1) }); } }
  const max = d.surah ? SURAH_AYAT[d.surah - 1] : 286, num = (k, ms, en, v, x = '') => `<div class="field"><label for="r_${k}">${t(ms, en)}</label><input id="r_${k}" name="${k}" type="number" inputmode="numeric" min="1" value="${esc(v ?? '')}" ${x}></div>`;
  const radio = (name, o, v, cls) => `<div class="${cls}" role="radiogroup">${o.map(([k, l, ic]) => `<label><input type="radio" name="${name}" value="${k}" ${v === k ? 'checked' : ''}>${ic ? `<span>${ic}</span>` : ''}<b>${l}</b></label>`).join('')}</div>`;
  return `<form class="${r ? '' : 'card '}recform" data-form="mgrec" data-kind="${kind}" data-sid="${esc(s.id)}" data-id="${esc(r?.id || '')}">
  <div class="rec4"><div class="field"><label for="r_surah">Surah</label><select id="r_surah" name="surah" required><option value="">${t('Pilih surah', 'Choose surah')}</option>${SURAH_NAMES.map((n, i) => `<option value="${i + 1}" ${+d.surah === i + 1 ? 'selected' : ''}>${i + 1}. ${esc(n)}</option>`).join('')}</select></div>${num('ayat_from', 'Dari ayat', 'From ayat', d.ayat_from, `required max="${max}"`)}${num('ayat_to', 'Hingga ayat', 'To ayat', d.ayat_to, `required max="${max}"`)}${num('page', 'Muka surat', 'Page', d.page, 'max="1000"')}</div>
  <p class="muted" id="ayatmax">${d.surah ? t(`Surah ini ada ${max} ayat.`, `This surah has ${max} ayat.`) : ''}</p>
  <div class="field"><b>${t('Bagaimana bacaannya?', 'How was the recitation?')}</b>${radio('rating', Object.entries(RATE).map(([k, v]) => [k, t(v[1], v[2]), v[0]]), d.rating, 'epick')}</div>
  <div class="field"><b>${t('Adakah sudah selesai?', 'Is it completed?')}</b>${radio('status', Object.entries(DONE).map(([k, v]) => [k, t(...v)]), d.status, 'spick')}</div>
  <div class="field" id="whybox" ${d.status === 'tangguh' ? '' : 'hidden'}><label for="r_reason">${t('Sebab (pilihan)', 'Reason (optional)')}</label><select id="r_reason" name="reason"><option value="">–</option>${WHY.map(w => `<option value="${w[0]}" ${d.reason === w[0] ? 'selected' : ''}>${t(...w)}</option>`).join('')}</select></div>
  <div class="rec4 rest"><div class="field"><label for="r_date">${t('Tarikh', 'Date')}</label><input id="r_date" name="date" type="date" required max="${today()}" value="${esc(d.date)}"></div>${kind === 'murajaah' ? num('repeats', 'Berapa kali ulang', 'Times repeated', d.repeats, 'max="999"') : ''}<div class="field wide"><label for="r_remarks">${t('Catatan guru (pilihan)', 'Teacher’s note (optional)')}</label><input id="r_remarks" name="remarks" maxlength="1000" value="${esc(d.remarks || '')}"></div></div>
  <div class="row end">${r ? `<button type="button" class="btn outline red" data-act="mgDel" data-id="${esc(r.id)}">${t('Padam', 'Delete')}</button>` : ''}<button class="btn bigbtn" type="submit">✓ ${t('Simpan Rekod', 'Save record')}</button></div></form>`;
}
document.addEventListener('change', e => {
  const x = e.target.closest?.('form[data-form=mgrec]'); if (!x) return; const E = x.elements, su = +E.surah.value, n = SURAH_AYAT[su - 1];
  if (e.target.name === 'surah' && su) { E.ayat_from.value = 1; E.ayat_to.value = n; E.ayat_from.max = E.ayat_to.max = n; $('#ayatmax', x).textContent = t(`Surah ini ada ${n} ayat.`, `This surah has ${n} ayat.`); }
  if ((e.target.name === 'surah' || e.target.name === 'ayat_from') && su && E.ayat_from.value >= 1 && +E.ayat_from.value <= n) E.page.value = quranPage(su, E.ayat_from.value);
  if (e.target.name === 'status') $('#whybox', x).hidden = e.target.value !== 'tangguh';
});
async function tRecord(kind, s) {
  G.recs = await DB.list('mg_records', { eq: { student_id: s.id, kind }, order: RORD }); const x = sumOf(s.id), h = kind === 'hafazan';
  return `${back('#/' + kind, 'Pilih murid lain', 'Choose another student')}<div class="pagehead childline">${photo(s)}<div><h1>${KIND[kind][0]} ${t(MSEC[kind][0], MSEC[kind][1])}: ${esc(s.name)}</h1><p>${t('Isi selepas kelas, kemudian tekan Simpan Rekod.', 'Fill this in after class, then press Save record.')}</p></div></div>${recForm(kind, s)}
  <section class="card">${goalBar(kind, h ? x.h_month || 0 : x.m_month || 0, (h ? x.h_target : x.m_target) || 0)}</section>
  <section class="card list"><h2>${t('Rekod terdahulu', 'Earlier records')}</h2><p class="muted">${t('Tekan emoji untuk menukar prestasi dengan segera.', 'Press an emoji to change the performance straight away.')}</p>${longList(G.recs.map(r => recRow(r, true)), 10) || `<p class="empty">${t('Belum ada rekod.', 'No records yet.')}</p>`}</section>`;
}
const saveOr = async (p, ms, en) => { try { return await p(); } catch (e) { if (e.message === 'SERVER') { console.error(e); throw Error(t(ms, en)); } throw e; } };
F.mgrec = async x => {
  const v = vals(x), k = x.dataset.kind, su = +v.surah, a = +v.ayat_from, b = +v.ayat_to;
  if (!su || a < 1 || b < a || b > SURAH_AYAT[su - 1]) throw Error('BAD_AYAT');
  if (!v.rating && v.status !== 'tangguh') throw Error(t('Pilih prestasi: 😄, 😐 atau 😫.', 'Choose the performance: 😄, 😐 or 😫.'));
  const row = { surah: su, ayat_from: a, ayat_to: b, page: +v.page || null, date: v.date, rating: v.rating || null, status: v.status, reason: v.status === 'tangguh' ? v.reason || null : null, remarks: v.remarks || null, ...(k === 'murajaah' ? { repeats: +v.repeats || null } : {}) };
  await saveOr(() => x.dataset.id ? DB.update('mg_records', x.dataset.id, row) : DB.insert('mg_records', { ...row, student_id: x.dataset.sid, kind: k }), 'Rekod tidak berjaya disimpan. Sila cuba sekali lagi.', 'The record was not saved. Please try again.');
  closeModal(); toast(k === 'hafazan' ? t('Rekod hafazan berjaya disimpan.', 'Memorisation record saved.') : t('Rekod murajaah berjaya disimpan.', 'Revision record saved.')); await render();
};

// ---------- Student form ----------
function studentForm(s = {}) {
  const inp = (k, ms, en, v, x = '') => `<div class="field half"><label for="g_${k}">${t(ms, en)}</label><input id="g_${k}" name="${k}" value="${esc(v ?? '')}" ${x}></div>`, cls = [...new Set(G.students.map(x => x.class_name).filter(Boolean))];
  modal(s.id ? t('Sunting maklumat murid', 'Edit student details') : t('Tambah Murid', 'Add student'), `<form class="form" data-form="mgstudent" data-id="${esc(s.id || '')}">${inp('name', 'Nama murid *', 'Student name *', s.name, 'required maxlength="80"')}${inp('age', 'Umur', 'Age', s.id ? ageOf(s) : '', 'type="number" min="2" max="100" inputmode="numeric"')}${inp('class_name', 'Kelas / kumpulan', 'Class / group', s.class_name, 'maxlength="60" list="gcls"')}<datalist id="gcls">${cls.map(c => `<option value="${esc(c)}">`).join('')}</datalist>${inp('guardian_name', 'Nama ibu bapa / penjaga', 'Parent / guardian name', s.guardian_name, 'maxlength="80"')}${inp('registered_on', 'Tarikh daftar', 'Date joined', s.registered_on || today(), 'type="date" required')}
  <div class="field"><label for="g_photo">${t('Gambar murid (pilihan)', 'Student photo (optional)')}</label><input id="g_photo" type="file" data-bucket="murid" accept=".jpg,.jpeg,.png,.webp"><small class="muted">${sizeHint()} · ${t('JPG, PNG atau WEBP. Gambar dikecilkan supaya cepat dibuka.', 'JPG, PNG or WEBP. The photo is resized so it opens quickly.')}</small></div>
  <label class="check"><input type="checkbox" name="active" ${s.active === false ? '' : 'checked'}> ${t('Murid masih aktif belajar', 'Student is still attending')}</label><div class="row end">${s.id ? `<button type="button" class="btn outline red" data-act="mgStuDel" data-id="${esc(s.id)}">${t('Padam murid', 'Delete student')}</button>` : ''}<button class="btn" type="submit">${t('Simpan', 'Save')}</button></div></form>`);
}
async function smallPhoto(file) { // profile pictures are shown small, so keep them at 640 px; the original must already pass the 15 MB rule
  try { const b = await createImageBitmap(file), k = Math.min(1, 640 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); const o = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); return o && o.size < file.size ? new File([o], 'gambar.jpg', { type: 'image/jpeg' }) : file; } catch { throw Error(t('Gambar ini tidak dapat dibuka. Sila pilih gambar lain.', 'This picture cannot be opened. Please choose another.')); }
}
F.mgstudent = async x => {
  const v = vals(x), old = byId(x.dataset.id), id = old?.id || uid(), file = $('#g_photo').files[0]; let path = null;
  if (file) { checkFile(file, 'murid'); const p = await smallPhoto(file); path = await DB.upload('murid', `${id}/${uid()}-${cleanName(p.name)}`, p); }
  const age = v.age === '' ? null : +v.age, row = { name: v.name, birth_year: age === null ? null : old && age === ageOf(old) ? old.birth_year : new Date().getFullYear() - age, class_name: v.class_name || null, guardian_name: v.guardian_name || null, registered_on: v.registered_on, active: x.elements.active.checked, ...(path ? { photo_path: path } : {}) };
  try { await (old ? DB.update('mg_students', id, row) : DB.insert('mg_students', { id, ...row })); } catch (e) { if (path) await DB.removeFile('murid', path).catch(() => {}); throw e; }
  if (path && old?.photo_path) await DB.removeFile('murid', old.photo_path).catch(() => {});
  closeModal(); toast(t('Maklumat murid berjaya disimpan.', 'Student details saved.')); if (old) await render(); else location.hash = '#/murid/' + encodeURIComponent(id);
};

// ---------- Targets, ranking, attendance, comments ----------
const mNav = (n, act) => `<div class="toolbar mnav"><button class="btn outline small" data-act="${act}" data-d="-1" aria-label="${t('Bulan sebelum', 'Previous month')}">←</button><b>${mname(monthOf(n))}</b><button class="btn outline small" data-act="${act}" data-d="1" aria-label="${t('Bulan selepas', 'Next month')}">→</button></div>`;
function tGoals() {
  const h = head('Sasaran Bulanan', 'Monthly targets', 'Tulis bilangan ayat untuk setiap murid, kemudian tekan Simpan.', 'Enter the number of ayat for each student, then press Save.', mNav(SM, 'mgMonth')); if (!active().length) return h + noStudents();
  const inp = (s, k, v) => `<div class="field"><label for="t_${k}_${s.id}">${t(k === 'hafazan' ? 'Sasaran hafazan (ayat)' : 'Sasaran murajaah (ayat)', k === 'hafazan' ? 'Memorisation target (ayat)' : 'Revision target (ayat)')}</label><input id="t_${k}_${s.id}" name="${k}|${s.id}" type="number" inputmode="numeric" min="0" max="20000" value="${v || ''}" data-old="${v || ''}"></div>`;
  return `${h}<form data-form="mggoals">${active().map(s => { const x = sumOf(s.id); return `<section class="card goalcard"><div class="childline">${photo(s)}<h2>${esc(s.name)}</h2></div><div class="grid two flat"><div>${inp(s, 'hafazan', x.h_target)}${goalBar('hafazan', x.h_month || 0, x.h_target || 0)}</div><div>${inp(s, 'murajaah', x.m_target)}${goalBar('murajaah', x.m_month || 0, x.m_target || 0)}</div></div></section>`; }).join('')}<div class="row end sticky"><button type="button" class="btn outline" data-act="mgCopy">${t('Guna sasaran bulan sebelumnya', 'Use the previous month’s targets')}</button><button class="btn bigbtn" type="submit">✓ ${t('Simpan Sasaran', 'Save targets')}</button></div></form>`;
}
F.mggoals = async x => {
  const m = monthOf(SM), ch = $$('input', x).filter(i => +i.value !== +i.dataset.old);
  await Promise.all(ch.map(i => { const [k, s] = i.name.split('|'), id = `${s}:${k}:${m}`; return +i.value ? DB.upsert('mg_targets', { id, student_id: s, kind: k, month: m, ayat: +i.value }) : DB.remove('mg_targets', id); }));
  toast(t('Sasaran berjaya disimpan.', 'Targets saved.')); await render();
};
function tRank() {
  const k = RK.kind[0], f1 = { month: '_month', prev: '_prev', all: '_total' }[RK.when], l = active().map(s => [s, sumOf(s.id)[k + f1] || 0]).sort((a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name)), on = l.filter(x => x[1] > 0), off = l.filter(x => !x[1]), tab = (g, v, l) => `<button data-act="mgRank" data-g="${g}" data-v="${v}" class="${RK[g] === v ? 'on' : ''}" aria-pressed="${RK[g] === v}">${l}</button>`; let pos = 0, prev = null;
  return `${head('Ranking', 'Ranking', 'Raikan usaha setiap murid. Hanya rekod selesai dikira.', 'Celebrate every student’s effort. Only completed records count.')}<div class="tabs">${tab('kind', 'hafazan', '📖 ' + t('Hafazan', 'Memorisation'))}${tab('kind', 'murajaah', '🔁 ' + t('Murajaah', 'Revision'))}</div><div class="levels">${tab('when', 'month', t('Bulan ini', 'This month'))}${tab('when', 'prev', t('Bulan lepas', 'Last month'))}${tab('when', 'all', t('Keseluruhan', 'All time'))}</div>
  ${on.length ? `<section class="card list">${on.map(([s, n], i) => { if (n !== prev) { pos = i + 1; prev = n; } return `<div class="item rank r${pos}"><span class="medal">${['🥇', '🥈', '🥉'][pos - 1] || '⭐'}</span>${photo(s)}<div class="grow"><strong>${esc(s.name)}</strong><small>${pos <= 3 ? t('Tempat ke-', 'Place ') + pos : t('Teruskan usaha!', 'Keep going!')}</small></div><b>${n} ayat</b></div>`; }).join('')}</section>` : none('🏅', 'Belum ada rekod selesai untuk tempoh ini.', 'No completed records for this period yet.')}${off.length && on.length ? `<p class="muted">🌱 ${t('Jom mula: ', 'Ready to start: ')}${off.map(x => esc(x[0].name)).join(', ')}</p>` : ''}`;
}
async function tAttend() {
  KD ||= today(); const h = head('Kehadiran', 'Attendance', 'Tekan Hadir atau Tidak hadir. Rekod disimpan serta-merta.', 'Press Present or Absent. It is saved straight away.'); if (!active().length) return h + noStudents();
  G.att = Object.fromEntries((await DB.list('mg_attendance', { eq: { date: KD }, order: 'date.desc' })).map(a => [a.student_id, a]));
  return `${h}<div class="toolbar"><label for="kd"><b>${t('Tarikh kelas', 'Class date')}</b></label><input id="kd" type="date" max="${today()}" value="${KD}"><button class="btn outline" data-act="mgAllHere">✓ ${t('Semua hadir', 'Everyone present')}</button></div><section class="card list">${active().map(s => { const a = G.att[s.id], b = (v, l) => `<button class="pickbtn ${v}" data-act="mgHere" data-id="${esc(s.id)}" data-v="${v}" aria-pressed="${a?.status === v}">${l}</button>`; return `<div class="item">${photo(s)}<div class="grow"><strong>${esc(s.name)}</strong><small>${a ? '' : t('Belum ditanda', 'Not marked')}</small>${a?.status === 'tidak' ? `<input class="notein" data-note="${esc(s.id)}" maxlength="200" value="${esc(a.note || '')}" placeholder="${t('Sebab atau catatan (pilihan)', 'Reason or note (optional)')}" aria-label="${t('Sebab atau catatan', 'Reason or note')}">` : ''}</div><div class="acts">${b('hadir', '✓ ' + t('Hadir', 'Present'))}${b('tidak', '✕ ' + t('Tidak hadir', 'Absent'))}</div></div>`; }).join('')}</section>`;
}
const setHere = (s, status, note = null) => DB.upsert('mg_attendance', { id: `${s}:${KD}`, student_id: s, date: KD, status, note });
document.addEventListener('change', async e => {
  if (e.target.id === 'kd' && e.target.value) { KD = e.target.value > today() ? today() : e.target.value; render(); }
  if (e.target.id === 'repm') { REPM = e.target.value; render(); }
  const s = e.target.dataset?.note; if (s) try { await setHere(s, 'tidak', e.target.value.trim() || null); toast(t('Catatan disimpan.', 'Note saved.')); } catch (x) { fail(x); }
});
async function tComment(s) {
  G.com = await DB.list('mg_comments', { eq: { student_id: s.id } });
  return `${back('#/komen', 'Pilih murid lain', 'Choose another student')}<div class="pagehead childline">${photo(s)}<div><h1>${t('Komen untuk', 'Comment for')} ${esc(s.name)}</h1><p>${t('Ibu bapa yang dipautkan akan nampak komen ini.', 'Linked parents will see this comment.')}</p></div></div><form class="card recform" data-form="mgcom" data-sid="${esc(s.id)}"><div class="epick" role="radiogroup">${Object.entries(CK).map(([k, v], i) => `<label><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${v[0]}</span><b>${t(v[1], v[2])}</b></label>`).join('')}</div><div class="field"><label for="cb">${t('Komen', 'Comment')}</label><textarea id="cb" name="body" rows="3" maxlength="1000" required></textarea></div><div class="row end"><button class="btn bigbtn" type="submit">✓ ${t('Simpan Komen', 'Save comment')}</button></div></form><section class="card list"><h2>${t('Komen terdahulu', 'Earlier comments')}</h2>${longList(G.com.map(x => `<div class="item"><span class="bubble">${CK[x.kind][0]}</span><div class="grow"><strong>${t(CK[x.kind][1], CK[x.kind][2])}</strong><small>${fdate(x.created_at)}</small><p>${nl(x.body)}</p></div><button class="btn outline small red" data-act="mgComDel" data-id="${esc(x.id)}">${t('Padam', 'Delete')}</button></div>`)) || `<p class="empty">${t('Belum ada komen.', 'No comments yet.')}</p>`}</section>`;
}
F.mgcom = async x => { const v = vals(x); if (!v.body) throw Error('BAD_INPUT'); await DB.insert('mg_comments', { student_id: x.dataset.sid, kind: v.kind, body: v.body }); toast(t('Komen berjaya disimpan.', 'Comment saved.')); await render(); };

// ---------- Parents ----------
const siteUrl = h => new URL((ADMIN ? '../' : './') + h, document.baseURI).href;
function linkRow(l, pr, s) {
  const p = pr.find(x => x.id === l.user_id), kid = l.kind === 'murid';
  return `<div class="item"><span class="bubble">${kid ? '🧒' : '👪'}</span><div class="grow"><strong>${esc(kid ? t('Akaun murid', 'Student account') : p?.name || '–')}</strong><small>${esc([s?.name, p?.contact, t('sejak ', 'since ') + fdate(l.created_at)].filter(Boolean).join(' · '))}</small></div><span class="status ${l.status === 'lulus' ? '' : 'pending'}">${l.status === 'lulus' ? t('Dipautkan', 'Linked') : t('Menunggu kelulusan', 'Waiting for approval')}</span><div class="acts">${l.status === 'lulus' ? '' : `<button class="btn small" data-act="mgLinkOk" data-id="${esc(l.id)}">${t('Luluskan', 'Approve')}</button>`}${kid || p?.role !== 'penjaga' ? '' : `<button class="btn outline small" data-act="mgReset" data-id="${esc(l.user_id)}" data-n="${esc(p.name)}">${t('Kata laluan baharu', 'New password')}</button>`}<button class="btn outline small red" data-act="mgLinkDel" data-id="${esc(l.id)}">${l.status === 'lulus' ? t('Putuskan pautan', 'Unlink') : t('Tolak', 'Decline')}</button></div></div>`;
}
const codeRow = (c, s) => `<div class="item"><span class="bubble">🔑</span><div class="grow"><strong class="code">${esc(c.code)}</strong><small>${esc(s?.name || '')} · ${c.kind === 'murid' ? t('kod murid', 'student code') : t('kod ibu bapa', 'parent code')} · ${t('sah hingga ', 'valid until ')}${fdate(c.expires_at)}</small></div><div class="acts"><button class="btn outline small" data-act="mgShare" data-c="${esc(c.code)}" data-k="${c.kind}" data-id="${esc(c.student_id)}">${t('Hantar kod', 'Send code')}</button><button class="btn outline small red" data-act="mgCodeDel" data-id="${esc(c.id)}">${t('Padam', 'Delete')}</button></div></div>`;
async function tParents() {
  const [links, codes, pr] = await Promise.all([DB.list('mg_links'), DB.list('mg_codes'), DB.list('profiles')]), live = codes.filter(x => !x.used_at && new Date(x.expires_at) > Date.now()), par = links.filter(l => l.kind === 'penjaga'), wait = par.filter(l => l.status !== 'lulus'), ok = par.filter(l => l.status === 'lulus');
  return `${head('Ibu Bapa / Penjaga', 'Parents / Guardians', 'Ibu bapa hanya boleh melihat anak yang dipautkan.', 'Parents can only see the children linked to them.')}${active().length ? `<section class="card"><h2>🔗 ${t('Pautkan Akaun Ibu Bapa', 'Link a parent account')}</h2><p>${t('1. Pilih murid. 2. Jana kod. 3. Hantar kod kepada ibu bapa secara peribadi.', '1. Choose the student. 2. Create a code. 3. Send it to the parent privately.')}</p><div class="toolbar"><select id="cs" aria-label="${t('Murid', 'Student')}">${active().map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select><button class="btn" data-act="mgCode" data-k="penjaga">${t('Jana kod', 'Create code')}</button></div></section>` : noStudents()}
  ${wait.length ? `<section class="card list"><h2>${t('Menunggu kelulusan', 'Waiting for approval')}</h2>${wait.map(l => linkRow(l, pr, byId(l.student_id))).join('')}</section>` : ''}<section class="card list"><h2>${t('Ibu bapa yang dipautkan', 'Linked parents')}</h2>${ok.map(l => linkRow(l, pr, byId(l.student_id))).join('') || `<p class="empty">${t('Belum ada ibu bapa yang dipautkan.', 'No linked parents yet.')}</p>`}</section>${live.length ? `<section class="card list"><h2>${t('Kod belum digunakan', 'Unused codes')}</h2>${live.map(c => codeRow(c, byId(c.student_id))).join('')}</section>` : ''}`;
}
function shareCode(code, kind, s) {
  const kid = kind === 'murid', url = siteUrl(kid ? '#/mengaji' : '#/ibubapa'), msg = kid ? t(`Assalamualaikum ${s.name}. Buka ${url} dan masukkan kod ini: ${code}`, `Assalamualaikum ${s.name}. Open ${url} and enter this code: ${code}`) : t(`Assalamualaikum. Ikuti kemajuan mengaji ${s.name} di NafisClass.\n1. Buka ${url}\n2. Tekan "Daftar"\n3. Masukkan kod anak: ${code}\nKod ini untuk anda sahaja.`, `Assalamualaikum. Follow ${s.name}'s Quran progress on NafisClass.\n1. Open ${url}\n2. Press "Register"\n3. Enter the child code: ${code}\nThis code is for you only.`);
  modal(t('Kod untuk ', 'Code for ') + s.name, `<p class="codebig code">${esc(code)}</p><p>${t('Kod ini boleh digunakan sekali sahaja dan sah selama 14 hari.', 'This code works once and is valid for 14 days.')}</p><div class="field"><label for="cm">${t('Mesej sedia untuk dihantar', 'Message ready to send')}</label><textarea id="cm" rows="6" readonly>${esc(msg)}</textarea></div><div class="row end"><a class="btn outline" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(msg)}">${t('Buka WhatsApp', 'Open WhatsApp')}</a><button class="btn" data-act="mgCopyMsg">${t('Salin mesej', 'Copy message')}</button></div>`);
}

// ---------- Reports ----------
async function tReport(s) {
  const c = await loadChild(s.id), from = REPM === 'all' ? '1900-01-01' : monthOf(-REPM), inR = r => r.date >= from, months = [...new Set([...c.recs.map(r => r.date.slice(0, 7) + '-01'), ...c.goals.map(g => g.month)])].filter(m => m >= from).sort().reverse(), g = (k, m) => c.goals.find(x => x.kind === k && x.month === m)?.ayat || 0;
  RPT = { s, recs: c.recs.filter(inR), att: c.att.filter(inR), com: c.com.filter(x => ymd(new Date(x.created_at)) >= from), months: months.map(m => ({ m, hg: g('hafazan', m), hd: doneIn(c.recs, 'hafazan', m, nextMonth(m)), mg: g('murajaah', m), md: doneIn(c.recs, 'murajaah', m, nextMonth(m)) })), th: doneIn(c.recs, 'hafazan', '1900-01-01', '2200-01-01'), tm: doneIn(c.recs, 'murajaah', '1900-01-01', '2200-01-01') };
  const pc = (d, x) => x ? Math.min(100, Math.round(100 * d / x)) + '%' : '–', tb = (hd, rows, no) => rows.length ? `<table class="table"><thead><tr>${hd.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>` : `<p class="muted">${no}</p>`;
  const recs = k => tb([t('Tarikh', 'Date'), 'Surah', t('Muka surat', 'Page'), t('Prestasi', 'Performance'), t('Status', 'Status'), t('Catatan', 'Note')], RPT.recs.filter(r => r.kind === k).map(r => [dday(r.date), esc(span(r)), r.page || '–', rateTag(r) || '–', t(...DONE[r.status]) + (r.reason ? ` (${esc(why(r))})` : ''), esc([r.repeats ? r.repeats + '×' : '', r.remarks].filter(Boolean).join(' · ')) || '–']), t('Tiada rekod dalam tempoh ini.', 'No records in this period.'));
  return `<div class="noprint">${back('#/laporan', 'Pilih murid lain', 'Choose another student')}<div class="toolbar"><label for="repm"><b>${t('Tempoh', 'Period')}</b></label><select id="repm">${[['0', 'Bulan ini', 'This month'], ['2', '3 bulan terkini', 'Last 3 months'], ['11', '12 bulan terkini', 'Last 12 months'], ['all', 'Semua rekod', 'All records']].map(([v, ...l]) => `<option value="${v}" ${REPM === v ? 'selected' : ''}>${t(...l)}</option>`).join('')}</select><button class="btn" data-act="mgPrint">🖨️ ${t('Cetak / Simpan PDF', 'Print / Save PDF')}</button><button class="btn outline" data-act="mgExcel">⬇️ ${t('Muat turun Excel', 'Download Excel')}</button></div><p class="muted">${t('Untuk PDF, tekan butang cetak dan pilih "Simpan sebagai PDF".', 'For a PDF, press print and choose "Save as PDF".')}</p></div>
  <article class="card report"><div class="row"><div><small>NafisClass · ${t('Kelas Mengaji', 'Quran class')}</small><h1>${t('Laporan Kemajuan Anak', 'Child progress report')}</h1></div><small>${dday(today())}</small></div><div class="childline">${photo(s, 1)}<div><h2>${esc(s.name)}</h2><p>${[ageOf(s) !== null ? ageOf(s) + t(' tahun', ' years old') : '', s.class_name, t('Daftar ', 'Joined ') + dday(s.registered_on), s.guardian_name ? t('Penjaga: ', 'Guardian: ') + s.guardian_name : ''].filter(Boolean).map(esc).join(' · ')}</p></div></div><div class="facts"><div><small>${t('Jumlah hafazan selesai', 'Total memorised')}</small><b>${RPT.th} ayat</b></div><div><small>${t('Jumlah murajaah selesai', 'Total revised')}</small><b>${RPT.tm} ayat</b></div><div><small>${t('Kehadiran', 'Attendance')}</small><b>${RPT.att.filter(a => a.status === 'hadir').length} / ${RPT.att.length}</b></div></div>
  <h3>${t('Sasaran dan pencapaian bulanan', 'Monthly targets and achievements')}</h3>${tb([t('Bulan', 'Month'), t('Hafazan (selesai / sasaran)', 'Memorisation (done / target)'), '%', t('Murajaah (selesai / sasaran)', 'Revision (done / target)'), '%'], RPT.months.map(x => [mname(x.m), `${x.hd} / ${x.hg || '–'}`, pc(x.hd, x.hg), `${x.md} / ${x.mg || '–'}`, pc(x.md, x.mg)]), t('Belum ada data.', 'No data yet.'))}
  <h3>${t('Rekod Hafazan', 'Memorisation records')}</h3>${recs('hafazan')}<h3>${t('Rekod Murajaah', 'Revision records')}</h3>${recs('murajaah')}<h3>${t('Komen Guru', 'Teacher comments')}</h3>${RPT.com.map(x => `<p>${CK[x.kind][0]} ${nl(x.body)} <small class="muted">(${fdate(x.created_at)})</small></p>`).join('') || `<p class="muted">${t('Tiada komen dalam tempoh ini.', 'No comments in this period.')}</p>`}</article>`;
}
// A small real .xlsx writer: an uncompressed zip holding the workbook's XML parts.
function makeXlsx(sheets) {
  const en = new TextEncoder(), X = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), col = i => String.fromCharCode(65 + i), H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/', P = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  const files = [['[Content_Types].xml', `${H}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${P}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${P}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${P}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${NS}package/2006/relationships"><Relationship Id="rId1" Type="${NS}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${X(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${NS}package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${NS}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${NS}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${H}<styleSheet xmlns="${NS}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, `${H}<worksheet xmlns="${NS}spreadsheetml/2006/main"><cols>${s.rows.reduce((m, r) => { r.forEach((c, j) => m[j] = Math.min(60, Math.max(m[j] || 10, String(c ?? '').length + 3))); return m; }, []).map((w, j) => `<col min="${j + 1}" max="${j + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${s.rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => c === null || c === undefined || c === '' ? '' : typeof c === 'number' ? `<c r="${col(x)}${y + 1}"><v>${c}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"${y ? '' : ' s="1"'}><is><t xml:space="preserve">${X(c)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`])];
  const T = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; }, le = (...a) => a.flatMap(([v, n]) => Array.from({ length: n }, (_, i) => v >>> 8 * i & 255)), out = [], dir = []; let off = 0;
  for (const [name, txt] of files) { const n = en.encode(name), d = en.encode(txt), h = le([20, 2], [2048, 2], [0, 2], [0, 2], [33, 2], [crc(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]); out.push(new Uint8Array([80, 75, 3, 4, ...h]), n, d); dir.push(new Uint8Array([80, 75, 1, 2, 20, 0, ...h, ...le([0, 2], [0, 2], [0, 2], [0, 4], [off, 4])]), n); off += 30 + n.length + d.length; }
  const size = dir.reduce((s, x) => s + x.length, 0); return new Blob([...out, ...dir, new Uint8Array([80, 75, 5, 6, ...le([0, 4], [files.length, 2], [files.length, 2], [size, 4], [off, 4], [0, 2])])], { type: MIME.xlsx });
}
function reportXlsx() {
  const { s } = RPT, rec = k => [[t('Tarikh', 'Date'), 'Surah', t('Dari ayat', 'From ayat'), t('Hingga ayat', 'To ayat'), t('Muka surat', 'Page'), t('Prestasi', 'Performance'), 'Status', t('Sebab', 'Reason'), ...(k === 'murajaah' ? [t('Kali ulang', 'Repetitions')] : []), t('Catatan', 'Note')], ...RPT.recs.filter(r => r.kind === k).map(r => [r.date, surahName(r.surah), r.ayat_from, r.ayat_to, r.page, RATE[r.rating] ? t(RATE[r.rating][1], RATE[r.rating][2]) : '', t(...DONE[r.status]), why(r), ...(k === 'murajaah' ? [r.repeats] : []), r.remarks])];
  return makeXlsx([{ name: t('Maklumat', 'Details'), rows: [[t('Laporan Kemajuan Anak', 'Child progress report')], [t('Nama', 'Name'), s.name], [t('Umur', 'Age'), ageOf(s)], [t('Kelas', 'Class'), s.class_name], [t('Penjaga', 'Guardian'), s.guardian_name], [t('Tarikh daftar', 'Date joined'), s.registered_on], [t('Jumlah hafazan selesai (ayat)', 'Total memorised (ayat)'), RPT.th], [t('Jumlah murajaah selesai (ayat)', 'Total revised (ayat)'), RPT.tm]] },
    { name: t('Hafazan', 'Memorisation'), rows: rec('hafazan') }, { name: t('Murajaah', 'Revision'), rows: rec('murajaah') },
    { name: t('Sasaran', 'Targets'), rows: [[t('Bulan', 'Month'), t('Sasaran hafazan', 'Memorisation target'), t('Hafazan selesai', 'Memorised'), t('Sasaran murajaah', 'Revision target'), t('Murajaah selesai', 'Revised')], ...RPT.months.map(x => [mname(x.m), x.hg || '', x.hd, x.mg || '', x.md])] },
    { name: t('Kehadiran', 'Attendance'), rows: [[t('Tarikh', 'Date'), t('Kehadiran', 'Attendance'), t('Catatan', 'Note')], ...RPT.att.map(a => [a.date, a.status === 'hadir' ? t('Hadir', 'Present') : t('Tidak hadir', 'Absent'), a.note])] },
    { name: t('Komen', 'Comments'), rows: [[t('Tarikh', 'Date'), t('Jenis', 'Type'), t('Komen', 'Comment')], ...RPT.com.map(x => [ymd(new Date(x.created_at)), t(CK[x.kind][1], CK[x.kind][2]), x.body])] }]);
}

// ---------- Teacher actions ----------
const newCode = p => { const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return p + [...crypto.getRandomValues(new Uint8Array(9))].map(b => abc[b % 32]).join(''); };
Object.assign(A, {
  mgStudent: el => studentForm(el.dataset.id ? byId(el.dataset.id) : {}),
  async mgStuDel(el) { const s = byId(el.dataset.id); if (!await ask(t(`Padam ${s.name} bersama semua rekod hafazan, murajaah, kehadiran dan komennya? Tindakan ini tidak boleh dibatalkan. Jika murid hanya berhenti, matikan "masih aktif" sahaja.`, `Delete ${s.name} with all their memorisation, revision, attendance and comments? This cannot be undone. If the student only stopped attending, untick "still attending" instead.`), t('Padam murid', 'Delete student'))) return; await DB.remove('mg_students', s.id); if (s.photo_path) await DB.removeFile('murid', s.photo_path).catch(() => {}); toast(t('Murid telah dipadam.', 'Student deleted.')); if (location.hash === '#/murid') await render(); else location.hash = '#/murid'; },
  async mgRate(el) { const v = el.getAttribute('aria-pressed') === 'true' ? null : el.dataset.r; await saveOr(() => DB.update('mg_records', el.dataset.id, { rating: v }), 'Rekod tidak berjaya disimpan. Sila cuba sekali lagi.', 'The record was not saved. Please try again.'); const r = G.recs?.find(x => x.id === el.dataset.id); if (r) r.rating = v; $$('button', el.parentElement).forEach(b => b.setAttribute('aria-pressed', b.dataset.r === v)); toast(v ? `${RATE[v][0]} ${t(RATE[v][1], RATE[v][2])}` : t('Prestasi dikosongkan.', 'Performance cleared.')); },
  async mgEdit(el) {
    const r = G.recs.find(x => x.id === el.dataset.id), h = await DB.list('mg_history', { eq: { record_id: r.id }, order: 'changed_at.desc' });
    modal(t(MSEC[r.kind][0], MSEC[r.kind][1]), recForm(r.kind, byId(r.student_id), r) + (h.length ? `<details class="more"><summary>${t('Sejarah perubahan', 'Change history')} (${h.length})</summary>${h.map(x => `<div class="item"><div class="grow"><strong>${esc(span(x.old))} ${RATE[x.old.rating]?.[0] || ''}</strong><small>${t(...DONE[x.old.status])}${x.old.remarks ? ' · ' + esc(x.old.remarks) : ''} · ${t('ditukar pada ', 'changed on ')}${fdt(x.changed_at)}</small></div></div>`).join('')}</details>` : ''), { wide: true });
  },
  async mgDel(el) { if (!await ask(t('Padam rekod ini?', 'Delete this record?'), t('Padam', 'Delete'))) return; await DB.remove('mg_records', el.dataset.id); toast(t('Rekod telah dipadam.', 'Record deleted.')); await render(); },
  mgMonth(el) { SM += +el.dataset.d; return render(); },
  async mgCopy() { const p = Object.fromEntries((await DB.rpc('mg_summary', { p_month: monthOf(SM - 1) })).map(x => [x.student_id, x])); let n = 0; $$('form[data-form=mggoals] input').forEach(i => { const [k, s] = i.name.split('|'), v = p[s]?.[k[0] + '_target']; if (v && !i.value) { i.value = v; n++; } }); toast(n ? t('Sasaran diisi. Tekan Simpan Sasaran.', 'Targets filled in. Press Save targets.') : t('Tiada sasaran bulan sebelumnya untuk diisi.', 'No earlier targets to fill in.')); },
  mgRank(el) { RK[el.dataset.g] = el.dataset.v; return render(); },
  async mgHere(el) { const { id, v } = el.dataset; if (G.att[id]?.status === v) await DB.remove('mg_attendance', G.att[id].id); else { await setHere(id, v); toast(t('Kehadiran disimpan.', 'Attendance saved.')); } await render(); },
  async mgAllHere() { const l = active().filter(s => !G.att[s.id]); await Promise.all(l.map(s => setHere(s.id, 'hadir'))); toast(t('Kehadiran disimpan.', 'Attendance saved.')); await render(); },
  async mgComDel(el) { if (!await ask(t('Padam komen ini?', 'Delete this comment?'), t('Padam', 'Delete'))) return; await DB.remove('mg_comments', el.dataset.id); await render(); },
  async mgCode(el) { const s = byId(el.dataset.id || $('#cs').value), k = el.dataset.k, code = newCode(k === 'murid' ? 'M' : 'P'); await DB.insert('mg_codes', { student_id: s.id, kind: k, code }); await render(); shareCode(code, k, s); },
  mgShare: el => shareCode(el.dataset.c, el.dataset.k, byId(el.dataset.id)),
  async mgCopyMsg() { const x = $('#cm'); try { await navigator.clipboard.writeText(x.value); } catch { x.select(); document.execCommand('copy'); } toast(t('Mesej telah disalin.', 'Message copied.')); },
  async mgCodeDel(el) { await DB.remove('mg_codes', el.dataset.id); await render(); },
  async mgLinkOk(el) { await DB.update('mg_links', el.dataset.id, { status: 'lulus' }); toast(t('Ibu bapa telah dipautkan.', 'Parent linked.')); await render(); },
  async mgLinkDel(el) { if (!await ask(t('Akaun ini tidak lagi boleh melihat rekod murid. Teruskan?', 'This account will no longer see the student’s records. Continue?'), t('Teruskan', 'Continue'))) return; await DB.remove('mg_links', el.dataset.id); await render(); },
  async mgReset(el) { if (!await ask(t(`Berikan kata laluan sementara kepada ${el.dataset.n}? Kata laluan lama tidak lagi berfungsi.`, `Give ${el.dataset.n} a temporary password? The old password will stop working.`), t('Teruskan', 'Continue'))) return; const pw = await DB.rpc('mg_reset_parent', { p_user: el.dataset.id }); modal(t('Kata laluan sementara', 'Temporary password'), `<p class="codebig code">${esc(pw)}</p><p>${t('Berikan kepada ibu bapa secara peribadi. Selepas log masuk, mereka boleh menukarnya. Kata laluan ini tidak akan dipaparkan lagi.', 'Give it to the parent privately. They can change it after signing in. It will not be shown again.')}</p>`); },
  mgPrint() { const o = document.title; document.title = `${t('Laporan', 'Report')} ${RPT.s.name} ${today()}`; print(); document.title = o; },
  mgExcel() { const a = document.createElement('a'); a.href = URL.createObjectURL(reportXlsx()); a.download = cleanName(`${t('Laporan', 'Report')} ${RPT.s.name} ${today()}.xlsx`); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast(t('Fail Excel dimuat turun.', 'Excel file downloaded.')); }
});

// ============================================================ PARENTS AND STUDENTS (public site)
const gate = (icon, title, body) => `<div class="auth"><div class="card"><div class="logo">${icon}</div><h1>${title}</h1>${body}</div></div>`;
const otherAccount = () => `<p>${t('Anda sedang menggunakan akaun lain', 'You are using another account')}: <b>${esc(ME.name || '')}</b>. ${t('Log keluar dahulu untuk masuk ke bahagian ini.', 'Sign out first to enter this section.')}</p><button class="btn full" data-act="logout">${t('Log keluar', 'Sign out')}</button>${ME.role === 'admin' ? `<a class="btn outline full" href="admin/index.html#/mengaji">${t('Urus Kelas Mengaji', 'Manage the Quran class')}</a>` : ''}`;
const loginId = s => { s = s.trim(); if (s.includes('@')) return s.toLowerCase(); let d = s.replace(/\D/g, ''); if (d.startsWith('0')) d = '6' + d; if (d.length < 9 || d.length > 15) throw Error(t('Sila isi e-mel atau nombor telefon yang betul.', 'Please enter a correct email or phone number.')); return `p${d}@${window.NAFIS.adminDomain}`; };
const demoOnly = () => none('🧪', 'Bahagian ini memerlukan pangkalan data sebenar dan tidak tersedia dalam mod demo.', 'This section needs the real database and is not available in demo mode.');
let PTAB = 'in';
async function loadNotes() { NOTES = DB.live && ME && (ME.role === 'penjaga' || ME.role === 'murid' || ME.role === 'guru') ? await DB.list('mg_notices', { limit: 40 }).catch(() => []) : []; }
const freshNotes = () => NOTES.some(n => new Date(n.created_at) > new Date(ME?.seen_at || 0));
function noteCard(n) {
  const c = esc(byId(n.student_id)?.name || t('Anak', 'Child')), i = n.info || {}, w = i.surah ? ` ${esc(surahName(i.surah))} ${+i.from}–${+i.to}` : '';
  const x = { hafazan: ['📖', `Rekod hafazan ${c} telah dikemas kini:${w}.`, `${c}'s memorisation record was updated:${w}.`], murajaah: ['🔁', `Rekod murajaah ${c} telah dikemas kini:${w}.`, `${c}'s revision record was updated:${w}.`], sasaran_hafazan: ['🎉', `Tahniah! ${c} mencapai sasaran hafazan bulanan.`, `Well done! ${c} reached the monthly memorisation target.`], sasaran_murajaah: ['🎉', `Tahniah! ${c} mencapai sasaran murajaah bulanan.`, `Well done! ${c} reached the monthly revision target.`], komen: ['💌', `Guru telah memberikan komen baharu untuk ${c}.`, `The teacher left a new comment for ${c}.`], kehadiran: ['📅', `Kehadiran ${c} telah dikemas kini${i.date ? ' (' + dday(i.date) + ')' : ''}.`, `${c}'s attendance was updated${i.date ? ' (' + dday(i.date) + ')' : ''}.`] }[n.type]; if (!x) return '';
  return `<div class="item"><span class="bubble">${x[0]}</span><div class="grow"><strong>${t(x[1], x[2])}</strong><small>${fdt(n.created_at)}</small></div></div>`;
}
const linkForm = () => `<form data-form="plink" class="card linkform"><h2>🔗 ${t('Pautkan Anak', 'Link a child')}</h2><p>${t('Masukkan kod yang diberikan oleh cikgu.', 'Enter the code given by the teacher.')}</p><div class="toolbar"><input name="code" required autocomplete="off" autocapitalize="characters" placeholder="${t('Kod anak', 'Child code')}" aria-label="${t('Kod anak', 'Child code')}"><button class="btn" type="submit">${t('Pautkan', 'Link')}</button></div></form>`;
async function viewParent(id) {
  if (!DB.live) return demoOnly();
  if (ME?.role === 'murid') return gate('👪', t('Ibu Bapa / Penjaga', 'Parents / Guardians'), otherAccount());
  if (!ME) {
    const li = `<div class="field"><label for="pl">${t('E-mel atau nombor telefon', 'Email or phone number')}</label><input id="pl" name="login" autocomplete="username" required maxlength="120"></div>`;
    return gate('👪', t('Ibu Bapa / Penjaga', 'Parents / Guardians'), `<p>${t('Ikuti kemajuan mengaji anak anda di sini.', 'Follow your child’s Quran progress here.')}</p><div class="tabs"><button class="${PTAB === 'in' ? 'on' : ''}" data-act="ptab" data-t="in">${t('Log masuk', 'Sign in')}</button><button class="${PTAB === 'up' ? 'on' : ''}" data-act="ptab" data-t="up">${t('Daftar', 'Register')}</button></div>` + (PTAB === 'in' ? `<form data-form="pin">${li}${pwField('pp', 'current-password', 'Kata laluan', 'Password')}<button class="btn full bigbtn" type="submit">${t('Log masuk', 'Sign in')}</button></form><p class="muted">${t('Lupa kata laluan? Minta kata laluan sementara daripada cikgu.', 'Forgot your password? Ask the teacher for a temporary one.')}</p>` : `<form data-form="pup"><div class="field"><label for="pn">${t('Nama anda', 'Your name')}</label><input id="pn" name="name" maxlength="80" autocomplete="name" required></div>${li}${pwField('pp', 'new-password', 'Kata laluan (sekurang-kurangnya 10 aksara)', 'Password (at least 10 characters)', 1)}<div class="field"><label for="pc">${t('Kod anak daripada cikgu', 'Child code from the teacher')}</label><input id="pc" name="code" autocomplete="off" autocapitalize="characters"><small class="muted">${t('Belum ada kod? Biarkan kosong dan masukkan kemudian.', 'No code yet? Leave it empty and add it later.')}</small></div><button class="btn full bigbtn" type="submit">${t('Daftar', 'Register')}</button></form>`));
  }
  await loadNotes();
  if (id) { G.students = await DB.list('mg_students', { order: 'name.asc' }); const c = await loadChild(id); shell(); return c ? `${back('#/ibubapa', 'Anak-anak saya', 'My children')}${childHead(c.s)}${childBody(c)}` : notFound(); }
  const [links] = await Promise.all([DB.list('mg_links', { eq: { user_id: ME.id } }), loadG()]); shell(); const wait = links.filter(l => l.status !== 'lulus').length;
  return `<section class="welcome slim">${SCENE}<div><span class="eyebrow">Assalamualaikum, ${esc(ME.name)} 👋</span><h1>${t('Selamat kembali!', 'Welcome back!')}</h1><p>${t('Tekan nama anak untuk melihat kemajuannya.', 'Press your child’s name to see their progress.')}</p></div></section>${wait ? `<div class="notice">⏳ ${wait} ${t('permohonan sedang menunggu kelulusan cikgu.', 'request(s) waiting for the teacher’s approval.')}</div>` : ''}
  <h2 class="sec">${t('Anak-anak saya', 'My children')}</h2>${G.students.length ? `<div class="grid two">${G.students.map(s => { const x = sumOf(s.id), r = G.last.hafazan[s.id]; return `<a class="card kid" href="#/ibubapa/${encodeURIComponent(s.id)}"><div class="childline">${photo(s, 1)}<div class="grow"><h3>${esc(s.name)}</h3><small>${r ? `${t('Hafazan terkini', 'Latest memorisation')}: ${esc(span(r))} ${RATE[r.rating]?.[0] || ''}` : t('Belum ada rekod', 'No records yet')}</small></div><span class="go" aria-hidden="true">›</span></div>${goalBar('hafazan', x.h_month || 0, x.h_target || 0)}${goalBar('murajaah', x.m_month || 0, x.m_target || 0)}<span class="btn full">${t('Lihat kemajuan', 'See progress')}</span></a>`; }).join('')}</div>` : wait ? '' : none('👨‍👩‍👧', 'Belum ada anak dipautkan. Masukkan kod daripada cikgu di bawah.', 'No children linked yet. Enter the teacher’s code below.')}
  ${NOTES.length ? `<h2 class="sec">${t('Berita terkini', 'Latest news')}</h2><section class="card list">${longList(NOTES.map(noteCard).filter(Boolean), 5)}</section>` : ''}<h2 class="sec">${t('Akaun saya', 'My account')}</h2>${linkForm()}${ME.role === 'penjaga' ? `<details class="card"><summary>${t('Tukar kata laluan', 'Change password')}</summary><form data-form="ppw" class="form"><input type="text" name="username" autocomplete="username" value="${esc(ME.contact || '')}" hidden><div class="field half"><label for="po">${t('Kata laluan semasa', 'Current password')}</label><input id="po" name="old" type="password" autocomplete="current-password" required></div><div class="field half"><label for="pq">${t('Kata laluan baharu (sekurang-kurangnya 10 aksara)', 'New password (at least 10 characters)')}</label><input id="pq" name="pw" type="password" autocomplete="new-password" minlength="10" required></div><div class="row end"><button class="btn" type="submit">${t('Tukar', 'Change')}</button></div></form></details>` : ''}`;
}
async function viewPupil() {
  if (!DB.live) return demoOnly();
  const title = t('Murid Kelas Mengaji', 'Quran class student');
  if (ME && ME.role !== 'murid') return gate('📖', title, otherAccount());
  if (!ME) return gate('📖', title, `<p>${t('Masukkan kod murid yang diberikan oleh cikgu. Anda hanya perlu buat sekali pada peranti ini.', 'Enter the student code from your teacher. You only do this once on this device.')}</p><form data-form="kin"><div class="field"><label for="kc">${t('Kod murid', 'Student code')}</label><input id="kc" name="code" required autocomplete="off" autocapitalize="characters"></div><button class="btn full bigbtn" type="submit">${t('Masuk', 'Enter')}</button></form><p class="muted">${t('Ibu bapa?', 'A parent?')} <a href="#/ibubapa">${t('Masuk di sini', 'Enter here')}</a></p>`);
  G.students = await DB.list('mg_students'); await loadNotes(); shell(); const c = G.students[0] && await loadChild(G.students[0].id); if (!c) return none('🔑', 'Akaun ini tidak lagi dipautkan. Minta kod baharu daripada cikgu.', 'This account is no longer linked. Ask your teacher for a new code.', `<button class="btn" data-act="logout">${t('Log keluar', 'Sign out')}</button>`);
  return `<div class="kidhero"><div><h1>${t('Assalamualaikum', 'Assalamualaikum')}, ${esc(c.s.name)}!</h1><p>${t('Jom lihat kemajuan mengaji kamu.', 'Let’s see your Quran progress.')}</p></div><span aria-hidden="true">🌙📖⭐</span></div>${childBody(c)}`;
}
const enterMG = async h => { ME = await DB.me(); if (!who()) LS.set('who', { name: '', school: '' }); await loadData(); if (location.hash === h) await render(); else location.hash = h; };
F.pin = async x => { const d = new FormData(x); await DB.signIn(loginId(d.get('login')), d.get('password')); const p = await DB.me(); if (!p?.role) await DB.rpc('register_parent', { p_name: d.get('login').split('@')[0], p_contact: d.get('login').trim() }); await enterMG('#/ibubapa'); };
F.pup = async x => {
  const d = new FormData(x), code = d.get('code').trim(), id = loginId(d.get('login')); if (code && !await DB.rpc('mg_code_ok', { p_code: code, p_kind: 'penjaga' })) throw Error('BAD_CODE');
  await DB.signUp(id, d.get('password')); await DB.rpc('register_parent', { p_name: d.get('name').trim(), p_contact: d.get('login').trim() });
  if (code) await linkChild(code).catch(fail); else toast(t('Akaun anda sudah siap.', 'Your account is ready.')); await enterMG('#/ibubapa');
};
async function linkChild(code) { const s = await DB.rpc('mg_link', { p_code: code }); toast(s === 'lulus' ? t('Anak berjaya dipautkan.', 'Child linked.') : t('Permohonan dihantar. Tunggu kelulusan cikgu.', 'Request sent. Please wait for the teacher’s approval.')); }
F.plink = async x => { await linkChild(vals(x).code); await render(); };
F.ppw = async x => { const d = new FormData(x); await DB.signIn(loginId(ME.contact), d.get('old')); await DB.setPassword(d.get('pw')); x.reset(); toast(t('Kata laluan telah ditukar.', 'Password changed.')); };
F.kin = async x => { // the child needs no password: the code opens an account that stays on this device
  const code = vals(x).code; if (!await DB.rpc('mg_code_ok', { p_code: code, p_kind: 'murid' })) throw Error('BAD_CODE');
  await DB.signUp(`murid.${uid()}@${window.NAFIS.adminDomain}`, uid() + uid()); try { await DB.rpc('mg_enter', { p_code: code }); } catch (e) { await DB.signOut(); throw e; } await enterMG('#/mengaji');
};
Object.assign(A, {
  ptab(el) { PTAB = el.dataset.t; return render(); },
  asPupil() { if (!who()) LS.set('who', { name: '', school: '' }); closeModal(); location.hash = '#/mengaji'; }, asParent() { if (!who()) LS.set('who', { name: '', school: '' }); closeModal(); location.hash = '#/ibubapa'; }
});
