// Islamic tools: clocks, Hijri date, prayer times, qibla, tasbih, duas, Quran audio, Jawi cards.
const HIJRI = [['Muharam', 'Muharram'], ['Safar', 'Safar'], ['Rabiulawal', 'Rabi al-Awwal'], ['Rabiulakhir', 'Rabi al-Thani'], ['Jamadilawal', 'Jumada al-Ula'], ['Jamadilakhir', 'Jumada al-Akhirah'], ['Rejab', 'Rajab'], ['Syaaban', 'Shaaban'], ['Ramadan', 'Ramadan'], ['Syawal', 'Shawwal'], ['Zulkaedah', 'Dhul Qaadah'], ['Zulhijah', 'Dhul Hijjah']];
const PRAYERS = [['fajr', 'Subuh', 'Fajr'], ['syuruk', 'Syuruk', 'Sunrise'], ['dhuhr', 'Zohor', 'Dhuhr'], ['asr', 'Asar', 'Asr'], ['maghrib', 'Maghrib', 'Maghrib'], ['isha', 'Isyak', 'Isha']];
const CITIES = [['Kuala Lumpur', 'Asia/Kuala_Lumpur'], ['Makkah', 'Asia/Riyadh'], ['Kaherah|Cairo', 'Africa/Cairo'], ['Istanbul', 'Europe/Istanbul'], ['London', 'Europe/London'], ['Tokyo', 'Asia/Tokyo'], ['Jakarta', 'Asia/Jakarta'], ['Sydney', 'Australia/Sydney'], ['New York', 'America/New_York']];
const SURAHS = [[1, 'Al-Fatihah'], [36, 'Yasin'], [55, 'Ar-Rahman'], [67, 'Al-Mulk'], [78, 'An-Naba’'], [87, 'Al-A‘la'], [93, 'Ad-Duha'], [94, 'Asy-Syarh'], [95, 'At-Tin'], [97, 'Al-Qadr'], [99, 'Az-Zalzalah'], [103, 'Al-‘Asr'], [105, 'Al-Fil'], [106, 'Quraisy'], [107, 'Al-Ma‘un'], [108, 'Al-Kauthar'], [109, 'Al-Kafirun'], [110, 'An-Nasr'], [111, 'Al-Masad'], [112, 'Al-Ikhlas'], [113, 'Al-Falaq'], [114, 'An-Nas']];
const JAWI = 'ا alif,ب ba,ت ta,ث tha,ج jim,چ ca,ح ha,خ kha,د dal,ذ zal,ر ra,ز zai,س sin,ش syin,ص sad,ض dad,ط ta (tebal),ظ za,ع ain,غ ghain,ڠ nga,ف fa,ڤ pa,ق qaf,ک kaf,ݢ ga,ل lam,م mim,ن nun,و wau,ۏ va,ه ha,ي ya,ڽ nya'.split(',').map(s => [s.split(' ')[0], s.slice(s.indexOf(' ') + 1)]);

