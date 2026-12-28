/* ============ view.js: draws the arena, the units and the fight on the canvas. Decides nothing. ============ */
(() => {
  const W = 1280, H = 720, TW = 96, TH = 66, BX = 208, BY = 132, BENCH_Y = 510, BENCH_X = 304, BENCH_W = 84;
  const cv = document.getElementById('view'), cx = cv.getContext('2d'), ui = document.getElementById('ui');
  let still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const V = { s: 1, ox: 0, oy: 0, map: 'ringstone' };

  /* ---------- pictures load when first needed ---------- */
  const pics = {};
  function pic(path) {
    if (!pics[path]) { const i = pics[path] = new Image(); i.onload = () => { i.ok = true; i.waiting?.forEach(f => f()); }; i.waiting = []; i.src = 'assets/' + path + '.webp'; }
    return pics[path];
  }
  function whenReady(path, f) { const i = pic(path); i.ok ? f() : i.waiting.push(f); }

  function fit() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    V.s = Math.min(w / W, h / H); V.ox = (w - W * V.s) / 2; V.oy = (h - H * V.s) / 2; V.d = d; V.w = w; V.h = h;
    ui.style.transform = `translate(${V.ox}px, ${V.oy}px) scale(${V.s})`;
  }
  addEventListener('resize', fit); fit();
  const toStage = e => ({ x: (e.clientX - V.ox) / V.s, y: (e.clientY - V.oy) / V.s });
  const cell = (x, y) => ({ x: BX + (x + .5) * TW, y: BY + (y + .5) * TH });
  const bench = i => ({ x: BENCH_X + (i + .5) * BENCH_W, y: BENCH_Y });
  function spot(p) {                                         // what is under a stage point
    if (p.x >= BX && p.x < BX + 9 * TW && p.y >= BY && p.y < BY + 5 * TH) return { x: Math.floor((p.x - BX) / TW), y: Math.floor((p.y - BY) / TH) };
    if (p.x >= BENCH_X && p.x < BENCH_X + 8 * BENCH_W && Math.abs(p.y - BENCH_Y) < 36) return { i: Math.floor((p.x - BENCH_X) / BENCH_W) };
    return null;
  }

  function drawMap() {
    const m = G.MAPS[V.map], im = pic('maps/' + V.map); if (!im.ok) return;
    const L = -V.ox / V.s, T = -V.oy / V.s, R = L + V.w / V.s, B = T + V.h / V.s, px = 640, py = 300;
    const k = Math.max(.98, (px - L) / (1600 * m.cx), (R - px) / (1600 * (1 - m.cx)), (py - T) / (900 * m.cy), (B - py) / (900 * (1 - m.cy)));
    cx.imageSmoothingEnabled = true; cx.drawImage(im, px - 1600 * k * m.cx, py - 900 * k * m.cy, 1600 * k, 900 * k);
    cx.imageSmoothingEnabled = false;
  }
  function drawBoard(o) {
    for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) {
      const p = cell(x, y), odd = (x + y) % 2;
      cx.fillStyle = x < 4 ? `rgba(110,190,255,${odd ? .2 : .13})` : x > 4 ? `rgba(255,110,100,${odd ? .2 : .13})` : `rgba(255,255,255,${odd ? .1 : .06})`;
      if (o.hover && o.hover.x === x && o.hover.y === y) cx.fillStyle = 'rgba(255,255,255,.5)';
      cx.fillRect(p.x - TW / 2 + 2, p.y - TH / 2 + 2, TW - 4, TH - 4);
      cx.strokeStyle = x < 4 ? 'rgba(170,215,255,.38)' : x > 4 ? 'rgba(255,150,140,.42)' : 'rgba(255,255,255,.2)'; cx.lineWidth = 1.5;
      cx.strokeRect(p.x - TW / 2 + 2, p.y - TH / 2 + 2, TW - 4, TH - 4);
    }
    if (o.bench) for (let i = 0; i < 8; i++) {
      const p = bench(i); cx.fillStyle = o.hover && o.hover.i === i ? 'rgba(255,255,255,.45)' : 'rgba(9,16,38,.55)';
      cx.fillRect(p.x - BENCH_W / 2 + 3, p.y - 24, BENCH_W - 6, 52);
    }
  }

  /** Draws frame f of an animation with the unit's feet at x,y. */
  function sprite(g, art, anim, f, x, y, k, flip, alpha) {
    const a = G.ART[art], im = pic('units/' + art); if (!im.ok) return;
    const [s, n] = a.a[anim], i = s + Math.min(n - 1, Math.max(0, f));
    g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.translate(x, y); g.scale(flip ? -k : k, k);
    g.drawImage(im, i % a.c * a.w, Math.floor(i / a.c) * a.h, a.w, a.h, a.ox - a.cx, a.oy - a.foot, a.w, a.h); g.restore();
  }
  const now = () => performance.now() / 1000;
  const loop = (art, anim, fps, off) => { const n = G.ART[art].a[anim][1]; return still ? 0 : Math.floor(now() * fps + (off || 0)) % n; };
  const sizeOf = (d, star) => (d.boss ? 2.5 : 2) * (1 + (star - 1) * .12);
  function shadow(x, y, w) { cx.fillStyle = 'rgba(0,0,0,.38)'; cx.beginPath(); cx.ellipse(x, y, w, w * .32, 0, 0, 7); cx.fill(); }
  function stars(x, y, n) {
    cx.fillStyle = '#ffd23f'; cx.strokeStyle = '#1b1400'; cx.lineWidth = 3;
    for (let i = 0; i < n; i++) {
      const a = x + (i - (n - 1) / 2) * 15; cx.beginPath();
      cx.moveTo(a, y - 6); cx.lineTo(a + 6, y); cx.lineTo(a, y + 6); cx.lineTo(a - 6, y); cx.closePath(); cx.stroke(); cx.fill();
    }
  }
  function idle(u, x, y, o = {}) {
    const d = G.UNITS[u.id], k = sizeOf(d, u.star);
    if (!o.lift) shadow(x, y + 16, d.boss ? 46 : 27);
    sprite(cx, d.art, 'idle', loop(d.art, 'idle', 12, (u.x || 0) * 3 + (u.y || 0) * 5), x, y + 16 - (o.lift ? 14 : 0), k, o.flip, o.alpha);
    if (u.star > 1) stars(x, y + 28, u.star);
  }

  /* ---------- a fight being shown ---------- */
  class Show {
    constructor(sim) { this.sim = sim; this.clock = 0; this.a = {}; this.fx = []; this.text = []; this.shots = []; this.gone = {}; }
    /** Moves the fight on by dt seconds and turns its events into animations. */
    play(dt) {
      const T = G.TPS; this.clock += dt * T; let n = 0;
      while (this.sim.t < this.clock && !this.sim.over && n++ < 40) { this.sim.tick(); this.read(); }
      if (this.sim.over) this.end = (this.end || 0) + dt;
    }
    read() {
      for (const e of this.sim.events) {
        const t = e.t, u = e.u, at = u && { x: u.x, y: u.y };
        if (e.type === 'attack') this.a[u.uid] = { anim: 'atk', t, hit: e.wind, face: Math.sign(e.target.x - u.x) || (u.side ? -1 : 1) };
        else if (e.type === 'shot') this.shots.push({ t, end: t + e.fly, u, to: e.target, cast: e.cast });
        else if (e.type === 'hurt') {
          this.text.push({ t, x: u.x + (this.text.length % 3 - 1) * .16, y: u.y, s: String(e.d), c: e.crit ? '#ffd23f' : e.big ? '#ffb27a' : '#fff', big: e.crit || e.big });
          if (this.text.length > 60) this.text.shift();
          if (e.src && e.src.range === 1) this.fx.push({ t, ...at, art: e.big ? 'fx_slashfrenzy' : 'fx_clawslash', k: e.big ? 1.1 : 1.7, up: 24 });
          this.a[u.uid + 'h'] = { t };
        }
        else if (e.type === 'blast') this.fx.push({ t, x: e.x, y: e.y, art: e.u.side ? 'fx_f4_shadownova' : 'fx_explosionblueelectrical', k: e.u.side ? 1.3 : 3, up: 10 });
        else if (e.type === 'guard') this.fx.push({ t, ...at, art: 'fx_buff', k: 2, up: 26 });
        else if (e.type === 'rise') { this.fx.push({ t, ...at, art: 'fx_teleportrecallwhite', k: 1.8, up: 34 }); this.text.push({ t, ...at, s: 'Not yet!', c: '#c58bff', big: true }); }
        else if (e.type === 'frozen') this.fx.push({ t, ...at, art: 'fx_frozen', k: 1.6, up: 22, hold: e.ticks });
        else if (e.type === 'die') { this.gone[u.uid] = t; this.fx.push({ t, ...at, art: 'fx_whiteexplosion', k: .9, up: 22 }); }
      }
      this.sim.events.length = 0;
    }
    pos(u) {
      const f = Math.min(1, Math.max(0, (this.clock - u.moveAt) / G.MOVE)), x = u.px + (u.x - u.px) * f, y = u.py + (u.y - u.py) * f;
      return { ...cell(x, y), moving: f < 1 };
    }
    draw() {
      const C = this.clock, T = G.TPS;
      const list = this.sim.units.map(u => ({ u, p: this.pos(u) })).sort((a, b) => a.p.y - b.p.y);
      for (const { u, p } of list) {
        const art = u.d.art, A = G.ART[art].a, k = sizeOf(u.d, u.star);
        const foe = u.target && !u.target.dead ? Math.sign(u.target.x - u.x) : 0;
        let face = foe || (u.side ? -1 : 1), anim = 'idle', f = loop(art, 'idle', 12, u.uid), alpha = 1;
        const at = this.a[u.uid];
        if (u.dead) {
          const el = (C - this.gone[u.uid]) / T; anim = 'die'; f = Math.floor(el * 14); alpha = 1 - Math.max(0, el - .7) / .5; if (alpha <= 0) continue;
        } else if (p.moving) { anim = 'run'; f = loop(art, 'run', 13, u.uid); face = Math.sign(u.x - u.px) || face; }
        else if (at && C - at.t < at.hit / .5) { anim = 'atk'; f = Math.floor((C - at.t) / (at.hit / .5) * A.atk[1]); face = at.face; }
        else if (C < u.stun) f = 0;
        const hit = this.a[u.uid + 'h'], shake = !still && hit && C - hit.t < 3 ? (Math.floor(C * 2) % 2 ? 2 : -2) : 0;
        shadow(p.x, p.y + 16, u.d.boss ? 46 : 27);
        sprite(cx, art, anim, f, p.x + shake, p.y + 16, k, face < 0, alpha);
        if (u.dead) continue;
        const a = G.ART[art], top = p.y + 16 - (a.foot - a.top) * k - 12, w = u.d.boss ? 110 : 54, h = u.d.boss ? 9 : 6, y = Math.max(66, top), full = Math.max(u.max, u.hp + u.shield);
        cx.fillStyle = '#0b1226'; cx.fillRect(p.x - w / 2 - 2, y - 2, w + 4, h + 7);
        cx.fillStyle = u.side ? '#ff6257' : '#5fe0a4'; cx.fillRect(p.x - w / 2, y, w * u.hp / full, h);
        cx.fillStyle = '#e8eefc'; cx.fillRect(p.x - w / 2 + w * u.hp / full, y, w * u.shield / full, h);
        cx.fillStyle = C < u.slow ? '#6fe3ff' : '#ffd23f'; cx.fillRect(p.x - w / 2, y + h + 1, w * u.energy / 100, 2);
        if (u.star > 1) stars(p.x, p.y + 28, u.star);
      }
      this.shots = this.shots.filter(s => C < s.end);
      for (const s of this.shots) {
        const f = (C - s.t) / (s.end - s.t), a = this.pos(s.u), b = this.pos(s.to), col = s.u.d.faction ? G.TRAITS[s.u.d.faction].colour : '#ffb27a';
        for (let i = 0; i < 5; i++) {
          const g = Math.max(0, f - i * .05), r = (s.cast ? 9 : 6) - i;
          cx.globalAlpha = 1 - i * .18; cx.fillStyle = i ? col : '#fff';
          cx.fillRect(Math.round((a.x + (b.x - a.x) * g - r / 2) / 2) * 2, Math.round((a.y - 22 + (b.y - a.y) * g - Math.sin(g * 3.14) * 18 - r / 2) / 2) * 2, r, r);
        }
        cx.globalAlpha = 1;
      }
      this.fx = this.fx.filter(e => {
        const a = G.FX[e.art], n = a.a.p[1], el = (C - e.t) / T; let i = Math.floor(el * 18);
        if (e.hold) { if (C - e.t > e.hold) return false; i = Math.min(i, Math.floor(n * .7)); } else if (i >= n) return false;
        const im = pic('fx/' + e.art), p = cell(e.x, e.y); if (!im.ok) return true;
        cx.drawImage(im, i % a.c * a.w, Math.floor(i / a.c) * a.h, a.w, a.h, p.x - a.w * e.k / 2, p.y - e.up - a.h * e.k / 2, a.w * e.k, a.h * e.k); return true;
      });
      this.text = this.text.filter(e => C - e.t < 16);
      cx.textAlign = 'center'; cx.lineWidth = 5; cx.strokeStyle = '#0b1226'; cx.lineJoin = 'round';
      if (V.numbers !== false) for (const e of this.text) {
        const p = cell(e.x, e.y), y = p.y - 34 - (C - e.t) * 2; cx.globalAlpha = Math.min(1, (16 - (C - e.t)) / 6);
        cx.font = `${e.big ? 30 : 22}px m6x11, sans-serif`; cx.strokeText(e.s, p.x, y); cx.fillStyle = e.c; cx.fillText(e.s, p.x, y);
      }
      cx.globalAlpha = 1;
      const over = this.sim.t - 30 * T;
      if (over > 0) { cx.font = '26px m6x11, sans-serif'; cx.strokeText('Overtime: damage is rising', 640, 488); cx.fillStyle = '#ff6257'; cx.fillText('Overtime: damage is rising', 640, 488); }
    }
  }

  function frame() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#0b1226'; cx.fillRect(0, 0, cv.width, cv.height);
    const k = V.d * V.s; cx.setTransform(k, 0, 0, k, V.ox * V.d, V.oy * V.d);
    drawMap();
  }
  /** The menu picture: a small party on the left faces a huge boss on the right. */
  function poster(boss, party) {
    const L = -V.ox / V.s, R = L + V.w / V.s, T = -V.oy / V.s, B = T + V.h / V.s, t = still ? 0 : now();
    let g = cx.createLinearGradient(L, 0, 760, 0); g.addColorStop(0, 'rgba(10,8,28,.88)'); g.addColorStop(.45, 'rgba(10,8,28,.6)'); g.addColorStop(1, 'rgba(10,8,28,0)');
    cx.fillStyle = g; cx.fillRect(L, T, 760 - L, B - T);
    g = cx.createLinearGradient(0, 470, 0, B); g.addColorStop(0, 'rgba(10,8,28,0)'); g.addColorStop(1, 'rgba(10,8,28,.75)'); cx.fillStyle = g; cx.fillRect(L, 470, R - L, B - 470);
    const big = (art, x, y, k, flip, w) => { shadow(x, y, w); sprite(cx, art, 'idle', loop(art, 'idle', 10, x), x, y, k, flip); };
    big(boss, 985, 580, G.ART[boss].w > 150 ? 5 : 5.6, true, 150);
    big(party[1], 634, 556, 3, false, 40); big(party[2], 738, 646, 3, false, 42); big(party[0], 548, 686, 3.2, false, 44);
    for (let i = 0; i < 12; i++) {                             // a few drifting sparks
      const a = i * 137.5, x = L + (a * 7.3 + t * (6 + i % 5 * 3)) % (R - L), y = B - (a * 3.1 + t * (14 + i % 7 * 5)) % (B - T), z = 2 + i % 3 * 2;
      cx.globalAlpha = .25 + .35 * Math.abs(Math.sin(t * .8 + i)); cx.fillStyle = '#ffd98a'; cx.fillRect(x, y, z, z);
    }
    cx.globalAlpha = 1;
  }
  /** An animated portrait on its own small canvas. */
  const faces = new Set();
  function face(c, art, w, h, k, attacks) {
    c.width = w; c.height = h; c.style.width = w + 'px'; c.style.height = h + 'px';
    faces.add({ c, art, k, attacks, from: now() }); return c;
  }
  function drawFaces() {
    for (const f of faces) {
      if (!f.c.isConnected) { if (f.seen) faces.delete(f); continue; } f.seen = true;
      const g = f.c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, f.c.width, f.c.height);
      const n = G.ART[f.art].a.atk[1], i = Math.floor(((now() - f.from) % 4 - 1.2) * 14);   // some show their attack every 4 seconds
      if (f.attacks && !still && i >= 0 && i < n) sprite(g, f.art, 'atk', i, f.c.width / 2, f.c.height - 5, f.k);
      else sprite(g, f.art, 'idle', loop(f.art, 'idle', 12), f.c.width / 2, f.c.height - 5, f.k);
    }
  }
  Object.assign(V, { cx, cv, TW, TH, cell, bench, spot, toStage, frame, drawBoard, idle, Show, face, drawFaces, poster, pic, whenReady, fit, motion: on => { still = !on; }, calm: () => still });
  G.View = V;
})();
