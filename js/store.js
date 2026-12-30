// Data layer. Two interchangeable drivers with the same methods:
//   Live - Supabase database, login and file storage (used when config.js is filled in)
//   Demo - this browser only, for trying the site out
const DEVICE = LS.get('device') || (LS.set('device', uid()), LS.get('device')) || uid();

const Live = (() => {
  const C = window.NAFIS, base = (C.supabaseUrl || '').replace(/\/+$/, ''), key = C.supabaseKey;
  let ses = LS.get('session');
  const saveSes = s => { ses = s && s.access_token ? { access_token: s.access_token, refresh_token: s.refresh_token, exp: Date.now() + (s.expires_in || 3600) * 1000, uid: s.user?.id || ses?.uid } : null; ses ? LS.set('session', ses) : LS.del('session'); };
  const net = async (url, o) => { try { return await fetch(url, o); } catch { throw Error('NETWORK'); } };
  let refreshing = null;
  async function token() {
    if (!ses) return key;
    if (ses.exp - Date.now() > 60000) return ses.access_token;
    refreshing ||= (async () => {
      ses = LS.get('session') || ses; // another tab may already have refreshed
      if (ses.exp - Date.now() > 60000) return;
      const r = await net(base + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: ses.refresh_token }) });
      if (r.ok) saveSes(await r.json()); else if (r.status < 500) { saveSes(null); throw Error('EXPIRED'); } else throw Error('NETWORK');
    })().finally(() => refreshing = null);
    await refreshing; return ses.access_token;
  }
  async function hdr(x = {}) { return { apikey: key, Authorization: 'Bearer ' + await token(), ...x }; }
  async function out(r) {
    const s = await r.text(); let j = null; try { j = s ? JSON.parse(s) : null; } catch {}
    if (r.ok) return j;
    const m = j?.message || j?.msg || j?.error_description || j?.error || r.statusText || 'HTTP ' + r.status, c = j?.error_code || j?.code;
    if (c === 'invalid_credentials' || /invalid login/i.test(m)) throw Error('LOGIN');
    if (c === 'user_already_exists') throw Error('EXISTS');
    if (c === 'weak_password') throw Error('WEAK');
    if (c === 'email_not_confirmed') throw Error('CONFIRM');
    if (c === '42501' || r.status === 403) throw Error('FORBIDDEN');
    if (c === 'over_request_rate_limit' || c === 'over_email_send_rate_limit' || r.status === 429) throw Error('TOO_MANY');
    if (c === 'email_address_invalid' || c === 'validation_failed') throw Error('BAD_INPUT');
    if (ERR[m]) throw Error(m);
    console.error('server:', r.status, c, m); throw Error('SERVER');
  }
  const rest = async (path, o = {}) => out(await net(base + '/rest/v1/' + path, { ...o, headers: await hdr({ 'Content-Type': 'application/json', ...(o.headers || {}) }) }));
  const auth = async (path, body, method = 'POST') => out(await net(base + '/auth/v1/' + path, { method, headers: await hdr({ 'Content-Type': 'application/json' }), body: JSON.stringify(body) }));
  const enc = p => p.split('/').map(encodeURIComponent).join('/');
  const one = r => { if (!r?.length) throw Error('FORBIDDEN'); return r[0]; }; // no row changed = blocked by the security rules
  return {
    live: true,
    list: (tb, { order = 'created_at.desc', limit = 1000, eq = {} } = {}) => rest(`${tb}?select=*&order=${order}&limit=${limit}` + Object.entries(eq).map(([k, v]) => `&${k}=eq.${encodeURIComponent(v)}`).join('')),
    insert: async (tb, row) => one(await rest(tb, { method: 'POST', body: JSON.stringify(row), headers: { Prefer: 'return=representation' } })),
    update: async (tb, id, p) => one(await rest(`${tb}?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(p), headers: { Prefer: 'return=representation' } })),
    remove: async (tb, id, col = 'id') => one(await rest(`${tb}?${col}=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=representation' } })),
    upsert: (tb, row) => rest(tb, { method: 'POST', body: JSON.stringify(row), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
    rpc: (fn, a = {}) => rest('rpc/' + fn, { method: 'POST', body: JSON.stringify(a) }),
    async upload(bucket, path, file, onp) {
      const h = await hdr({ 'Content-Type': MIME[extOf(file.name)], 'cache-control': 'max-age=3600' });
      return new Promise((ok, no) => {
        const x = new XMLHttpRequest(); x.open('POST', `${base}/storage/v1/object/${bucket}/${enc(path)}`);
        for (const k in h) x.setRequestHeader(k, h[k]);
        x.upload.onprogress = e => e.lengthComputable && onp?.(e.loaded / e.total);
        x.onload = () => { if (x.status < 300) return ok(path); let m; try { m = JSON.parse(x.responseText).message; } catch {} console.error('upload:', x.status, m); no(Error(/row-level/.test(m) ? 'FORBIDDEN' : x.status === 413 || /maximum allowed size|too large/i.test(m) ? 'TOO_BIG' : /mime/i.test(m) ? 'BAD_TYPE' : 'SERVER')); };
        x.onerror = () => no(Error('NETWORK')); x.send(file);
      });
    },
    async url(bucket, path) {
      if (bucket === 'media') return `${base}/storage/v1/object/public/media/${enc(path)}`;
      const r = await out(await net(`${base}/storage/v1/object/sign/${bucket}/${enc(path)}`, { method: 'POST', headers: await hdr({ 'Content-Type': 'application/json' }), body: '{"expiresIn":3600}' }));
      return base + '/storage/v1' + r.signedURL;
    },
    removeFile: async (bucket, path) => out(await net(`${base}/storage/v1/object/${bucket}/${enc(path)}`, { method: 'DELETE', headers: await hdr() })),
    async signIn(email, password) { saveSes(await auth('token?grant_type=password', { email, password })); },
    async signUp(email, password) { saveSes(null); const r = await auth('signup', { email, password }); if (!r.access_token) throw Error('CONFIRM'); saveSes(r); },
    async signOut() { try { if (ses) await auth('logout', {}); } catch {} saveSes(null); },
    async setPassword(p) { await auth('user', { password: p }, 'PUT'); },
    async me() { if (!ses) return null; try { const r = await rest('profiles?select=*&id=eq.' + ses.uid); return r[0] || { id: ses.uid, role: null, status: 'tiada' }; } catch (e) { if (e.message === 'EXPIRED') return null; throw e; } }
  };
})();

const Demo = (() => {
  const load = tb => LS.get('db_' + tb, []);
  const save = (tb, r) => { if (!LS.set('db_' + tb, r)) throw Error('FULL'); };
  let idb;
  const files = () => idb ||= new Promise((ok, no) => { const r = indexedDB.open('nafisclass', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const fx = async (mode, f) => { const d = await files(); return new Promise((ok, no) => { const q = f(d.transaction('files', mode).objectStore('files')); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); };
  const urls = {};
  const me = () => LS.get('demoUser');
  const OWN = ['resources', 'quizzes', 'question_bank', 'assignments', 'events', 'announcements'];
  const today = () => new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  function log(action, tb, r) { if (['logs', 'visits', 'students', 'attempts', 'teacher_codes'].includes(tb)) return; const l = load('logs'); l.unshift({ id: uid(), who: me()?.name || 'Sistem', action, item: tb, detail: r.title || r.name || r.student_name || r.id, created_at: new Date().toISOString() }); save('logs', l.slice(0, 200)); }
  const can = (tb, r) => me()?.role === 'admin' || (me() && r.owner_id === me().id) || (tb === 'submissions' && load('assignments').some(a => a.id === r.assignment_id && a.owner_id === me()?.id));
  const insert = (tb, row) => { const r = { id: uid(), created_at: new Date().toISOString(), ...(tb === 'resources' ? { downloads: 0 } : {}), ...row }; if (OWN.includes(tb)) { r.owner_id = me()?.id; r.owner_name = me()?.name || 'NafisClass'; } const a = load(tb); a.push(r); save(tb, a); log('insert', tb, r); return r; };
  const RPC = {
    record_visit: a => { const v = load('visits'); if (!v.some(x => x.day === today() && x.device === a.p_device)) { v.push({ day: today(), device: a.p_device }); save('visits', v); } if (a.p_name) { const s = load('students').filter(x => x.device !== a.p_device); const old = load('students').find(x => x.device === a.p_device); s.push({ device: a.p_device, name: a.p_name, school: a.p_school, first_seen: old?.first_seen || new Date().toISOString(), last_seen: new Date().toISOString() }); save('students', s); } },
    count_download: a => { const r = load('resources'), x = r.find(y => y.id === a.p_id); if (x) { x.downloads = (x.downloads || 0) + 1; save('resources', r); } },
    submit_attempt: a => { insert('attempts', { quiz_id: a.p_quiz, device: a.p_device, student_name: a.p_name || 'Tetamu', score: a.p_score, total: a.p_total }); },
    submit_work: a => { if (load('submissions').filter(s => s.device === a.p_device && s.assignment_id === a.p_assignment).length >= 5) throw Error('TOO_MANY'); insert('submissions', { assignment_id: a.p_assignment, device: a.p_device, student_name: a.p_name, answer: a.p_answer, file_path: a.p_path, file_name: a.p_file, file_size: a.p_size }); },
    my_work: a => load('submissions').filter(s => s.device === a.p_device).reverse(),
    admin_exists: () => true,
    admin_stats: () => { const v = load('visits'), c = tb => load(tb).length, days = []; for (let i = 13; i >= 0; i--) { const d = new Date(Date.now() + 288e5 - i * 864e5).toISOString().slice(0, 10); days.push({ day: d, n: v.filter(x => x.day === d).length }); }
      return { visitors: new Set(v.map(x => x.device)).size, today: v.filter(x => x.day === today()).length, students: c('students'), teachers: load('profiles').filter(p => p.role === 'guru' && p.status === 'lulus').length, pending: load('profiles').filter(p => p.status === 'menunggu').length, documents: c('resources'), downloads: load('resources').reduce((s, r) => s + (r.downloads || 0), 0), quizzes: load('quizzes').filter(q => q.visibility === 'umum').length, attempts: c('attempts'), assignments: c('assignments'), submissions: c('submissions'), storage: load('resources').concat(load('submissions'), load('assignments')).reduce((s, r) => s + (r.file_path ? r.file_size || 0 : 0), 0), days }; }
  };
  return {
    live: false,
    async list(tb, { order = 'created_at.desc', limit = 1000, eq = {} } = {}) {
      const [k, dir] = order.split('.'); const u = me();
      let r = load(tb).filter(x => Object.entries(eq).every(([a, b]) => String(x[a]) === String(b)));
      if ('visibility' in (r[0] || {})) r = r.filter(x => u?.role === 'admin' || (u && x.owner_id === u.id) || (u && x.visibility === 'guru') || (x.visibility === 'umum' && (!x.publish_at || new Date(x.publish_at) <= Date.now())));
      if (tb === 'submissions') r = r.filter(x => can(tb, x));
      if (tb === 'attempts' && u?.role !== 'admin') { const mine = load('quizzes').filter(q => q.owner_id === u?.id).map(q => q.id); r = r.filter(x => mine.includes(x.quiz_id)); }
      return r.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (dir === 'desc' ? -1 : 1)).slice(0, limit);
    },
    insert: async (tb, row) => insert(tb, row),
    async update(tb, id, p) { const a = load(tb), r = a.find(x => x.id === id); if (!r) throw Error('NOT_FOUND'); if (!can(tb, r)) throw Error('FORBIDDEN'); Object.assign(r, p); save(tb, a); log('update', tb, r); return r; },
    async remove(tb, id, col = 'id') { const a = load(tb), r = a.find(x => x[col] === id); if (!r) return; if (!can(tb, r)) throw Error('FORBIDDEN'); save(tb, a.filter(x => x !== r)); if (tb === 'assignments') save('submissions', load('submissions').filter(s => s.assignment_id !== id)); if (tb === 'quizzes') save('attempts', load('attempts').filter(s => s.quiz_id !== id)); log('delete', tb, r); return r; },
    async upsert(tb, row) { const a = load(tb).filter(x => x.id !== row.id); a.push(row); save(tb, a); log('update', tb, row); },
    rpc: async (fn, a = {}) => RPC[fn](a),
    async upload(bucket, path, file, onp) { onp?.(.4); await fx('readwrite', s => s.put(file, bucket + '/' + path)); onp?.(1); return path; },
    async url(bucket, path) { const k = bucket + '/' + path; if (urls[k]) return urls[k]; const f = await fx('readonly', s => s.get(k)); if (!f) throw Error('NOT_FOUND'); return urls[k] = URL.createObjectURL(new Blob([f], { type: MIME[extOf(path)] })); },
    async removeFile(bucket, path) { await fx('readwrite', s => s.delete(bucket + '/' + path)); },
    async demoLogin(role) { const u = role === 'admin' ? { id: 'demo-admin', name: 'Nur Nafis', role: 'admin', status: 'lulus' } : { id: 'demo-guru', name: 'Cikgu Demo', role: 'guru', status: 'lulus' }; if (!load('profiles').some(p => p.id === u.id)) save('profiles', [...load('profiles'), { ...u, created_at: new Date().toISOString() }]); LS.set('demoUser', u); },
    async signOut() { LS.del('demoUser'); },
    async me() { const u = me(); return u && (load('profiles').find(p => p.id === u.id) || null); }
  };
})();

const DB = window.NAFIS.supabaseUrl && window.NAFIS.supabaseKey ? Live : Demo;