const PT = { zone: null, days: null, err: false };
const kl = (d = new Date()) => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d).map(p => [p.type, +p.value]));
const zone = () => LS.get('zone') || site().zone || 'WLY01';
async function loadPrayer() {
  const n = kl(), z = zone(), ck = `prayer_${z}_${n.year}_${n.month}`; PT.zone = z; PT.err = false; PT.days = LS.get(ck);
  if (!PT.days) try {
    const r = await fetch(`https://api.waktusolat.app/v2/solat/${encodeURIComponent(z)}?year=${n.year}&month=${n.month}`); if (!r.ok) throw 0;
    PT.days = (await r.json()).prayers;
    try { Object.keys(localStorage).filter(k => k.startsWith('nc_prayer_')).forEach(k => localStorage.removeItem(k)); } catch {}
    LS.set(ck, PT.days);
  } catch { PT.err = true; }
  paintWidgets();
}
const todayPrayer = () => PT.days?.find(d => d.day === kl().day);
function hijriText() {
  let y, m, d; const p = todayPrayer();
  if (p?.hijri) [y, m, d] = p.hijri.split('-').map(Number);
  else { const x = Object.fromEntries(new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'Asia/Kuala_Lumpur', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(new Date()).map(q => [q.type, parseInt(q.value)])); y = x.year || x.relatedYear; m = x.month; d = x.day; }
  return `${d} ${t(...HIJRI[m - 1])} ${y}H`;
}
const myTime = u => new Date(u * 1000).toLocaleTimeString(loc(), { timeZone: 'Asia/Kuala_Lumpur', hour: 'numeric', minute: '2-digit' });
function prayerHTML() {
  const p = todayPrayer(); if (!p) return `<p class="muted">${PT.err ? t('Waktu solat tidak dapat dimuatkan. Semak internet.', 'Prayer times could not load. Check your internet.') : t('Memuatkan…', 'Loading…')}</p>`;
  const now = Date.now() / 1000, next = PRAYERS.find(([k]) => k !== 'syuruk' && p[k] > now);
  return `<div class="prayers">${PRAYERS.map(([k, a, b]) => `<div class="${next?.[0] === k ? 'next' : ''}"><small>${t(a, b)}</small><b>${myTime(p[k])}</b></div>`).join('')}</div>`;
}
function clocksHTML(n = 9) { const d = new Date(); return CITIES.slice(0, n).map(([c, z]) => `<div class="clock"><small>${esc(c.includes('|') ? t(...c.split('|')) : c)}</small><strong>${new Intl.DateTimeFormat('en-GB', { timeZone: z, hour: '2-digit', minute: '2-digit', hour12: false }).format(d)}</strong><small>${d.toLocaleDateString(loc(), { timeZone: z, weekday: 'short', day: 'numeric' })}</small></div>`).join(''); }
function paintWidgets() {
  const now = new Date();
  $$('[data-w=time]').forEach(e => e.textContent = now.toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit', second: '2-digit' }));
  $$('[data-w=date]').forEach(e => e.textContent = now.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  $$('[data-w=hijri]').forEach(e => e.textContent = hijriText());
  const m = now.getMinutes() + (PT.days ? 'y' : 'n') + PT.zone + PT.err + lang;
  $$('[data-w=clocks],[data-w=prayer]').forEach(e => { if (e.dataset.m === m) return; e.dataset.m = m; e.innerHTML = e.dataset.w === 'prayer' ? prayerHTML() : clocksHTML(+e.dataset.n || 9); });
  const hk = [dayTs(), !!PT.days, HC.v, lang].join();
  $$('[data-w=hcal]').forEach(e => { if (e.dataset.m === hk) return; e.dataset.m = hk; const f = e.contains(document.activeElement) && document.activeElement, sel = f && (f.id ? '#' + f.id : `[data-act=${f.dataset.act}]` + (f.dataset.d ? `[data-d="${f.dataset.d}"]` : f.dataset.ts ? `[data-ts="${f.dataset.ts}"]` : '')); e.innerHTML = hijriCal(); if (sel) $(sel, e)?.focus(); });
  $$('canvas[data-w=scene]').forEach(c => { if (c.dataset.on || !window.nightScene) return; c.dataset.on = 1; nightScene(c, +hijriText().split(' ')[0]); });
}
setInterval(paintWidgets, 1000);

// Hijri month calendar. Days are UTC timestamps standing for Malaysian calendar days.
const DAY = 864e5, HEVENTS = { '1-1': ['Awal Muharam (Maal Hijrah)', 'Islamic New Year'], '1-10': ['Hari Asyura', 'Day of Ashura'], '3-12': ['Maulidur Rasul', 'Birthday of the Prophet ﷺ'], '7-27': ['Israk dan Mikraj', 'Isra and Mi‘raj'], '8-15': ['Nisfu Syaaban', 'Mid-Shaaban'], '9-1': ['Awal Ramadan', 'First day of Ramadan'], '9-17': ['Nuzul al-Quran', 'Nuzul al-Quran'], '10-1': ['Hari Raya Aidilfitri', 'Eid al-Fitr'], '12-9': ['Hari Arafah', 'Day of Arafah'], '12-10': ['Hari Raya Aidiladha', 'Eid al-Adha'] };
const HM = {}, HC = { ref: null, sel: null, v: 0 };
const UQ = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });
const dayTs = () => { const n = kl(); return Date.UTC(n.year, n.month - 1, n.day); };
const hEvent = h => HEVENTS[`${h.m}-${h.d}`];
function hijriOf(ts) { // official JAKIM date when that month is loaded, otherwise the Umm al-Qura estimate
  const x = new Date(ts), y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, n = kl(), days = y === n.year && m === n.month && PT.days ? PT.days : HM[`${y}-${m}`];
  const p = days && days.find && days.find(d => d.day === x.getUTCDate());
  if (p?.hijri) { const [a, b, c] = p.hijri.split('-').map(Number); return { y: a, m: b, d: c, ok: true }; }
  const q = Object.fromEntries(UQ.formatToParts(x).map(i => [i.type, parseInt(i.value)])); return { y: q.year || q.relatedYear, m: q.month, d: q.day, ok: false };
}
async function hLoad(ts) {
  const x = new Date(ts), y = x.getUTCFullYear(), m = x.getUTCMonth() + 1, k = `${y}-${m}`; if (HM[k] !== undefined) return; HM[k] = 0;
  try { const r = await fetch(`https://api.waktusolat.app/v2/solat/${encodeURIComponent(zone())}?year=${y}&month=${m}`); if (r.ok) HM[k] = (await r.json()).prayers; } catch {}
  if (HM[k]) { HC.v++; paintWidgets(); }
}
function hMonth(ref) { // the whole Hijri month containing ref
  const h = hijriOf(ref), start = ref - (h.d - 1) * DAY, e = hijriOf(start + 29 * DAY), len = e.d === 1 || e.m !== h.m ? 29 : 30;
  return { y: h.y, m: h.m, start, len, ok: h.ok && hijriOf(start).ok && e.ok };
}
const hNext = M => M.start + (M.len + 9) * DAY, hPrev = M => M.start - 10 * DAY; // land mid-month so a one-day difference cannot skip a month
function hijriCal() {
  const today = dayTs(), M = hMonth(HC.ref ?? today); hLoad(M.start); hLoad(M.start + 29 * DAY);
  const g = (ts, o) => new Date(ts).toLocaleDateString(loc(), { timeZone: 'UTC', ...o }), full = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const name = (d, m = M) => `${d} ${t(...HIJRI[m.m - 1])} ${m.y}H`;
  let cells = '<i></i>'.repeat(new Date(M.start).getUTCDay()), info = '';
  for (let i = 0; i < M.len; i++) {
    const ts = M.start + i * DAY, ev = hEvent({ m: M.m, d: i + 1 }), label = `${name(i + 1)}, ${g(ts, full)}${ev ? ', ' + t(...ev) : ''}`;
    cells += `<button class="${ts === today ? 'now ' : ''}${ev ? 'ev ' : ''}${ts === HC.sel ? 'sel' : ''}" data-act="hDay" data-ts="${ts}" aria-label="${esc(label)}"${ts === today ? ' aria-current="date"' : ''}><b>${i + 1}</b><small>${new Date(ts).getUTCDate()}</small></button>`;
    if (ts === HC.sel) info = `<b>${name(i + 1)}</b>${ev ? ` · ${t(...ev)}` : ''}<br>${g(ts, full)}`;
  }
  if (!info) for (let i = 0; i < 200; i++) { const h = hijriOf(today + i * DAY), ev = hEvent(h); if (ev) { info = `<b>${t(...ev)}</b><br>${i ? t(`${i} hari lagi`, `in ${i} ${i === 1 ? 'day' : 'days'}`) : t('Hari ini', 'Today')} · ${g(today + i * DAY, { day: 'numeric', month: 'long' })}`; break; } }
  return `<div class="hnav"><button data-act="hMove" data-d="-1" aria-label="${t('Bulan sebelum', 'Previous month')}">‹</button><select id="hmonth" aria-label="${t('Bulan Hijrah', 'Hijri month')}">${HIJRI.map((m, i) => `<option value="${i + 1}" ${i + 1 === M.m ? 'selected' : ''}>${t(...m)} ${M.y}H</option>`).join('')}</select><button data-act="hMove" data-d="1" aria-label="${t('Bulan seterusnya', 'Next month')}">›</button></div>
  <div class="hgrid">${(lang === 'ms' ? ['Ahd', 'Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']).map(d => `<span>${d}</span>`).join('')}${cells}</div>
  <p class="hinfo" aria-live="polite">${info}</p><div class="hfoot"><small>${M.ok ? [9, 10, 12].includes(M.m) && M.start > today ? t('Data JAKIM, tertakluk pengumuman rasmi', 'JAKIM data, subject to official announcement') : t('Sumber: data JAKIM', 'Source: JAKIM data') : t('Anggaran, tertakluk pengumuman rasmi', 'Estimate, subject to official announcement')}</small>${HC.ref !== null || HC.sel !== null ? `<button data-act="hToday">${t('Hari ini', 'Today')}</button>` : ''}</div>`;
}
const hGo = ref => { HC.ref = ref; HC.sel = null; HC.v++; paintWidgets(); };

