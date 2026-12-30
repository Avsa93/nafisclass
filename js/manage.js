// Teacher workspace and admin console. One form/list engine drives every content type.
const CATS = { nota: ['Nota Pembelajaran', 'Learning Notes'], buku: ['Buku Digital', 'Digital Books'], kertas_kerja: ['Kertas Kerja', 'Worksheets'], lembaran: ['Lembaran Aktiviti', 'Activity Sheets'], peperiksaan: ['Kertas Peperiksaan', 'Examination Papers'], percubaan: ['Kertas Percubaan', 'Trial Papers'], latihan: ['Soalan Latihan', 'Practice Questions'], slaid: ['Persembahan PowerPoint', 'PowerPoint Slides'], video: ['Video Pembelajaran', 'Learning Videos'], audio: ['Audio Pembelajaran', 'Learning Audio'] };
const VIS = { umum: ['Diterbitkan', 'Published'], guru: ['Guru sahaja', 'Teachers only'], draf: ['Draf', 'Draft'] };
const SCH = { semua: ['Semua peringkat', 'All levels'], rendah: ['Sekolah Rendah', 'Primary School'], menengah: ['Sekolah Menengah', 'Secondary School'] };
const EVK = { kelas: ['Kelas', 'Class'], peperiksaan: ['Peperiksaan', 'Examination'], aktiviti: ['Aktiviti', 'Activity'], cuti: ['Cuti', 'Holiday'] };
const DK = { hadis: ['Hadis', 'Hadith'], doa: ['Doa', 'Dua'], ilmu: ['Ilmu harian', 'Daily knowledge'] };
const opt = o => () => Object.entries(o).map(([k, v]) => [k, t(...v)]);
const subjOpts = () => [['', '–'], ...D.subjects.map(s => [s.id, pick(s)])], lvlOpts = () => [['', '–'], ...D.levels.map(s => [s.id, pick(s)])];
const f = (k, ms, en, type = 'text', x = {}) => ({ k, l: [ms, en], type, ...x });
const COMMON = [f('subject_id', 'Mata pelajaran', 'Subject', 'select', { opts: subjOpts, half: 1 }), f('school', 'Peringkat sekolah', 'School level', 'select', { opts: opt(SCH), half: 1 }), f('level_id', 'Tahun / Tingkatan', 'Year / Form', 'select', { opts: lvlOpts, half: 1 })];
const VISF = f('visibility', 'Status penerbitan', 'Visibility', 'select', { opts: opt(VIS), half: 1 });
const M = {
  resources: { l: ['Bahan pembelajaran', 'Learning materials'], one: ['Muat naik bahan', 'Upload material'], file: 'resources', multi: true, vis: true,
    fields: [f('_file', 'Fail (boleh pilih lebih daripada satu)', 'Files (you can choose more than one)', 'file'), f('title', 'Tajuk', 'Title', 'text', { req: 1 }), f('description', 'Keterangan atau isi nota', 'Description or note text', 'area'), ...COMMON, f('category', 'Kategori', 'Category', 'select', { opts: opt(CATS), half: 1 }), f('link_url', 'Pautan (cth. video YouTube)', 'Link (e.g. YouTube video)', 'url', { half: 1 }), f('publish_at', 'Tarikh terbit', 'Publication date', 'datetime', { half: 1, def: () => new Date().toISOString() }), VISF],
    sub: r => [t(...(CATS[r.category] || ['', ''])), subj(r), lvl(r), r.file_path ? extOf(r.file_name).toUpperCase() + ' ' + fsize(r.file_size) : r.link_url ? t('Pautan', 'Link') : t('Nota teks', 'Text note'), '↓ ' + (r.downloads || 0)] },
  quizzes: { l: ['Kuiz', 'Quizzes'], one: ['Cipta kuiz', 'Create quiz'], vis: true, wide: true,
    fields: [f('title', 'Tajuk', 'Title', 'text', { req: 1, half: 1 }), f('title_en', 'Tajuk (Inggeris)', 'Title (English)', 'text', { half: 1 }), f('description', 'Keterangan', 'Description', 'text', { half: 1 }), f('description_en', 'Keterangan (Inggeris)', 'Description (English)', 'text', { half: 1 }), ...COMMON, f('difficulty', 'Tahap kesukaran', 'Difficulty', 'select', { opts: opt(DIFF), half: 1 }), f('timer_min', 'Pemasa (minit, 0 = tiada)', 'Timer (minutes, 0 = none)', 'number', { half: 1, def: () => 0, max: 300 }), VISF, f('randomise', 'Rawakkan susunan soalan dan jawapan', 'Shuffle questions and answers', 'bool', { def: () => true }), f('questions', 'Soalan', 'Questions', 'questions')],
    sub: r => [(r.questions || []).length + t(' soalan', ' questions'), subj(r), lvl(r), t(...DIFF[r.difficulty])] },
  question_bank: { l: ['Bank soalan', 'Question bank'], one: ['Tambah set soalan', 'Add question set'], wide: true,
    fields: [f('title', 'Nama set', 'Set name', 'text', { req: 1 }), COMMON[0], f('difficulty', 'Tahap kesukaran', 'Difficulty', 'select', { opts: opt(DIFF), half: 1 }), f('questions', 'Soalan', 'Questions', 'questions')], sub: r => [(r.questions || []).length + t(' soalan', ' questions'), subj(r), t(...DIFF[r.difficulty])] },
  assignments: { l: ['Tugasan', 'Assignments'], one: ['Cipta tugasan', 'Create assignment'], file: 'resources', vis: true,
    fields: [f('title', 'Tajuk', 'Title', 'text', { req: 1 }), f('description', 'Arahan', 'Instructions', 'area'), ...COMMON, f('due_at', 'Tarikh akhir', 'Due date', 'datetime', { half: 1 }), VISF, f('allow_file', 'Benarkan pelajar memuat naik fail', 'Let students upload a file', 'bool', { def: () => true }), f('_file', 'Lampiran (pilihan)', 'Attachment (optional)', 'file')], sub: r => [subj(r), lvl(r), t('Akhir: ', 'Due: ') + fdt(r.due_at)] },
  events: { l: ['Jadual', 'Schedule'], one: ['Tambah acara', 'Add event'], vis: true,
    fields: [f('title', 'Tajuk', 'Title', 'text', { req: 1 }), f('kind', 'Jenis', 'Type', 'select', { opts: opt(EVK), half: 1 }), f('place', 'Tempat / kelas', 'Place / class', 'text', { half: 1 }), f('start_at', 'Mula', 'Starts', 'datetime', { req: 1, half: 1 }), f('end_at', 'Tamat', 'Ends', 'datetime', { half: 1 }), COMMON[1], COMMON[2], f('description', 'Keterangan', 'Description', 'area'), VISF], sub: r => [fdt(r.start_at), t(...(EVK[r.kind] || EVK.kelas)), r.place] },
  announcements: { l: ['Pengumuman', 'Announcements'], one: ['Tulis pengumuman', 'Write announcement'], vis: true,
    fields: [f('title', 'Tajuk', 'Title', 'text', { req: 1, half: 1 }), f('title_en', 'Tajuk (Inggeris)', 'Title (English)', 'text', { half: 1 }), f('body', 'Mesej', 'Message', 'area'), f('body_en', 'Mesej (Inggeris)', 'Message (English)', 'area'), f('important', 'Penting: paparkan di bahagian atas laman utama', 'Important: show at the top of the home page', 'bool'), VISF], sub: r => [fdate(r.created_at), r.important ? t('Penting', 'Important') : ''] },
  subjects: { l: ['Mata pelajaran', 'Subjects'], one: ['Tambah mata pelajaran', 'Add subject'], order: 'sort.asc', admin: true,
    fields: [f('name', 'Nama', 'Name', 'text', { req: 1, half: 1 }), f('name_en', 'Nama (Inggeris)', 'Name (English)', 'text', { half: 1 }), f('icon', 'Ikon (emoji)', 'Icon (emoji)', 'text', { half: 1, def: () => '📘' }), f('color', 'Warna', 'Colour', 'color', { half: 1, def: () => '#e8f4ed' }), COMMON[1], f('sort', 'Susunan', 'Order', 'number', { half: 1, def: () => 50 }), f('active', 'Aktif', 'Active', 'bool', { def: () => true })], sub: r => [t(...SCH[r.school]), r.active ? '' : t('Tidak aktif', 'Inactive')] },
  levels: { l: ['Tahun dan tingkatan', 'Years and forms'], one: ['Tambah tahun / tingkatan', 'Add year / form'], order: 'sort.asc', admin: true,
    fields: [f('name', 'Nama', 'Name', 'text', { req: 1, half: 1 }), f('name_en', 'Nama (Inggeris)', 'Name (English)', 'text', { half: 1 }), f('school', 'Peringkat', 'School', 'select', { opts: () => opt(SCH)().slice(1), half: 1 }), f('sort', 'Susunan', 'Order', 'number', { half: 1, def: () => 50 }), f('active', 'Aktif', 'Active', 'bool', { def: () => true })], sub: r => [t(...SCH[r.school]), r.active ? '' : t('Tidak aktif', 'Inactive')] },
  daily: { l: ['Hadis, doa dan ilmu harian', 'Daily hadith, dua and facts'], one: ['Tambah kandungan harian', 'Add daily content'], admin: true,
    fields: [f('kind', 'Jenis', 'Type', 'select', { opts: opt(DK), half: 1 }), f('source', 'Sumber', 'Source', 'text', { half: 1 }), f('title', 'Tajuk', 'Title', 'text', { req: 1, half: 1 }), f('title_en', 'Tajuk (Inggeris)', 'Title (English)', 'text', { half: 1 }), f('arabic', 'Teks Arab', 'Arabic text', 'area', { rtl: 1 }), f('translit', 'Transliterasi', 'Transliteration'), f('body', 'Maksud / kandungan', 'Meaning / content', 'area', { req: 1 }), f('body_en', 'Maksud (Inggeris)', 'Meaning (English)', 'area'), f('active', 'Aktif', 'Active', 'bool', { def: () => true })], sub: r => [t(...DK[r.kind]), r.source, r.active ? '' : t('Tidak aktif', 'Inactive')] }
};
const subj = r => pick(D.subjects.find(s => s.id === r.subject_id)), lvl = r => pick(D.levels.find(s => s.id === r.level_id)) || (r.school && r.school !== 'semua' ? t(...SCH[r.school]) : '');
const SECTIONS = { submissions: ['Penghantaran pelajar', 'Student submissions'], results: ['Keputusan kuiz', 'Quiz results'], teachers: ['Akses guru', 'Teacher access'], students: ['Pelajar', 'Students'], storage: ['Storan', 'Storage'], logs: ['Log aktiviti', 'Activity log'], settings: ['Tetapan laman', 'Website settings'] };
const secName = s => t(...(M[s]?.l || SECTIONS[s] || ['Papan pemuka', 'Dashboard']));
const TEACHER_SECS = ['resources', 'quizzes', 'question_bank', 'assignments', 'submissions', 'results', 'events', 'announcements'];
const mbase = () => ADMIN ? '#/' : '#/guru/';
let MG = { q: '', cat: '', rows: {} };

