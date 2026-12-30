// Original pixel-art night scene for the Hijri calendar card. Drawn in code: no image files, no licence needed.
// Seamless loop: every movement is a function of p (0..1) that completes a WHOLE number of cycles per loop,
// so the frame at p = 1 is exactly the frame at p = 0.
const SCENE_LOOP = 40000; // ms
const SCENE_PX = 2;       // one drawn pixel = 2 screen pixels
const SPRITES = {
  pal: { k: '#15131f', h: '#2a1d20', s: '#e6a878', d: '#c07f52', w: '#2f9e86', v: '#207463', p: '#2b4a78', q: '#1e3558', W: '#f3eddd', X: '#c9bfae', Y: '#fff6d6', P: '#e9dcae', G: '#b8893c', n: '#7a4a2b', e: '#15131f' },
  boy: ['......kkkkk.....', '.....kkkkkkk....', '.....kkkkkkk....', '.....hhsssss....', '.....hsssess....', '.....hsssssss...', '......sssss.....', '......dsss......', '....wwwwww......', '...wwwwwwww..s..', '...wwwwwwww.ss..', '..wwwwvwwwwsss..', '..wwwwvvwwwws...', '..wwwwwvvww.....', '..wwwwwwww......', '..wwwwwwww......'],
  legs: ['..pppppppppp....', '.ppppppppppppp..', 'spppqqqqqqqqpp..', 'ss.pppppppppp...'],
  girl: ['....WWWWW.....', '...WWWWWWW....', '...WWWsssW....', '...WWssess....', '...WWsssss....', '...WWWsssW....', '...WWWWWWW....', '..WWWWWWWWW...', '..WWWXWWWWW...', '.WWWWXWWWWWW..', '.WWWWWXWWWWss.', '.WWWWWWXXWWW..', '.WWWWWWWWWWW..', '.WWWWWWWWWWW..'],
  skirt: ['WWWWWWWWWWWWW.', 'WWWXWWWWWWWWWW', 'WWWWXXXXXXWWWW', '.WWWWWWWWWWWW.'],
  quran: ['Y........Y', 'YYY....YYY', 'GYYYYYYYYG', '.GGYYYYGG.', '...nnnn...', '....nn....', '...n..n...', '..n....n..']
};