const dailyPick = kind => { const l = D.daily.filter(d => d.kind === kind && d.active).sort((a, b) => a.id < b.id ? -1 : 1); return l[Math.floor((Date.now() + 288e5) / 864e5) % l.length]; };
const dailyCard = (d, label, cls) => !d ? '' : `<article class="card daily ${cls}"><span class="tag">${label}</span><h3>${esc(pick(d, 'title'))}</h3>${d.arabic ? `<p class="arabic" lang="ar" dir="rtl">${esc(d.arabic)}</p>` : ''}${d.translit ? `<p class="translit">${esc(d.translit)}</p>` : ''}<p>${nl(pick(d, 'body'))}</p>${d.source ? `<small class="muted">${esc(d.source)}</small>` : ''}</article>`;

const TOOLS = { prayer: ['Waktu solat', 'Prayer times'], hijri: ['Kalendar Hijrah', 'Hijri calendar'], qibla: ['Arah kiblat', 'Qibla direction'], tasbih: ['Tasbih digital', 'Digital tasbih'], clock: ['Jam dunia', 'World clock'], quran: ['Audio al-Quran', 'Quran audio'], jawi: ['Kad huruf Jawi', 'Jawi letter cards'], doa: ['Koleksi doa', 'Dua collection'], hadis: ['Koleksi hadis', 'Hadith collection'] };
const toolOn = k => (site().tools || {})[k] !== false;
let ZONES = null, jawiAt = 0, jawiShow = false;
function viewTools() {
  const box = (k, body, cls = '') => toolOn(k) ? `<section class="card tool ${cls}" id="tool-${k}"><h3>${t(...TOOLS[k])}</h3>${body}</section>` : '';
  const set = kind => D.daily.filter(d => d.kind === kind && d.active);
  if (!ZONES) fetch('https://api.waktusolat.app/zones').then(r => r.json()).then(z => { ZONES = z; const s = $('#zone'); if (s) s.innerHTML = zoneOpts(); }).catch(() => {});
  const tb = LS.get('tasbih', { n: 0, goal: 33 });
  return `<div class="pagehead"><h1>${t('Alat Islamik', 'Islamic Tools')}</h1><p>${t('Alat harian untuk belajar dan beribadah.', 'Everyday tools for learning and worship.')}</p></div><div class="tools">
  ${box('prayer', `<select id="zone" aria-label="${t('Zon', 'Zone')}">${zoneOpts()}</select><div data-w="prayer"></div><small class="muted">${t('Sumber: data JAKIM melalui waktusolat.app', 'Source: JAKIM data via waktusolat.app')}</small>`, 'wide')}
  ${box('hijri', `<div class="nightbg" aria-hidden="true"><canvas data-w="scene"></canvas></div><p class="big" data-w="hijri"></p><p class="hdate" data-w="date"></p><div data-w="hcal"></div>`, 'night')}
  ${box('tasbih', `<button class="tasbih" data-act="tasbih" aria-label="${t('Kira zikir', 'Count dhikr')}"><b id="tb">${tb.n}</b><small>/ ${tb.goal}</small></button><div class="row center"><button class="btn outline small" data-act="tasbihGoal">${t('Sasaran', 'Goal')}: ${tb.goal}</button><button class="btn outline small" data-act="tasbihReset">${t('Set semula', 'Reset')}</button></div>`)}
  ${box('qibla', `<div class="compass"><div class="dial" id="dial"><span>${t('U', 'N')}</span><i id="needle"></i></div></div><p id="qtext" class="muted">${t('Tekan butang untuk mengira arah kiblat dari lokasi anda.', 'Press the button to work out the qibla from your location.')}</p><button class="btn" data-act="qibla">${t('Cari arah kiblat', 'Find the qibla')}</button>`)}
  ${box('jawi', jawiCard())}
  ${box('quran', `<select id="surah" aria-label="Surah">${SURAHS.map(([n, s]) => `<option value="${n}">${n}. ${esc(s)}</option>`).join('')}</select><audio id="qaudio" controls preload="none" src="https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/1.mp3"></audio><small class="muted">${t('Bacaan: Mishary Rashid Alafasy', 'Reciter: Mishary Rashid Alafasy')}</small>`)}
  ${box('clock', `<div class="clocks" data-w="clocks"></div>`, 'wide')}
  </div>${toolOn('doa') ? `<h2 class="sec" id="tool-doa">${t(...TOOLS.doa)}</h2><div class="grid three">${set('doa').map(d => dailyCard(d, t('DOA', 'DUA'), 'doa')).join('')}</div>` : ''}${toolOn('hadis') ? `<h2 class="sec" id="tool-hadis">${t(...TOOLS.hadis)}</h2><div class="grid three">${set('hadis').map(d => dailyCard(d, t('HADIS', 'HADITH'), 'hadis')).join('')}</div>` : ''}`;
}
const zoneOpts = () => (ZONES || [{ jakimCode: zone(), negeri: zone(), daerah: '' }]).map(z => `<option value="${esc(z.jakimCode)}" ${z.jakimCode === zone() ? 'selected' : ''}>${esc(z.negeri)}${z.daerah ? ': ' + esc(z.daerah) : ''}</option>`).join('');
const jawiCard = () => `<button class="jawi" data-act="jawiFlip"><b lang="ms-Arab" dir="rtl">${JAWI[jawiAt][0]}</b><span>${jawiShow ? esc(JAWI[jawiAt][1]) : t('Apakah huruf ini? Tekan untuk jawapan.', 'Which letter is this? Tap for the answer.')}</span></button><div class="row center"><button class="btn outline small" data-act="jawiNext" data-d="-1" aria-label="${t('Sebelum', 'Previous')}">←</button><small>${jawiAt + 1} / ${JAWI.length}</small><button class="btn outline small" data-act="jawiNext" data-d="1" aria-label="${t('Seterusnya', 'Next')}">→</button></div>`;
const jawiPaint = () => { $('#tool-jawi').innerHTML = `<h3>${t(...TOOLS.jawi)}</h3>` + jawiCard(); };
const bearing = (la, lo) => { const r = Math.PI / 180, a = 21.4225 * r, b = (39.8262 - lo) * r; return (Math.atan2(Math.sin(b), Math.cos(la * r) * Math.tan(a) - Math.sin(la * r) * Math.cos(b)) / r + 360) % 360; };

