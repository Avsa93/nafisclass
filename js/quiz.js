// Quiz engine: ten question types, timer, navigation, instant feedback, review and retry.
const QTYPES = {
  mcq: ['Aneka pilihan', 'Multiple choice'], tf: ['Betul atau salah', 'True or false'], blank: ['Isi tempat kosong', 'Fill in the blank'], match: ['Padanan', 'Matching'], drag: ['Seret dan lepas', 'Drag and drop'],
  wordsearch: ['Cari kata', 'Word search'], crossword: ['Silang kata', 'Crossword'], image: ['Soalan bergambar', 'Image question'], audio: ['Soalan audio', 'Audio question'], short: ['Jawapan pendek', 'Short answer']
};
const DIFF = { mudah: ['Mudah', 'Easy'], sederhana: ['Sederhana', 'Medium'], sukar: ['Sukar', 'Hard'] };
let QZ = null;
const norm = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’‘`.,!?"]/g, '').replace(/\s+/g, ' ').trim();
const letters = s => String(s).toUpperCase().normalize('NFKD').replace(/[^\p{L}]/gu, '');

function makeSearch(words) {
  const ws = words.map(w => letters(w[0])).filter(w => w.length > 1).slice(0, 12), n = Math.max(8, Math.min(14, Math.max(...ws.map(w => w.length), Math.ceil(Math.sqrt(ws.join('').length * 1.9)))));
  const dirs = [[0, 1], [1, 0], [1, 1]];
  for (let tryN = 0; tryN < 200; tryN++) {
    const g = Array.from({ length: n }, () => Array(n).fill('')), placed = [];
    for (const w of [...ws].sort((a, b) => b.length - a.length)) {
      for (let k = 0; k < 150; k++) {
        const [dr, dc] = dirs[Math.floor(Math.random() * 3)], r = Math.floor(Math.random() * (n - dr * (w.length - 1))), c = Math.floor(Math.random() * (n - dc * (w.length - 1)));
        if (r < 0 || c < 0 || r + dr * (w.length - 1) >= n || c + dc * (w.length - 1) >= n) continue;
        if ([...w].every((ch, i) => { const x = g[r + dr * i][c + dc * i]; return !x || x === ch; })) { [...w].forEach((ch, i) => g[r + dr * i][c + dc * i] = ch); placed.push(w); break; }
      }
    }
    if (placed.length === ws.length || tryN === 199) {
      const pool = /[\u0600-\u06ff]/.test(ws.join('')) ? 'ابتثجحدرسعقكلمنوهي' : 'AEIUOBDGHJKLMNPRSTWY';
      return { g: g.map(r => r.map(c => c || pool[Math.floor(Math.random() * pool.length)])), words: placed };
    }
  }
}
function makeCross(words) {
  const ws = words.map(([w, clue]) => ({ w: letters(w), clue })).filter(x => x.w.length > 1).sort((a, b) => b.w.length - a.w.length);
  const cell = {}, put = [], K = (r, c) => r + ',' + c;
  const fits = (w, r, c, d) => {
    const at = i => d ? [r + i, c] : [r, c + i]; let x = 0;
    if (cell[K(...at(-1))] || cell[K(...at(w.length))]) return -1;
    for (let i = 0; i < w.length; i++) {
      const [a, b] = at(i), v = cell[K(a, b)];
      if (v) { if (v !== w[i]) return -1; x++; }
      else if (d ? (cell[K(a, b - 1)] || cell[K(a, b + 1)]) : (cell[K(a - 1, b)] || cell[K(a + 1, b)])) return -1;
    }
    return x;
  };
  const place = (x, r, c, d) => { [...x.w].forEach((ch, i) => cell[d ? K(r + i, c) : K(r, c + i)] = ch); put.push({ ...x, r, c, d }); };
  let left = ws.slice(1); if (ws[0]) place(ws[0], 0, 0, 0);
  for (let pass = 0; pass < 3; pass++) left = left.filter(x => {
    let best = null;
    for (const key in cell) { const [r, c] = key.split(',').map(Number); [...x.w].forEach((ch, i) => { if (ch === cell[key]) for (const d of [0, 1]) { const sr = d ? r - i : r, sc = d ? c : c - i, s = fits(x.w, sr, sc, d); if (s > 0 && (!best || s > best.s)) best = { s, sr, sc, d }; } }); }
    if (best) { place(x, best.sr, best.sc, best.d); return false; } return true;
  });
  const maxR = Math.max(0, ...put.map(p => p.d ? p.r + p.w.length - 1 : p.r));
  left.forEach((x, i) => place(x, maxR + 2 + i * 2, 0, 0)); // words that share no letter go underneath
  const minR = Math.min(...put.map(p => p.r)), minC = Math.min(...put.map(p => p.c));
  put.forEach(p => { p.r -= minR; p.c -= minC; }); put.sort((a, b) => a.r - b.r || a.c - b.c);
  let n = 0; const num = {}; put.forEach(p => { const k = K(p.r, p.c); p.n = num[k] ||= ++n; });
  const sol = {}; put.forEach(p => [...p.w].forEach((ch, i) => sol[p.d ? K(p.r + i, p.c) : K(p.r, p.c + i)] = ch));
  return { put, sol, num, rows: 1 + Math.max(...put.map(p => p.d ? p.r + p.w.length - 1 : p.r)), cols: 1 + Math.max(...put.map(p => p.d ? p.c : p.c + p.w.length - 1)) };
}

async function startQuiz(quiz) {
  clearInterval(QZ?.tick);
  let qs = (quiz.questions || []).filter(q => q && QTYPES[q.type]);
  if (quiz.randomise) qs = shuffle(qs);
  qs = await Promise.all(qs.map(async q => {
    const o = { ...q, order: null, ans: null, done: false, pts: 0 };
    if (['mcq', 'image', 'audio'].includes(q.type)) { const ix = q.options.map((_, i) => i); o.order = quiz.randomise ? shuffle(ix) : ix; }
    if (q.type === 'match' || q.type === 'drag') { o.order = shuffle(q.pairs.map((_, i) => i)); o.ans = {}; }
    if (q.type === 'wordsearch') { o.ws = makeSearch(q.words); o.ans = []; o.lit = {}; }
    if (q.type === 'crossword') { o.cw = makeCross(q.words); o.ans = {}; }
    if (q.media) o.src = safeUrl(q.media) || await DB.url('media', q.media).catch(() => '');
    return o;
  }));
  QZ = { quiz, qs, i: 0, end: quiz.timer_min ? Date.now() + quiz.timer_min * 60000 : 0, over: false, tick: 0 };
  if (QZ.end) QZ.tick = setInterval(() => { const s = Math.max(0, Math.ceil((QZ.end - Date.now()) / 1000)), e = $('#qtimer'); if (e) { e.textContent = mmss(s); e.classList.toggle('late', s < 31); } if (!s) { toast(t('Masa tamat!', 'Time is up!')); finishQuiz(); } }, 500);
}
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

function grade(q) { // 0..1, partial credit for multi-part questions
  switch (q.type) {
    case 'mcq': case 'tf': case 'image': case 'audio': return q.ans === q.answer ? 1 : 0;
    case 'blank': case 'short': return q.ans && String(q.accept || '').split('|').some(a => a.trim() && norm(a) === norm(q.ans)) ? 1 : 0;
    case 'match': case 'drag': return q.pairs.filter((p, i) => q.ans[i] !== undefined && q.pairs[q.ans[i]][1] === p[1]).length / q.pairs.length;
    case 'wordsearch': return q.ws.words.length ? q.ans.length / q.ws.words.length : 0;
    case 'crossword': return q.cw.put.filter(p => [...p.w].every((ch, i) => (q.ans[p.d ? `${p.r + i},${p.c}` : `${p.r},${p.c + i}`] || '') === ch)).length / q.cw.put.length;
  }
}
const answered = q => q.type === 'match' || q.type === 'drag' || q.type === 'crossword' ? Object.keys(q.ans).length > 0 : q.type === 'wordsearch' ? q.ans.length > 0 : q.ans !== null && q.ans !== '';
const optText = o => esc(Array.isArray(o) ? (lang === 'en' && o[1]) || o[0] : o);

function drawQuestion(q, lock) {
  const dis = lock ? 'disabled' : '';
  if (['mcq', 'tf', 'image', 'audio'].includes(q.type)) {
    const opts = q.type === 'tf' ? [['Betul', 'True'], ['Salah', 'False']] : q.options, ord = q.order || opts.map((_, i) => i);
    return `<div class="opts">${ord.map((k, n) => `<button class="quizopt ${lock && k === q.answer ? 'right' : lock && k === q.ans ? 'wrong' : q.ans === k ? 'sel' : ''}" aria-pressed="${q.ans === k}" ${dis} data-act="qpick" data-k="${k}"><b>${String.fromCharCode(65 + n)}</b><span dir="auto">${optText(opts[k])}</span>${lock && k === q.answer ? '<i>✓</i>' : lock && k === q.ans ? '<i>✗</i>' : ''}</button>`).join('')}</div>`;
  }
  if (q.type === 'blank' || q.type === 'short') return `<input class="qinput" dir="auto" data-qtext maxlength="200" ${dis} value="${esc(q.ans || '')}" aria-label="${t('Jawapan anda', 'Your answer')}" placeholder="${t('Taip jawapan anda', 'Type your answer')}">${lock && !q.pts ? `<p>${t('Jawapan:', 'Answer:')} <b dir="auto">${esc((q.accept || '').split('|')[0])}</b></p>` : ''}`;
  if (q.type === 'match') return `<div class="pairs">${q.pairs.map((p, i) => { const good = q.ans[i] !== undefined && q.pairs[q.ans[i]][1] === p[1]; return `<div class="pair"><b dir="auto">${esc(p[0])}</b><span aria-hidden="true">→</span><select data-qmatch="${i}" ${dis} class="${lock ? good ? 'right' : 'wrong' : ''}" aria-label="${esc(p[0])}"><option value="">${t('Pilih…', 'Choose…')}</option>${q.order.map(k => `<option value="${k}" ${q.ans[i] === k ? 'selected' : ''}>${esc(q.pairs[k][1])}</option>`).join('')}</select>${lock && !good ? `<small dir="auto">✓ ${esc(p[1])}</small>` : ''}</div>`; }).join('')}</div>`;
  if (q.type === 'drag') {
    const used = Object.values(q.ans), chip = k => `<button class="chip ${QZ.held === k ? 'sel' : ''}" ${lock ? 'disabled' : 'draggable="true"'} data-act="qchip" data-k="${k}" dir="auto">${esc(q.pairs[k][1])}</button>`;
    return `<p class="hint">${t('Seret ke kotak, atau tekan perkataan kemudian tekan kotak.', 'Drag into a box, or tap a word and then tap a box.')}</p><div class="chips" data-tray>${q.order.filter(k => !used.includes(k)).map(chip).join('') || `<small class="muted">${t('Semua telah diletakkan', 'All placed')}</small>`}</div>
    <div class="slots">${q.pairs.map((p, i) => { const k = q.ans[i], good = k !== undefined && q.pairs[k][1] === p[1]; return `<div class="slotrow"><b dir="auto">${esc(p[0])}</b><div class="slot ${lock ? good ? 'right' : 'wrong' : ''}" data-act="qslot" data-slot="${i}" role="button" tabindex="0">${k !== undefined ? chip(k) : `<small class="muted">${t('Letak di sini', 'Drop here')}</small>`}</div>${lock && !good ? `<small dir="auto">✓ ${esc(p[1])}</small>` : ''}</div>`; }).join('')}</div>`;
  }
  if (q.type === 'wordsearch') return `<p class="hint">${t('Tekan huruf pertama, kemudian huruf terakhir perkataan itu.', 'Tap the first letter of a word, then its last letter.')}</p><div class="wslist">${q.ws.words.map(w => `<span class="${q.ans.includes(w) ? 'found' : ''}">${esc(w)}</span>`).join('')}</div><div class="gridwrap"><div class="ws" style="--n:${q.ws.g.length}">${q.ws.g.map((r, a) => r.map((c, b) => `<button ${dis} data-act="qcell" data-r="${a}" data-c="${b}" class="${q.lit[a + ',' + b] ? 'lit' : ''} ${QZ.from === a + ',' + b ? 'sel' : ''}">${c}</button>`).join('')).join('')}</div></div>`;
  const c = q.cw, clue = d => c.put.filter(p => p.d === d).map(p => `<li><b>${p.n}.</b> ${esc(p.clue)} <small class="muted">(${p.w.length})</small></li>`).join('');
  let h = ''; for (let r = 0; r < c.rows; r++) for (let k = 0; k < c.cols; k++) { const key = r + ',' + k, s = c.sol[key]; h += s ? `<label class="cwc">${c.num[key] ? `<sup>${c.num[key]}</sup>` : ''}<input data-cw="${key}" ${dis} autocomplete="off" autocapitalize="characters" aria-label="${t('Baris', 'Row')} ${r + 1}, ${t('lajur', 'column')} ${k + 1}" class="${lock ? q.ans[key] === s ? 'right' : 'wrong' : ''}" value="${esc(lock ? s : q.ans[key] || '')}"></label>` : '<span></span>'; }
  return `<div class="cwwrap"><div class="gridwrap"><div class="cw" style="--n:${c.cols}">${h}</div></div><div class="clues">${clue(0) ? `<h4>${t('Melintang', 'Across')}</h4><ul>${clue(0)}</ul>` : ''}${clue(1) ? `<h4>${t('Menegak', 'Down')}</h4><ul>${clue(1)}</ul>` : ''}</div></div>`;
}
const media = q => !q.src ? '' : q.type === 'audio' || kindOf(extOf((q.media || '').split('?')[0])) === 'audio' ? `<audio controls src="${esc(q.src)}"></audio>` : `<img class="qimg" src="${esc(q.src)}" alt="${t('Gambar soalan', 'Question picture')}">`;

function viewQuiz() {
  const { quiz, qs, i, over } = QZ;
  if (over) {
    const pc = Math.round(100 * QZ.score / qs.length);
    return `<div class="card result"><div class="stars" aria-hidden="true">${pc >= 80 ? '🌟🌟🌟' : pc >= 50 ? '🌟🌟' : '🌟'}</div><h2>${pc >= 80 ? t('Syabas!', 'Excellent!') : pc >= 50 ? t('Bagus!', 'Good work!') : t('Teruskan usaha!', 'Keep trying!')}</h2><p class="score">${QZ.score} / ${qs.length} <small>(${pc}%)</small></p>${QZ.badges?.length ? `<p>${t('Lencana baharu:', 'New badge:')} ${QZ.badges.map(b => b.icon + ' ' + t(...b.name)).join(', ')}</p>` : ''}<div class="row center"><button class="btn" data-act="qretry">${t('Cuba lagi', 'Try again')}</button><a class="btn outline" href="#/kuiz">${t('Kuiz lain', 'Other quizzes')}</a></div></div>
    <h2 class="sec">${t('Semakan jawapan', 'Answer review')}</h2>${qs.map((q, n) => `<div class="card qreview"><div class="row"><span class="tag">${n + 1}. ${t(...QTYPES[q.type])}</span><span class="status ${q.pts === 1 ? '' : q.pts ? 'pending' : 'bad'}">${q.pts === 1 ? t('Betul', 'Correct') : q.pts ? t('Separa betul', 'Partly correct') : t('Salah', 'Incorrect')}</span></div><h3 dir="auto">${nl(pick(q, 'q'))}</h3>${media(q)}${drawQuestion(q, true)}${pick(q, 'explain') ? `<p class="explain">💡 ${nl(pick(q, 'explain'))}</p>` : ''}</div>`).join('')}`;
  }
  const q = qs[i], full = q.pts === 1;
  return `<div class="card quizcard"><div class="row"><div><a href="#/kuiz" class="back">← ${t('Pusat Kuiz', 'Quiz Centre')}</a><h2>${esc(pick(quiz, 'title'))}</h2></div>${QZ.end ? `<span class="timer" id="qtimer" role="timer">${mmss(Math.max(0, Math.ceil((QZ.end - Date.now()) / 1000)))}</span>` : ''}</div>
  <nav class="qnav" aria-label="${t('Soalan', 'Questions')}">${qs.map((x, n) => `<button data-act="qgo" data-n="${n}" class="${n === i ? 'now' : ''} ${x.done ? x.pts === 1 ? 'right' : 'wrong' : answered(x) ? 'ans' : ''}" aria-label="${t('Soalan', 'Question')} ${n + 1}">${n + 1}</button>`).join('')}</nav>
  <span class="tag">${t(...QTYPES[q.type])}</span><h3 class="qtext" dir="auto">${nl(pick(q, 'q'))}</h3>${media(q)}${drawQuestion(q, q.done)}
  ${q.done ? `<div class="feedback ${full ? 'ok' : 'no'}" role="status"><b>${full ? t('Betul! 🎉', 'Correct! 🎉') : q.pts ? t('Hampir tepat!', 'Almost there!') : t('Belum tepat.', 'Not quite.')}</b> ${nl(pick(q, 'explain'))}</div>` : ''}
  <div class="row qfoot"><button class="btn outline" data-act="qgo" data-n="${i - 1}" ${i ? '' : 'disabled'}>← ${t('Sebelum', 'Back')}</button>${q.done ? '' : `<button class="btn lime" data-act="qcheck">${t('Semak jawapan', 'Check answer')}</button>`}${i < qs.length - 1 ? `<button class="btn" data-act="qgo" data-n="${i + 1}">${t('Seterusnya', 'Next')} →</button>` : `<button class="btn" data-act="qfinish">${t('Tamat kuiz', 'Finish quiz')}</button>`}</div></div>`;
}
function finishQuiz() {
  if (!QZ || QZ.over) return;
  clearInterval(QZ.tick); QZ.over = true;
  QZ.qs.forEach(q => q.pts = grade(q));
  QZ.score = Math.round(QZ.qs.reduce((s, q) => s + q.pts, 0) * 10) / 10;
  const before = badges().filter(b => b.got).map(b => b.id), h = LS.get('attempts', []);
  h.push({ quiz: QZ.quiz.id, title: QZ.quiz.title, title_en: QZ.quiz.title_en, subject: QZ.quiz.subject_id, score: QZ.score, total: QZ.qs.length, at: Date.now() }); LS.set('attempts', h.slice(-300));
  markDay(); QZ.badges = badges().filter(b => b.got && !before.includes(b.id));
  if (QZ.quiz.visibility === 'umum') DB.rpc('submit_attempt', { p_device: DEVICE, p_name: who()?.name || 'Tetamu', p_quiz: QZ.quiz.id, p_score: QZ.score, p_total: QZ.qs.length }).catch(e => { if (e.message !== 'NOT_FOUND') fail(e); });
  if (location.hash.startsWith('#/kuiz/')) { drawQuiz(); scrollTo(0, 0); }
}
function drawQuiz() { const m = $('#view'); if (QZ && m) m.innerHTML = viewQuiz(); }

Object.assign(A, {
  qpick(el) { QZ.qs[QZ.i].ans = +el.dataset.k; drawQuiz(); },
  qgo(el) { QZ.i = +el.dataset.n; QZ.from = null; QZ.held = undefined; drawQuiz(); },
  qcheck() { const q = QZ.qs[QZ.i]; if (!answered(q)) return toast(t('Jawab soalan ini dahulu.', 'Answer this question first.')); q.pts = grade(q); q.done = true; drawQuiz(); },
  async qfinish() { const n = QZ.qs.filter(q => !answered(q)).length; if (n && !await ask(t(`${n} soalan belum dijawab. Tamat juga?`, `${n} questions are unanswered. Finish anyway?`), t('Tamat', 'Finish'))) return; finishQuiz(); },
  async qretry() { await startQuiz(QZ.quiz); drawQuiz(); scrollTo(0, 0); },
  qchip(el) { const q = QZ.qs[QZ.i], k = +el.dataset.k, at = Object.keys(q.ans).find(s => q.ans[s] === k); if (at !== undefined) { if (QZ.held !== undefined) return dropChip(+at); delete q.ans[at]; } QZ.held = QZ.held === k ? undefined : k; drawQuiz(); },
  qslot(el) { if (QZ.held !== undefined && !QZ.qs[QZ.i].done) dropChip(+el.dataset.slot); },
  qcell(el) {
    const q = QZ.qs[QZ.i], p = [+el.dataset.r, +el.dataset.c]; if (!QZ.from) { QZ.from = p.join(','); return drawQuiz(); }
    const [r, c] = QZ.from.split(',').map(Number); QZ.from = null; const dr = p[0] - r, dc = p[1] - c, n = Math.max(Math.abs(dr), Math.abs(dc));
    if (n && (!dr || !dc || Math.abs(dr) === Math.abs(dc))) { const cells = Array.from({ length: n + 1 }, (_, i) => [r + Math.sign(dr) * i, c + Math.sign(dc) * i]), w = cells.map(([a, b]) => q.ws.g[a][b]).join(''), hit = [w, [...w].reverse().join('')].find(x => q.ws.words.includes(x) && !q.ans.includes(x)); if (hit) { q.ans.push(hit); cells.forEach(x => q.lit[x.join(',')] = 1); } }
    drawQuiz();
  }
});
function dropChip(slot) { const q = QZ.qs[QZ.i], k = QZ.held; if (k === undefined) return; for (const s in q.ans) if (q.ans[s] === k) delete q.ans[s]; q.ans[slot] = k; QZ.held = undefined; drawQuiz(); }
document.addEventListener('dragstart', e => { const c = e.target.closest?.('.chip'); if (c && QZ) { QZ.held = +c.dataset.k; e.dataTransfer.setData('text/plain', c.dataset.k); } });
document.addEventListener('dragover', e => { if (e.target.closest?.('.slot')) e.preventDefault(); });
document.addEventListener('drop', e => { const s = e.target.closest?.('.slot'); if (s && QZ) { e.preventDefault(); dropChip(+s.dataset.slot); } });
document.addEventListener('input', e => {
  const el = e.target;
  if (!QZ || QZ.over) return;
  const q = QZ.qs[QZ.i];
  if (el.matches('[data-qtext]')) q.ans = el.value;
  if (el.matches('[data-qmatch]')) el.value === '' ? delete q.ans[el.dataset.qmatch] : q.ans[el.dataset.qmatch] = +el.value;
  if (el.matches('[data-cw]')) {
    const ch = letters(el.value).slice(-1); el.value = ch; const k = el.dataset.cw; ch ? q.ans[k] = ch : delete q.ans[k];
    if (ch) { const [r, c] = k.split(',').map(Number), R = $(`[data-cw="${r},${c + 1}"]`), Dn = $(`[data-cw="${r + 1},${c}"]`), prevDown = q.lastCw === `${r - 1},${c}`; ((prevDown && Dn) || R || Dn)?.focus(); q.lastCw = k; }
  }
});