function nightScene(cv, hijriDay) {
  const cx2 = cv.getContext('2d'), TAU = Math.PI * 2;
  let W, H, back, front, stars, clouds, cx, G, last = -1;
  const layer = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const wave = (p, cycles, off = 0) => Math.sin(TAU * (p * cycles + off));
  const sprite = (g, rows, x, y) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { g.fillStyle = SPRITES.pal[r[i]]; g.fillRect(x + i, y + j, 1, 1); } });

  function build() {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    cx = W >> 1; G = H - 15;
    // sky: flat bands with dithered joins
    back = layer(); let g = back.getContext('2d');
    const sky = ['#12132b', '#171b3a', '#1d264c', '#25345f', '#304673', '#3d5985'], band = G / sky.length;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let b = Math.min(sky.length - 1, Math.floor(y / band)); const left = (b + 1) * band - y;
      if (b < sky.length - 1 && left < 5 && (left < 2.5 ? (x + y) % 2 : (x % 2 && y % 2))) b++;
      g.fillStyle = sky[b]; g.fillRect(x, y, 1, 1);
    }
    // everything in front of the glow
    front = layer(); g = front.getContext('2d');
    const ridge = (x, peaks, slope) => Math.max(...peaks.map(([px, h]) => h - Math.abs(x - cx - px) * slope));
    const far = [], near = [];
    for (let i = 1; i < 12; i++) for (const s of [-1, 1]) { far.push([s * (24 + i * 30), 30 + (i * 13 + (s > 0 ? 5 : 0)) % 14]); near.push([s * (30 + i * 23), 13 + (i * 7 + (s > 0 ? 3 : 0)) % 9]); }
    for (let x = 0; x < W; x++) {
      const h = Math.round(ridge(x, far, .85)), y = G - h, inward = x < cx ? 1 : -1, facing = ridge(x + inward, far, .85) < ridge(x, far, .85);
      if (h > 0) {
        g.fillStyle = facing ? '#5a6480' : '#434c69'; g.fillRect(x, y, 1, h);
        if (facing && Math.abs(x - cx) < 64) { g.fillStyle = '#f0a85c'; g.fillRect(x, y, 1, 2); g.fillStyle = '#a97a68'; g.fillRect(x, y + 2, 1, 2); }
        else { g.fillStyle = '#7480a0'; g.fillRect(x, y, 1, 1); }
      }
      const h2 = Math.round(ridge(x, near, .6)); if (h2 > 0) { g.fillStyle = '#1f3f3a'; g.fillRect(x, G - h2, 1, h2); g.fillStyle = '#2f5a49'; g.fillRect(x, G - h2, 1, (x * 7) % 3 + 1); }
    }
    // mosque silhouette
    const M = '#1c2a55', L = '#2b3d70'; g.fillStyle = M;
    const dome = (x, base, r) => { for (let j = 0; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j) * (j < r * .35 ? 1.06 : 1)); g.fillRect(x - w, base - j, w * 2 + 1, 1); } g.fillRect(x, base - r - 4, 1, 5); };
    const crescent = (x, y) => { g.fillRect(x - 1, y, 2, 1); g.fillRect(x - 2, y + 1, 1, 2); g.fillRect(x - 1, y + 3, 3, 1); };
    const tower = (x, h) => { g.fillStyle = M; g.fillRect(x - 2, G - h, 5, h); g.fillRect(x - 3, G - h * .55 | 0, 7, 2); g.fillRect(x - 3, G - h, 7, 2); g.fillRect(x - 1, G - h - 4, 3, 4); g.fillRect(x, G - h - 9, 1, 6); g.fillStyle = L; g.fillRect(x - 1, G - h + 4, 1, 3); };
    g.fillRect(cx - 34, G - 13, 69, 13); g.fillRect(cx - 15, G - 19, 31, 8);
    dome(cx, G - 19, 13); dome(cx - 22, G - 13, 6); dome(cx + 22, G - 13, 6); crescent(cx, G - 39);
    tower(cx - 31, 36); tower(cx + 31, 36); tower(cx - 40, 27); tower(cx + 40, 27);
    // ground and prayer mats
    g.fillStyle = '#10122a'; g.fillRect(0, G, W, H - G); g.fillStyle = '#1a1e3e'; g.fillRect(0, G, W, 1);
    const mat = (x, w, a, b) => { g.fillStyle = a; g.fillRect(x, G + 6, w, 4); g.fillStyle = b; g.fillRect(x + 1, G + 7, w - 2, 1); g.fillStyle = '#e9dcae'; for (let j = 0; j < 4; j += 2) { g.fillRect(x - 1, G + 6 + j, 1, 1); g.fillRect(x + w, G + 6 + j, 1, 1); } };
    mat(cx - 36, 18, '#7b3f6d', '#d58bb5'); mat(cx + 2, 25, '#a33d35', '#f0a85c');
    // stars and clouds
    stars = Array.from({ length: Math.round(W * G / 210) }, () => ({ x: rnd() * W | 0, y: rnd() * (G - 30) | 0, k: 4 + (rnd() * 9 | 0), o: rnd(), big: false })).filter(s => s.y < 6 || s.y > 47 || s.x > W - 42); // keep the date text clear
    stars.forEach((s, i) => { s.big = i % 7 === 0 && s.y > G - 62 && Math.abs(s.x - cx) > 14; });
    clouds = [[.05, G - 52, 20], [.45, G - 60, 15], [.75, G - 44, 24]];
  }

  function moon(g) {
    const r = 8, mx = W - 19, my = 18, age = ((hijriDay || 15) - .5) / 29.53, c = Math.cos(TAU * age);
    g.fillStyle = 'rgba(255,240,190,.10)'; for (let j = -12; j <= 12; j++) { const w = Math.round(Math.sqrt(144 - j * j)); g.fillRect(mx - w, my + j, w * 2 + 1, 1); }
    for (let j = -r; j <= r; j++) { const w = Math.sqrt(r * r - j * j); for (let i = -Math.round(w); i <= Math.round(w); i++) { const lit = age < .5 ? i >= c * w : i <= -c * w; g.fillStyle = lit ? ((i * 3 + j * 5) % 11 === 0 ? '#e8d59a' : '#fdf0c0') : '#2a3258'; g.fillRect(mx + i, my + j, 1, 1); } }
  }

  function draw(p) {
    p -= Math.floor(p); const g = cx2;
    g.drawImage(back, 0, 0);
    for (const s of stars) {
      const b = wave(p, s.k, s.o); g.fillStyle = b > .3 ? '#fff3c4' : b > -.5 ? '#b9b78f' : '#6d7596'; g.fillRect(s.x, s.y, 1, 1);
      if (s.big && b > -.2) { const n = b > .55 ? 2 : 1; g.fillStyle = '#f7d77a'; g.fillRect(s.x - n, s.y, n * 2 + 1, 1); g.fillRect(s.x, s.y - n, 1, n * 2 + 1); g.fillStyle = '#fffbe6'; g.fillRect(s.x, s.y, 1, 1); }
    }
    moon(g);
    // two shooting stars per loop, each fully gone before the loop ends
    for (const [at, sx, sy] of [[.22, .15, G - 74], [.68, .5, G - 66]]) { const q = (p - at) / .022; if (q > 0 && q < 1) for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,246,205,${(1 - i / 9) * Math.sin(q * Math.PI)})`; g.fillRect(Math.round(sx * W + q * 34) - i, Math.round(sy + q * 15 - i * .45), 1, 1); } }
    // breathing glow behind the mosque
    ['#4d6288', '#8f8a8c', '#e0a963', '#f6c558', '#fcdc62', '#fff08a'].forEach((c, n) => { const r = 47 - n * 6 + Math.round(wave(p, 5, -n * .07) * 1.4); g.fillStyle = c; for (let j = 0; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); g.fillRect(cx - w, G - j, w * 2 + 1, 1); } });
    // clouds cross the full wrap width exactly once per loop
    g.fillStyle = 'rgba(150,170,210,.28)';
    for (const [x0, y, w] of clouds) { const span = W + 60, x = Math.round(((x0 + p) % 1) * span) - 40; g.fillRect(x, y, w, 2); g.fillRect(x + 4, y - 2, w - 9, 2); g.fillRect(x - 3, y + 2, w + 7, 1); }
    g.drawImage(front, 0, 0);
    // mosque windows
    for (let i = -3; i <= 3; i++) { g.fillStyle = wave(p, 9 + Math.abs(i), i * .23) > -.6 ? '#ffd873' : '#e0a94f'; g.fillRect(cx + i * 8, G - 9, 2, 4); }
    // girl in telekung reading the Quran: small breath, and a page turns three times per loop
    const gy = G - 9, gx = cx - 35, bg = wave(p, 10, .3) > .2 ? 1 : 0;
    sprite(g, SPRITES.girl, gx, gy + bg); sprite(g, SPRITES.skirt, gx, gy + 14);
    const qx = gx + 15, qy = G + 2; g.fillStyle = `rgba(255,232,150,${.10 + .04 * wave(p, 8)})`; for (let j = -7; j <= 7; j++) { const w = Math.round(Math.sqrt(49 - j * j)); g.fillRect(qx + 5 - w, qy + 2 + j, w * 2, 1); } sprite(g, SPRITES.quran, qx, qy);
    const f = (p * 3 + .5) % 1 / .05; if (f < 1) { g.fillStyle = '#fffdf0'; const a = Math.PI * f; for (let i = 0; i < 5; i++) g.fillRect(Math.round(qx + 4.5 - Math.cos(a) * i), Math.round(qy + 2 - Math.sin(a) * i * .9), 1, 1); }
    // boy making dua
    const bx = cx + 6, by = G - 11, bb = wave(p, 9) > .2 ? 1 : 0;
    sprite(g, SPRITES.boy, bx, by + bb); sprite(g, SPRITES.legs, bx, by + 16);
    // lamp
    const lx = cx + 36, fl = wave(p, 37) + wave(p, 53, .4); g.fillStyle = `rgba(255,190,90,${.14 + .025 * fl})`; for (let j = -8; j <= 8; j++) { const w = Math.round(Math.sqrt(64 - j * j)); g.fillRect(lx - w, G + 3 + j, w * 2 + 1, 1); }
    g.fillStyle = '#8b5a2f'; g.fillRect(lx - 2, G + 7, 5, 2); g.fillRect(lx - 1, G - 3, 3, 1); g.fillRect(lx - 2, G - 1, 1, 8); g.fillRect(lx + 2, G - 1, 1, 8); g.fillRect(lx - 2, G - 2, 5, 1);
    g.fillStyle = '#ffb347'; g.fillRect(lx - 1, G + 3, 3, 4); g.fillStyle = '#fff0b0'; g.fillRect(lx, G + (fl > .3 ? 1 : 2), 1, 4);
    // fireflies on closed paths
    for (let i = 0; i < 7; i++) { const a = wave(p, 6 + i, i * .31); if (a > 0) { g.fillStyle = `rgba(222,245,140,${a})`; g.fillRect(Math.round(cx + (i - 3) * W / 7.5 + wave(p, 1 + i % 3, i * .2) * 8), Math.round(G - 7 + wave(p, 2 + i % 2, i * .37) * 6), 1, 1); } }
  }

  const size = () => { const r = cv.parentElement; const w = Math.ceil(r.clientWidth / SCENE_PX), h = Math.ceil(r.clientHeight / SCENE_PX); if (!w || !h || (w === W && h === H)) return; W = cv.width = w; H = cv.height = h; cv.style.width = w * SCENE_PX + 'px'; cv.style.height = h * SCENE_PX + 'px'; build(); draw(still ? 0 : performance.now() / SCENE_LOOP); };
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  cv.sceneDraw = p => draw(p); // used by tests
  const ro = new ResizeObserver(size); ro.observe(cv.parentElement); size();
  if (!still) requestAnimationFrame(function tick(now) {
    if (!cv.isConnected) return ro.disconnect();
    const n = Math.floor(now / 66); if (W && n !== last) { last = n; draw(now / SCENE_LOOP); } // about 15 pictures a second
    requestAnimationFrame(tick);
  });
}