// ---------- Lists ----------
async function viewManage(sec) {
  if (M[sec]) {
    const m = M[sec]; if (m.admin && ME.role !== 'admin') return '';
    let rows = await DB.list(sec, { order: m.order || 'created_at.desc' }); if (!ADMIN && ME.role !== 'admin') rows = rows.filter(r => r.owner_id === ME.id || sec === 'question_bank');
    MG.rows[sec] = rows; MG.q = ''; MG.cat = '';
    return `<div class="pagehead row"><div><h1>${secName(sec)}</h1><p id="mcount"></p></div><button class="btn" data-act="mnew" data-tb="${sec}">＋ ${t(...m.one)}</button></div>
    <div class="toolbar"><input type="search" id="msearch" placeholder="${t('Cari tajuk…', 'Search titles…')}" aria-label="${t('Cari', 'Search')}">${sec === 'resources' ? `<select id="mcat" aria-label="${t('Kategori', 'Category')}"><option value="">${t('Semua kategori', 'All categories')}</option>${opt(CATS)().map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>` : ''}</div><div class="card list" id="mlist" data-tb="${sec}">${mrows(sec)}</div>`;
  }
  return ({ submissions: vSubs, results: vResults, teachers: vTeachers, students: vStudents, storage: vStorage, logs: vLogs, settings: vSettings }[sec] || vDash)();
}
function mrows(sec) {
  const m = M[sec], rows = MG.rows[sec].filter(r => (!MG.q || norm((r.title || r.name) + ' ' + (r.owner_name || '')).includes(norm(MG.q))) && (!MG.cat || r.category === MG.cat));
  setTimeout(() => { const c = $('#mcount'); if (c) c.textContent = rows.length + t(' rekod', rows.length === 1 ? ' record' : ' records'); });
  return rows.map(r => { const own = ME.role === 'admin' || r.owner_id === ME.id; const later = r.publish_at && new Date(r.publish_at) > Date.now();
    return `<div class="item"><div class="grow"><strong>${r.icon ? esc(r.icon) + ' ' : ''}${esc(pick(r, r.title ? 'title' : 'name'))}</strong><small>${m.sub(r).filter(Boolean).map(esc).join(' · ')}${r.owner_name ? ' · ' + esc(r.owner_name) : ''}</small></div>${m.vis ? `<span class="status ${r.visibility === 'umum' ? later ? 'pending' : '' : 'draft'}">${later && r.visibility === 'umum' ? t('Dijadualkan', 'Scheduled') : t(...VIS[r.visibility])}</span>` : ''}${own ? `<div class="acts">${m.vis ? `<button class="btn outline small" data-act="mpub" data-tb="${sec}" data-id="${esc(r.id)}">${r.visibility === 'umum' ? t('Nyahterbit', 'Unpublish') : t('Terbit', 'Publish')}</button>` : ''}<button class="btn outline small" data-act="medit" data-tb="${sec}" data-id="${esc(r.id)}">${t('Sunting', 'Edit')}</button><button class="btn outline small red" data-act="mdel" data-tb="${sec}" data-id="${esc(r.id)}">${t('Padam', 'Delete')}</button></div>` : ''}</div>`; }).join('') || `<p class="empty">${t('Belum ada rekod di sini.', 'Nothing here yet.')}</p>`;
}
document.addEventListener('input', e => { if (e.target.id === 'msearch') { MG.q = e.target.value; const l = $('#mlist'); l.innerHTML = mrows(l.dataset.tb); } if (e.target.id === 'mcat') { MG.cat = e.target.value; $('#mlist').innerHTML = mrows('resources'); } });

// ---------- Forms ----------
const localDT = d => { if (!d) return ''; const x = new Date(d); return new Date(x - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
let QE = [], ED = null;
function field(x, r) {
  const v = r[x.k] ?? (ED.id ? '' : x.def?.() ?? (x.k === 'visibility' ? 'umum' : x.k === 'school' && ED.tb !== 'levels' ? 'semua' : '')), id = 'f_' + x.k, lab = `<label for="${id}">${t(...x.l)}${x.req ? ' *' : ''}</label>`, at = `id="${id}" name="${x.k}" ${x.req ? 'required' : ''}`;
  const c = { area: () => `<textarea ${at} rows="4" maxlength="10000" ${x.rtl ? 'dir="rtl" lang="ar"' : ''}>${esc(v)}</textarea>`, select: () => `<select ${at}>${x.opts().map(([k, l]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`,
    datetime: () => `<input type="datetime-local" ${at} value="${localDT(v)}">`, number: () => `<input type="number" min="0" max="${x.max || 9999}" ${at} value="${esc(v)}">`, color: () => `<input type="color" ${at} value="${esc(v || '#e8f4ed')}">`, url: () => `<input type="url" ${at} pattern="https?://.*" placeholder="https://" value="${esc(v)}">` }[x.type];
  if (x.type === 'bool') return `<label class="check"><input type="checkbox" name="${x.k}" ${v ? 'checked' : ''}> ${t(...x.l)}</label>`;
  if (x.type === 'questions') return `<div class="field"><b>${t(...x.l)}</b><div id="qed"></div></div>`;
  if (x.type === 'file') return `<div class="field">${lab}<div class="drop"><input type="file" data-bucket="resources" id="${id}" ${M[ED.tb].multi && !ED.id ? 'multiple' : ''} accept="${EXT.resources.map(e => '.' + e).join(',')}"><b>📤 ${t('Seret fail ke sini atau tekan untuk memilih', 'Drag files here or press to choose')}</b><small id="fnames">${ED.row.file_name ? t('Fail semasa: ', 'Current file: ') + esc(ED.row.file_name) + t(' (pilih fail baharu untuk menggantikannya)', ' (choose a new file to replace it)') : `PDF, Word, PowerPoint, Excel, ${t('gambar, audio, video', 'images, audio, video')}`}</small><small>${sizeHint()} ${t('bagi setiap fail', 'per file')}</small></div><progress id="prog" max="1" value="0" hidden></progress></div>`;
  return `<div class="field ${x.half ? 'half' : ''}">${lab}${c ? c() : `<input ${at} maxlength="200" value="${esc(v)}">`}</div>`;
}
function openForm(tb, row = {}) {
  ED = { tb, id: row.id, row }; QE = structuredClone(row.questions || []);
  modal(row.id ? t('Sunting: ', 'Edit: ') + (row.title || row.name) : t(...M[tb].one), `<form data-form="msave" class="form">${M[tb].fields.map(x => field(x, row)).join('')}<div class="row end full"><button type="button" class="btn outline" data-act="closeModal">${t('Batal', 'Cancel')}</button><button class="btn" type="submit">${t('Simpan', 'Save')}</button></div></form>`, { wide: M[tb].wide });
  if ($('#qed')) drawQE();
}
document.addEventListener('change', e => { if (e.target.id === 'f__file') { const n = [...e.target.files]; if (n.length) $('#fnames').textContent = n.map(x => `${x.name} (${fsize(x.size)})`).join(', '); const ti = $('#f_title'); if (n.length === 1 && ti && !ti.value) ti.value = n[0].name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); } });
F.msave = async form => {
  const { tb, id, row } = ED, m = M[tb], raw = vals(form), out = {};
  for (const x of m.fields) {
    if (x.type === 'file') continue;
    if (x.type === 'questions') { readQE(); out.questions = checkQE(); continue; }
    if (x.type === 'bool') { out[x.k] = !!form.elements[x.k].checked; continue; }
    const v = raw[x.k]; out[x.k] = x.type === 'datetime' ? v ? new Date(v).toISOString() : null : x.type === 'number' ? +v || 0 : v || null;
  }
  if (tb === 'resources' && !out.publish_at) out.publish_at = new Date().toISOString();
  if (out.level_id) { const l = D.levels.find(l => l.id === out.level_id); if (l && 'school' in out) out.school = l.school; }
  if (out.end_at && out.end_at < out.start_at) throw Error(t('Masa tamat mesti selepas masa mula.', 'The end must be after the start.'));
  const files = m.file ? [...$('#f__file').files] : [];
  files.forEach(x => checkFile(x, 'resources'));
  if (tb === 'resources' && !files.length && !row.file_path && !out.link_url && !out.description) throw Error(t('Pilih fail, isi pautan, atau tulis nota.', 'Choose a file, add a link, or write a note.'));
  const bar = $('#prog'); let n = 0;
  const up = async x => { bar.hidden = false; const path = await DB.upload('resources', `${ME.id}/${uid()}-${cleanName(x.name)}`, x, p => bar.value = (n + p) / files.length); n++; return { file_path: path, file_name: x.name, file_type: extOf(x.name), file_size: x.size }; };
  if (id) {
    const extra = files[0] ? await up(files[0]) : {};
    await DB.update(tb, id, { ...out, ...extra }); if (extra.file_path && row.file_path) await DB.removeFile('resources', row.file_path).catch(() => {});
  } else if (files.length) for (const x of files) {
    const extra = await up(x);
    try { await DB.insert(tb, { ...out, ...extra, title: files.length > 1 ? `${out.title}: ${x.name.replace(/\.[^.]+$/, '')}` : out.title }); } catch (e) { await DB.removeFile('resources', extra.file_path).catch(() => {}); throw e; }
  } else await DB.insert(tb, out);
  closeModal(); toast(t('Berjaya disimpan.', 'Saved.')); await refresh(tb);
};

// ---------- Question editor ----------
const newQ = type => ({ type, q: '', q_en: '', explain: '', explain_en: '', ...(['mcq', 'image', 'audio'].includes(type) ? { options: [['', ''], ['', ''], ['', ''], ['', '']], answer: 0 } : type === 'tf' ? { answer: 0 } : ['blank', 'short'].includes(type) ? { accept: '' } : ['match', 'drag'].includes(type) ? { pairs: [['', ''], ['', ''], ['', '']] } : { words: [['', ''], ['', ''], ['', ''], ['', '']] }) });
function drawQE() {
  const two = (a, i, k, p1, p2) => `<div class="qrow"><input data-q="${i}" data-l="${k}" data-c="0" dir="auto" placeholder="${p1}" value="${esc(a[0])}" maxlength="300">${p2 ? `<input data-q="${i}" data-l="${k}" data-c="1" dir="auto" placeholder="${p2}" value="${esc(a[1] || '')}" maxlength="300">` : ''}</div>`;
  $('#qed').innerHTML = QE.map((q, i) => {
    let b = '';
    if (q.options) b = q.options.map((o, k) => `<div class="qopt"><input type="radio" name="ans${i}" value="${k}" ${q.answer === k ? 'checked' : ''} aria-label="${t('Jawapan betul', 'Correct answer')}">${two(o, i, k, t('Pilihan ', 'Option ') + String.fromCharCode(65 + k), t('Inggeris (pilihan)', 'English (optional)'))}</div>`).join('') + `<small class="muted">${t('Tanda bulatan pada jawapan yang betul.', 'Mark the circle beside the correct answer.')}</small>`;
    else if (q.type === 'tf') b = [['Betul', 'True'], ['Salah', 'False']].map((o, k) => `<label class="check"><input type="radio" name="ans${i}" value="${k}" ${q.answer === k ? 'checked' : ''}> ${t(...o)}</label>`).join('');
    else if ('accept' in q) b = `<input data-q="${i}" data-k="accept" dir="auto" placeholder="${t('Jawapan diterima, asingkan dengan | (cth. lima|5)', 'Accepted answers, separated by | (e.g. lima|5)')}" value="${esc(q.accept)}">`;
    else if (q.pairs) b = q.pairs.map((p, k) => two(p, i, k, t('Kiri / label kotak', 'Left / box label'), t('Pasangan yang betul', 'Correct partner'))).join('');
    else b = q.words.map((p, k) => two(p, i, k, t('Perkataan', 'Word'), q.type === 'crossword' ? t('Petunjuk', 'Clue') : '')).join('');
    return `<fieldset class="qe"><legend>${i + 1}. ${t(...QTYPES[q.type])}</legend><button type="button" class="x" data-act="qeDel" data-i="${i}" aria-label="${t('Padam soalan', 'Delete question')}">×</button>
    <textarea data-q="${i}" data-k="q" rows="2" dir="auto" placeholder="${t('Soalan', 'Question')}${q.type === 'blank' ? t(' (guna ____ untuk tempat kosong)', ' (use ____ for the blank)') : ''}">${esc(q.q)}</textarea><input data-q="${i}" data-k="q_en" placeholder="${t('Soalan dalam Bahasa Inggeris (pilihan)', 'Question in English (optional)')}" value="${esc(q.q_en)}">${b}
    ${q.pairs || q.words || q.options ? `<button type="button" class="btn outline small" data-act="qeRow" data-i="${i}">＋ ${t('Baris', 'Row')}</button>` : ''}
    ${['wordsearch', 'crossword'].includes(q.type) ? '' : `<label class="mediapick">${q.type === 'audio' ? '🎧' : '🖼️'} ${q.media ? t('Media dilampirkan. Tukar:', 'Media attached. Change:') : t('Gambar atau audio', 'Picture or audio')}${q.type === 'image' || q.type === 'audio' ? ' *' : ''} <input type="file" data-bucket="media" data-media="${i}" accept="${EXT.media.map(e => '.' + e).join(',')}"> <small class="muted">${sizeHint()}</small></label>`}
    <input data-q="${i}" data-k="explain" dir="auto" placeholder="${t('Penerangan jawapan (pilihan)', 'Explanation (optional)')}" value="${esc(q.explain)}"><input data-q="${i}" data-k="explain_en" placeholder="${t('Penerangan dalam Bahasa Inggeris (pilihan)', 'Explanation in English (optional)')}" value="${esc(q.explain_en)}"></fieldset>`;
  }).join('') + `<div class="toolbar"><select id="qtype" aria-label="${t('Jenis soalan', 'Question type')}">${opt(QTYPES)().map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><button type="button" class="btn lime" data-act="qeAdd">＋ ${t('Tambah soalan', 'Add question')}</button>${ED.tb === 'quizzes' ? `<button type="button" class="btn outline" data-act="qeBank">${t('Ambil dari bank soalan', 'Take from question bank')}</button>` : ''}</div><div id="bankpick"></div>`;
}
function readQE() {
  $$('#qed [data-k]').forEach(e => QE[e.dataset.q][e.dataset.k] = e.value.trim());
  $$('#qed [data-l]').forEach(e => { const q = QE[e.dataset.q]; (q.options || q.pairs || q.words)[e.dataset.l][e.dataset.c] = e.value.trim(); });
  QE.forEach((q, i) => { const r = $(`#qed [name=ans${i}]:checked`); if (r) q.answer = +r.value; });
}
function checkQE() {
  if (!QE.length) throw Error(t('Tambah sekurang-kurangnya satu soalan.', 'Add at least one question.'));
  return QE.map((q, i) => {
    const bad = (ms, en) => { throw Error(t(`Soalan ${i + 1}: ${ms}`, `Question ${i + 1}: ${en}`)); }; q = structuredClone(q);
    if (!q.q) bad('teks soalan kosong.', 'the question text is empty.');
    if (q.options) { const right = q.options[q.answer]; q.options = q.options.filter(o => o[0]); q.answer = q.options.indexOf(right); if (q.options.length < 2) bad('perlukan dua pilihan.', 'needs two options.'); if (q.answer < 0) bad('tandakan jawapan yang betul.', 'mark the correct answer.'); }
    if ('accept' in q && !q.accept) bad('isi jawapan.', 'enter the answer.');
    if (q.pairs) { q.pairs = q.pairs.filter(p => p[0] && p[1]); if (q.pairs.length < 2) bad('perlukan dua pasangan.', 'needs two pairs.'); }
    if (q.words) { q.words = q.words.filter(p => letters(p[0]).length > 1); if (q.words.length < 2) bad('perlukan dua perkataan.', 'needs two words.'); if (q.words.some(w => letters(w[0]).length > 14)) bad('perkataan terlalu panjang (maksimum 14 huruf).', 'a word is too long (14 letters at most).'); if (q.type === 'crossword' && q.words.some(w => !w[1])) bad('setiap perkataan perlukan petunjuk.', 'every word needs a clue.'); }
    if ((q.type === 'image' || q.type === 'audio') && !q.media) bad('lampirkan media.', 'attach the media file.');
    return q;
  });
}
document.addEventListener('change', async e => {
  const i = e.target.dataset?.media; if (i === undefined || !e.target.files[0]) return;
  try { const x = e.target.files[0]; checkFile(x, 'media'); toast(t('Memuat naik…', 'Uploading…')); const path = await DB.upload('media', `${ME.id}/${uid()}-${cleanName(x.name)}`, x); readQE(); QE[i].media = path; drawQE(); toast(t('Media dilampirkan.', 'Media attached.')); } catch (x) { fail(x); }
});

Object.assign(A, {
  mnew: el => openForm(el.dataset.tb),
  medit: el => openForm(el.dataset.tb, MG.rows[el.dataset.tb].find(r => r.id === el.dataset.id)),
  async mpub(el) { const { tb, id } = el.dataset, r = MG.rows[tb].find(x => x.id === id), v = r.visibility === 'umum' ? 'draf' : 'umum'; await DB.update(tb, id, { visibility: v }); toast(v === 'umum' ? t('Telah diterbitkan.', 'Published.') : t('Telah disembunyikan daripada pelajar.', 'Hidden from students.')); await refresh(tb); },
  async mdel(el) {
    const { tb, id } = el.dataset, r = MG.rows[tb].find(x => x.id === id); if (!await ask(t(`Padam "${r.title || r.name}"? Tindakan ini tidak boleh dibatalkan.`, `Delete "${r.title || r.name}"? This cannot be undone.`), t('Padam', 'Delete'))) return;
    const subs = tb === 'assignments' ? await DB.list('submissions', { eq: { assignment_id: id } }) : [];
    for (const s of subs) if (s.file_path) await DB.removeFile('submissions', s.file_path).catch(() => {});
    await DB.remove(tb, id); if (r.file_path) await DB.removeFile('resources', r.file_path).catch(() => {}); toast(t('Telah dipadam.', 'Deleted.')); await refresh(tb);
  },
  qeAdd() { readQE(); QE.push(newQ($('#qtype').value)); const v = $('#qtype').value; drawQE(); $('#qtype').value = v; $$('#qed .qe').at(-1).scrollIntoView({ block: 'center' }); $$('#qed .qe').at(-1).querySelector('textarea').focus(); },
  qeDel(el) { readQE(); QE.splice(+el.dataset.i, 1); drawQE(); },
  qeRow(el) { readQE(); const q = QE[el.dataset.i], a = q.options || q.pairs || q.words; if (a.length < 12) a.push(['', '']); drawQE(); },
  async qeBank() { readQE(); MG.bank = await DB.list('question_bank'); $('#bankpick').innerHTML = MG.bank.length ? `<div class="card">${MG.bank.map((b, i) => `<div class="item"><div class="grow"><strong>${esc(b.title)}</strong><small>${b.questions.length} ${t('soalan', 'questions')}</small></div><button type="button" class="btn small" data-act="qeTake" data-i="${i}">${t('Masukkan', 'Insert')}</button></div>`).join('')}</div>` : `<p class="empty">${t('Bank soalan masih kosong.', 'The question bank is empty.')}</p>`; },
  qeTake(el) { readQE(); QE.push(...structuredClone(MG.bank[el.dataset.i].questions)); drawQE(); toast(t('Soalan dimasukkan.', 'Questions inserted.')); }
});

// ---------- Submissions, results, students ----------
async function vSubs() {
  const s = MG.rows.submissions = await DB.list('submissions'), name = id => D.assignments.find(a => a.id === id)?.title || '–';
  return `<div class="pagehead"><h1>${secName('submissions')}</h1><p>${s.filter(x => !x.mark).length} ${t('belum disemak', 'to mark')}</p></div><div class="card list">${s.map(x => `<div class="item"><div class="grow"><strong>${esc(x.student_name)}</strong><small>${esc(name(x.assignment_id))} · ${fdt(x.created_at)}${x.file_name ? ' · 📎 ' + esc(x.file_name) : ''}</small></div><span class="status ${x.mark ? '' : 'pending'}">${x.mark ? esc(x.mark) : t('Belum disemak', 'Not marked')}</span><div class="acts"><button class="btn small" data-act="mark" data-id="${esc(x.id)}">${t('Semak', 'Mark')}</button><button class="btn outline small red" data-act="subDel" data-id="${esc(x.id)}">${t('Padam', 'Delete')}</button></div></div>`).join('') || `<p class="empty">${t('Belum ada penghantaran.', 'No submissions yet.')}</p>`}</div>`;
}
async function vResults() {
  const a = await DB.list('attempts'), by = {}; a.forEach(x => (by[x.quiz_id] ||= []).push(x));
  return `<div class="pagehead"><h1>${secName('results')}</h1><p>${t('Markah latihan untuk membantu pengajaran. Bukan untuk peperiksaan rasmi.', 'Practice scores to guide teaching. Not for formal examinations.')}</p></div>${Object.entries(by).map(([q, l]) => `<details class="card"><summary><b>${esc(pick(D.quizzes.find(x => x.id === q), 'title') || '–')}</b> <span class="tag">${l.length} ${t('cubaan', 'attempts')} · ${t('purata', 'average')} ${Math.round(100 * l.reduce((s, x) => s + x.score / x.total, 0) / l.length)}%</span></summary><div class="tablewrap"><table class="table"><thead><tr><th>${t('Pelajar', 'Student')}</th><th>${t('Markah', 'Score')}</th><th>${t('Tarikh', 'Date')}</th></tr></thead><tbody>${l.slice(0, 100).map(x => `<tr><td>${esc(x.student_name)}</td><td>${x.score} / ${x.total}</td><td>${fdt(x.created_at)}</td></tr>`).join('')}</tbody></table></div></details>`).join('') || `<p class="card empty">${t('Belum ada keputusan kuiz.', 'No quiz results yet.')}</p>`}`;
}
async function vStudents() {
  const [s, a] = await Promise.all([DB.list('students', { order: 'last_seen.desc' }), DB.list('attempts')]);
  return `<div class="pagehead"><h1>${secName('students')}</h1><p>${t('Pelajar yang memberi nama paparan. Tiada e-mel atau kata laluan disimpan.', 'Students who gave a display name. No email or password is stored.')}</p></div><div class="card tablewrap"><table class="table"><thead><tr><th>${t('Nama', 'Name')}</th><th>${t('Sekolah', 'School')}</th><th>${t('Kuiz', 'Quizzes')}</th><th>${t('Purata', 'Average')}</th><th>${t('Kali terakhir', 'Last seen')}</th><th></th></tr></thead><tbody>${s.map(x => { const m = a.filter(y => y.device === x.device); return `<tr><td>${esc(x.name)}</td><td>${SCH[x.school] ? t(...SCH[x.school]) : '–'}</td><td>${m.length}</td><td>${m.length ? Math.round(100 * m.reduce((q, y) => q + y.score / y.total, 0) / m.length) + '%' : '–'}</td><td>${fdt(x.last_seen)}</td><td><button class="btn outline small red" data-act="stuDel" data-id="${esc(x.device)}">${t('Padam', 'Delete')}</button></td></tr>`; }).join('')}</tbody></table>${s.length ? '' : `<p class="empty">${t('Belum ada pelajar.', 'No students yet.')}</p>`}</div>`;
}
Object.assign(A, {
  mark(el) { const x = MG.rows.submissions.find(s => s.id === el.dataset.id); MG.sub = x; modal(x.student_name, `${x.answer ? `<div class="answer">${nl(x.answer)}</div>` : ''}${x.file_path ? `<button class="btn outline" data-act="subFile">📎 ${esc(x.file_name)} (${fsize(x.file_size)})</button>` : ''}<form data-form="mark" class="form"><div class="field half"><label for="mk">${t('Markah / gred', 'Mark / grade')}</label><input id="mk" name="mark" maxlength="20" required value="${esc(x.mark || '')}"></div><div class="field"><label for="fb">${t('Maklum balas', 'Feedback')}</label><textarea id="fb" name="feedback" rows="3" maxlength="2000">${esc(x.feedback || '')}</textarea></div><div class="row end full"><button class="btn" type="submit">${t('Simpan', 'Save')}</button></div></form>`); },
  async subFile() { await saveFile('submissions', MG.sub.file_path, MG.sub.file_name); },
  async subDel(el) { const x = MG.rows.submissions.find(s => s.id === el.dataset.id); if (!await ask(t(`Padam penghantaran ${x.student_name}? Tindakan ini tidak boleh dibatalkan.`, `Delete ${x.student_name}'s submission? This cannot be undone.`), t('Padam', 'Delete'))) return; if (x.file_path) await DB.removeFile('submissions', x.file_path).catch(() => {}); await DB.remove('submissions', x.id); render(); },
  async stuDel(el) { if (!await ask(t('Padam rekod nama pelajar ini?', 'Delete this student name record?'), t('Padam', 'Delete'))) return; await DB.remove('students', el.dataset.id, 'device'); render(); }
});
F.mark = async form => { const v = vals(form); await DB.update('submissions', MG.sub.id, { mark: v.mark, feedback: v.feedback || null }); closeModal(); toast(t('Markah disimpan.', 'Mark saved.')); render(); };

// ---------- Admin only ----------
async function vDash() {
  if (ME.role !== 'admin' || !ADMIN) return vTeacherHome();
  const [s, logs] = await Promise.all([DB.rpc('admin_stats'), DB.list('logs', { limit: 8 })]), max = Math.max(1, ...s.days.map(d => d.n)), st = (ic, n, ms, en, to) => `<a class="card stat" href="#/${to}"><div><div class="num">${n}</div><small>${t(ms, en)}</small></div><div class="bubble">${ic}</div></a>`;
  return `<div class="pagehead"><h1>${t('Papan pemuka pentadbir', 'Administrator dashboard')}</h1><p>${t('Selamat kembali', 'Welcome back')}, ${esc(ME.name)}.</p></div>
  ${s.pending ? `<a class="notice block" href="#/teachers">👋 ${s.pending} ${t('guru menunggu kelulusan anda.', 'teacher(s) waiting for your approval.')}</a>` : ''}
  ${D.subjects.length ? '' : `<div class="notice">${t('Laman ini masih kosong. Masukkan mata pelajaran, tahap, doa, hadis dan kuiz permulaan.', 'The site is empty. Add the starter subjects, levels, duas, hadith and quizzes.')} <button class="btn small" data-act="seed">${t('Isi kandungan permulaan', 'Add starter content')}</button></div>`}
  <div class="grid four">${st('👀', s.visitors, 'Jumlah pelawat', 'Total visitors', 'students')}${st('🎒', s.students, 'Pelajar', 'Students', 'students')}${st('🍎', s.teachers, 'Guru diluluskan', 'Approved teachers', 'teachers')}${st('📁', s.documents, 'Bahan', 'Materials', 'resources')}${st('✏️', s.quizzes, 'Kuiz diterbitkan', 'Published quizzes', 'quizzes')}${st('📝', s.assignments, 'Tugasan', 'Assignments', 'assignments')}${st('📥', s.submissions, 'Penghantaran', 'Submissions', 'submissions')}${st('⬇️', s.downloads, 'Muat turun', 'Downloads', 'resources')}</div>
  <div class="grid two"><section class="card"><h3>${t('Pelawat 14 hari lepas', 'Visitors, last 14 days')}</h3><div class="bars">${s.days.map(d => `<div title="${fdate(d.day)}: ${d.n}"><span>${d.n || ''}</span><i style="height:${Math.round(100 * d.n / max)}%"></i><small>${new Date(d.day).getUTCDate()}</small></div>`).join('')}</div><p class="muted">${t('Hari ini', 'Today')}: ${s.today} · ${t('Cubaan kuiz', 'Quiz attempts')}: ${s.attempts}</p></section>
  <section class="card"><h3>${t('Storan digunakan', 'Storage used')}</h3>${storageBar(s.storage)}<a href="#/storage">${t('Urus storan', 'Manage storage')} →</a><h3>${t('Tindakan pantas', 'Quick actions')}</h3><div class="toolbar">${['resources', 'quizzes', 'assignments', 'announcements'].map(k => `<button class="btn outline small" data-act="mnew" data-tb="${k}">＋ ${t(...M[k].one)}</button>`).join('')}</div></section></div>
  <div class="grid two"><section class="card"><h3>${t('Muat naik terkini', 'Recent uploads')}</h3>${D.resources.slice(0, 6).map(r => `<div class="item"><div class="grow"><strong>${esc(r.title)}</strong><small>${fdate(r.created_at)} · ${esc(r.owner_name || '')}</small></div></div>`).join('') || '–'}</section><section class="card"><h3>${t('Aktiviti terkini', 'Recent activity')}</h3>${logs.map(logRow).join('') || '–'}</section></div>`;
}
const storageBar = b => { const mb = b / 1048576; return `<p class="big">${mb < 1 ? mb.toFixed(2) : mb.toFixed(0)} MB <small>/ 1,024 MB</small></p><div class="progress"><span style="width:${Math.min(100, mb / 10.24)}%"></span></div>`; };
const LOGV = { insert: ['menambah', 'added'], update: ['mengemas kini', 'updated'], delete: ['memadam', 'deleted'] }, LOGT = { submissions: SECTIONS.submissions, profiles: SECTIONS.teachers, settings: SECTIONS.settings, mg_students: ['Murid mengaji', 'Quran class student'] };
const logRow = l => `<div class="item"><div class="grow"><strong>${esc(l.who)} ${t(...(LOGV[l.action] || ['', '']))}</strong><small>${esc(t(...(M[l.item]?.l || LOGT[l.item] || [l.item, l.item])))}: ${esc(l.detail)} · ${fdt(l.created_at)}</small></div></div>`;
const vLogs = async () => `<div class="pagehead"><h1>${secName('logs')}</h1><p>${t('200 tindakan terakhir', 'Last 200 actions')}</p></div><div class="card list">${(await DB.list('logs', { limit: 200 })).map(logRow).join('') || `<p class="empty">–</p>`}</div>`;
async function vTeacherHome() {
  const [r, q, a, s] = await Promise.all(['resources', 'quizzes', 'assignments', 'submissions'].map(x => DB.list(x))), mine = l => l.filter(x => x.owner_id === ME.id).length, st = (ic, n, ms, en, to) => `<a class="card stat" href="#/guru/${to}"><div><div class="num">${n}</div><small>${t(ms, en)}</small></div><div class="bubble">${ic}</div></a>`;
  return `<div class="pagehead"><h1>${t('Ruang kerja guru', 'Teacher workspace')}</h1><p>${t('Selamat datang', 'Welcome')}, ${esc(ME.name)}.</p></div><div class="grid four">${st('📁', mine(r), 'Bahan saya', 'My materials', 'resources')}${st('✏️', mine(q), 'Kuiz saya', 'My quizzes', 'quizzes')}${st('📝', mine(a), 'Tugasan saya', 'My assignments', 'assignments')}${st('📥', s.filter(x => !x.mark).length, 'Untuk disemak', 'To mark', 'submissions')}</div><h2 class="sec">${t('Apa yang anda mahu lakukan?', 'What would you like to do?')}</h2><div class="grid four">${['resources', 'quizzes', 'assignments', 'events'].map(k => `<button class="card action" data-act="mnew" data-tb="${k}"><span>＋</span><b>${t(...M[k].one)}</b></button>`).join('')}</div>`;
}
async function vTeachers() {
  const [p, c] = await Promise.all([DB.list('profiles'), DB.list('teacher_codes')]), ST = { menunggu: ['Menunggu', 'Pending', 'pending'], lulus: ['Diluluskan', 'Approved', ''], ditarik: ['Ditarik balik', 'Revoked', 'bad'] }, g = p.filter(x => x.role === 'guru');
  return `<div class="pagehead"><h1>${secName('teachers')}</h1><p>${t('Hanya guru yang anda luluskan boleh memuat naik atau mengurus kandungan.', 'Only teachers you approve can upload or manage content.')}</p></div>
  <section class="card list"><h3>${t('Guru', 'Teachers')}</h3>${g.map(x => `<div class="item"><div class="grow"><strong>${esc(x.name)}</strong><small>${t('Daftar', 'Registered')} ${fdate(x.created_at)}</small></div><span class="status ${ST[x.status][2]}">${t(ST[x.status][0], ST[x.status][1])}</span><div class="acts">${x.status !== 'lulus' ? `<button class="btn small" data-act="tset" data-id="${esc(x.id)}" data-s="lulus">${t('Luluskan', 'Approve')}</button>` : ''}${x.status !== 'ditarik' ? `<button class="btn outline small red" data-act="tset" data-id="${esc(x.id)}" data-s="ditarik">${x.status === 'menunggu' ? t('Tolak', 'Decline') : t('Tarik balik', 'Revoke')}</button>` : ''}</div></div>`).join('') || `<p class="empty">${t('Belum ada guru berdaftar.', 'No teachers registered yet.')}</p>`}</section>
  <section class="card list"><div class="row"><div><h3>${t('Kod akses guru', 'Teacher access codes')}</h3><p class="muted">${t('Setiap kod meluluskan seorang guru sahaja. Berikan secara peribadi.', 'Each code approves one teacher only. Share it privately.')}</p></div><button class="btn" data-act="tcode">＋ ${t('Jana kod', 'Generate code')}</button></div>${c.map(x => `<div class="item"><div class="grow"><strong class="code">${esc(x.code)}</strong><small>${x.used_at ? t('Digunakan ', 'Used ') + fdate(x.used_at) + ' · ' + esc(p.find(y => y.id === x.used_by)?.name || '') : t('Belum digunakan', 'Not used')}</small></div><button class="btn outline small red" data-act="tcodeDel" data-id="${esc(x.id)}">${t('Padam', 'Delete')}</button></div>`).join('')}</section>`;
}
async function vStorage() {
  const s = await DB.rpc('admin_stats'), r = MG.rows.resources = (await DB.list('resources')).sort((a, b) => (b.file_size || 0) - (a.file_size || 0));
  return `<div class="pagehead"><h1>${secName('storage')}</h1><p>${t('Pelan percuma menyediakan 1 GB. Untuk video, gunakan pautan YouTube supaya storan tidak penuh.', 'The free plan gives 1 GB. For videos, use YouTube links so storage does not fill up.')}</p></div><section class="card">${storageBar(s.storage)}</section><section class="card list"><h3>${t('Fail terbesar', 'Largest files')}</h3>${r.filter(x => x.file_path).slice(0, 50).map(x => `<div class="item"><div class="grow"><strong>${esc(x.title)}</strong><small>${esc(x.file_name)} · ${fsize(x.file_size)} · ↓ ${x.downloads || 0}</small></div><button class="btn outline small red" data-act="mdel" data-tb="resources" data-id="${esc(x.id)}">${t('Padam', 'Delete')}</button></div>`).join('') || `<p class="empty">${t('Belum ada fail.', 'No files yet.')}</p>`}</section>`;
}
async function vSettings() {
  const s = site(), inp = (k, ms, en, d) => `<div class="field half"><label for="s_${k}">${t(ms, en)}</label><input id="s_${k}" name="${k}" maxlength="200" value="${esc(s[k] ?? d ?? '')}"></div>`;
  return `<div class="pagehead"><h1>${secName('settings')}</h1></div><form class="card form" data-form="settings"><h3 class="full">${t('Laman utama', 'Home page')}</h3>${inp('hero', 'Tajuk alu-aluan', 'Welcome heading')}${inp('hero_en', 'Tajuk alu-aluan (Inggeris)', 'Welcome heading (English)')}${inp('sub', 'Ayat alu-aluan', 'Welcome text')}${inp('sub_en', 'Ayat alu-aluan (Inggeris)', 'Welcome text (English)')}${inp('zone', 'Zon waktu solat (kod JAKIM)', 'Prayer time zone (JAKIM code)', 'WLY01')}${inp('contact', 'Maklumat hubungan di kaki laman', 'Contact details in the footer')}
  <h3 class="full">${t('Alat Islamik yang dipaparkan', 'Islamic tools shown')}</h3>${Object.entries(TOOLS).map(([k, v]) => `<label class="check half"><input type="checkbox" name="tool_${k}" ${toolOn(k) ? 'checked' : ''}> ${t(...v)}</label>`).join('')}<div class="row end full"><button class="btn" type="submit">${t('Simpan tetapan', 'Save settings')}</button></div></form>
  ${DB.live ? `<form class="card form" data-form="password"><h3 class="full">${t('Tukar kata laluan', 'Change password')}</h3><input type="text" name="username" autocomplete="username" value="${esc(LS.get('adminName', ''))}" hidden><div class="field half"><label for="pw0">${t('Kata laluan semasa', 'Current password')}</label><input id="pw0" type="password" name="old" autocomplete="current-password" required></div><div class="field half"><label for="pw1">${t('Kata laluan baharu (min. 10 aksara)', 'New password (10+ characters)')}</label><input id="pw1" type="password" name="pw" autocomplete="new-password" minlength="10" required></div><div class="row end full"><button class="btn" type="submit">${t('Tukar', 'Change')}</button></div></form>` : ''}
  <section class="card"><h3>${t('Kandungan permulaan', 'Starter content')}</h3><p class="muted">${t('Menambah semula mata pelajaran, doa, hadis dan kuiz permulaan yang tiada. Kandungan anda tidak diubah.', 'Adds back any missing starter subjects, duas, hadith and quizzes. Your own content is not changed.')}</p><button class="btn outline" data-act="seed">${t('Isi kandungan permulaan', 'Add starter content')}</button></section>`;
}
Object.assign(A, {
  async tset(el) { if (el.dataset.s === 'ditarik' && !await ask(t('Guru ini tidak lagi boleh mengurus kandungan. Teruskan?', 'This teacher will no longer be able to manage content. Continue?'), t('Teruskan', 'Continue'))) return; await DB.update('profiles', el.dataset.id, { status: el.dataset.s }); toast(t('Akses dikemas kini.', 'Access updated.')); render(); },
  async tcode() { const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = 'GURU' + [...crypto.getRandomValues(new Uint8Array(8))].map(b => abc[b % 32]).join(''); await DB.insert('teacher_codes', { code }); render(); },
  async tcodeDel(el) { await DB.remove('teacher_codes', el.dataset.id); render(); },
  async seed(el) { el.disabled = true; try { await seedAll(); toast(t('Kandungan permulaan sedia.', 'Starter content is ready.')); await refresh(); } finally { el.disabled = false; } }
});
F.settings = async form => { const v = vals(form), out = { ...site() }; for (const k of ['hero', 'hero_en', 'sub', 'sub_en', 'contact']) out[k] = v[k]; out.zone = /^[A-Z]{3}\d\d$/.test(v.zone.toUpperCase()) ? v.zone.toUpperCase() : 'WLY01'; out.tools = Object.fromEntries(Object.keys(TOOLS).map(k => [k, form.elements['tool_' + k].checked])); await DB.upsert('settings', { id: 'site', value: out }); toast(t('Tetapan disimpan.', 'Settings saved.')); await refresh(); };
F.password = async form => { const v = vals(form), raw = new FormData(form); await DB.signIn(adminEmail(LS.get('adminName', '')), raw.get('old')); await DB.setPassword(raw.get('pw')); form.reset(); toast(t('Kata laluan telah ditukar.', 'Password changed.')); };