Object.assign(A, {
  tasbih() { const s = LS.get('tasbih', { n: 0, goal: 33 }); s.n = s.n >= s.goal ? 1 : s.n + 1; LS.set('tasbih', s); $('#tb').textContent = s.n; if (s.n === s.goal) { navigator.vibrate?.(120); toast(t('Alhamdulillah, sasaran tercapai!', 'Alhamdulillah, goal reached!')); } },
  tasbihReset() { const s = LS.get('tasbih', { goal: 33 }); s.n = 0; LS.set('tasbih', s); $('#tb').textContent = 0; },
  tasbihGoal() { const s = LS.get('tasbih', { goal: 33 }); s.goal = s.goal === 33 ? 34 : s.goal === 34 ? 100 : 33; s.n = 0; LS.set('tasbih', s); render(); },
  hMove(el) { const M = hMonth(HC.ref ?? dayTs()); hGo(+el.dataset.d > 0 ? hNext(M) : hPrev(M)); },
  hDay(el) { const ts = +el.dataset.ts; HC.ref ??= ts; HC.sel = HC.sel === ts ? null : ts; HC.v++; paintWidgets(); },
  hToday() { hGo(null); },
  jawiFlip() { jawiShow = !jawiShow; jawiPaint(); },
  jawiNext(el) { jawiAt = (jawiAt + +el.dataset.d + JAWI.length) % JAWI.length; jawiShow = false; jawiPaint(); },
  async qibla() {
    try { if (window.DeviceOrientationEvent?.requestPermission) await DeviceOrientationEvent.requestPermission(); } catch {}
    const pos = await new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, no, { timeout: 15000 }) : no()).catch(() => null);
    if (!pos) return toast(t('Lokasi tidak dapat dibaca. Benarkan akses lokasi dan cuba lagi.', 'Location is unavailable. Allow location access and try again.'), true);
    const q = bearing(pos.coords.latitude, pos.coords.longitude); $('#needle').style.transform = `rotate(${q}deg)`;
    $('#qtext').textContent = t(`Kiblat: ${Math.round(q)}° dari utara (ikut arah jam). Pada telefon, dail berpusing mengikut kompas.`, `Qibla: ${Math.round(q)}° clockwise from north. On a phone the dial follows your compass.`);
    const turn = e => { const h = e.webkitCompassHeading ?? (e.absolute && e.alpha !== null ? 360 - e.alpha : null), d = $('#dial'); if (h !== null && d) d.style.transform = `rotate(${-h}deg)`; };
    window.addEventListener('ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', turn);
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'zone') { LS.set('zone', e.target.value); PT.days = null; loadPrayer(); }
  if (e.target.id === 'hmonth') { let M = hMonth(HC.ref ?? dayTs()), r = HC.ref ?? dayTs(); for (let n = +e.target.value - M.m; n; n -= Math.sign(n)) { r = n > 0 ? hNext(M) : hPrev(M); M = hMonth(r); } hGo(r); }
  if (e.target.id === 'surah') { const a = $('#qaudio'); a.src = `https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/${e.target.value}.mp3`; a.play().catch(() => {}); }
});
