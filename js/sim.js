/* ============ sim.js: the fight. No graphics, no clock, no Math.random. ============
 * The same two teams and seed always give exactly the same fight, on any device. That is what will let friends
 * play each other online: only the teams and the seed need sending, and each browser plays the fight itself.
 * A team is { hero, units: [{ id, star, x, y, ba, bh }] }, x 0..3 (3 = front line), y 0..4. Side B is mirrored.
 */
(() => {
  const COLS = 9, ROWS = 5, TPS = 20, MOVE = 8;        // 20 steps a second; a move takes 8 steps
  const OVERTIME = 30 * TPS, LIMIT = 60 * TPS;
  const STAR = [0, 1, 1.8, 3.2];

  /** A small random number generator that behaves the same everywhere. */
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.state = () => a;
    return f;
  }

  /** How many different units of each trait a team has. */
  function traitCounts(units) {
    const seen = {}, n = {};
    for (const u of units) {
      if (seen[u.id]) continue; seen[u.id] = 1;
      const d = G.UNITS[u.id]; if (d.wild) continue;
      n[d.faction] = (n[d.faction] || 0) + 1; n[d.role] = (n[d.role] || 0) + 1;
    }
    return n;
  }
  const traitLevel = n => n >= 4 ? 2 : n >= 2 ? 1 : 0;
  function statsOf(u) {
    const d = G.UNITS[u.id], m = STAR[u.star] * (u.k || 1);
    return { hp: Math.round(d.hp * m) + (u.bh || 0), atk: Math.round(d.atk * m) + (u.ba || 0), period: d.period, range: d.range };
  }

  class Sim {
    constructor(a, b, seed) {
      this.t = 0; this.rand = rng(seed); this.units = []; this.queue = []; this.events = []; this.over = null;
      this.rise = [a.hero === 'soul', b.hero === 'soul'];
      [a, b].forEach((team, side) => {
        const n = traitCounts(team.units);
        const lvl = {}; for (const k in G.TRAITS) { const l = traitLevel(n[k] || 0); lvl[k] = l ? G.TRAITS[k].v[l - 1] : 0; }
        team.units.forEach((u, i) => {
          const d = G.UNITS[u.id], s = statsOf(u);
          this.units.push({
            uid: side * 100 + i, side, id: u.id, star: u.star, d, role: d.role,
            x: side ? COLS - 1 - u.x : u.x, y: u.y, px: 0, py: 0, moveAt: -99,
            hp: s.hp, max: s.hp, atk: s.atk, period: Math.round(s.period * TPS), range: s.range,
            shield: d.faction === 'dawn' ? Math.round(s.hp * lvl.dawn) : 0,
            crit: d.faction === 'lantern' ? lvl.lantern : 0, leech: d.faction === 'grave' ? lvl.grave : 0,
            chill: d.faction === 'frost' ? lvl.frost : 0,
            armour: d.role === 'guard' && !d.wild ? lvl.guard : 0,
            haste: d.role === 'blade' && !d.wild ? lvl.blade : 0,
            power: d.role === 'archer' && !d.wild ? lvl.archer : 0,
            energy: d.role === 'mage' && !d.wild ? Math.round(lvl.mage * 100) : 0,
            opening: team.hero === 'duelist' ? 0.25 : 0,
            ready: 6 + i % 3, busy: 0, stun: 0, slow: 0, target: null, dead: false
          });
        });
      });
      for (const u of this.units) { u.px = u.x; u.py = u.y; }
      [a, b].forEach((team, side) => {
        if (team.hero !== 'warden') return;
        this.units.filter(u => u.side !== side).sort((p, q) => q.max * q.atk - p.max * p.atk || p.uid - q.uid).slice(0, 2)
          .forEach(u => { u.stun = (u.d.boss ? 1 : 2) * TPS; this.emit('frozen', { u, ticks: u.stun }); });
      });
    }
    emit(type, o) { this.events.push(Object.assign({ type, t: this.t }, o)); }
    alive(side) { return this.units.filter(u => !u.dead && u.side === side); }
    at(x, y) { return this.units.find(u => !u.dead && u.x === x && u.y === y); }
    dist(a, b) { return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }
    foes(u) { return this.units.filter(o => !o.dead && o.side !== u.side); }

    pickTarget(u) {
      let best = null, bd = 1e9;
      for (const o of this.foes(u)) {
        const d = this.dist(u, o) * 10 + Math.abs(u.y - o.y) + Math.abs(u.x - o.x);
        if (d < bd || (d === bd && o.uid < best.uid)) { bd = d; best = o; }
      }
      return best;
    }
    /** One step along the shortest free path to a square from which u can hit any enemy. */
    step(u) {
      const foes = this.foes(u), key = (x, y) => y * COLS + x, from = {}, q = [[u.x, u.y]];
      from[key(u.x, u.y)] = -1;
      const dir = u.side ? -1 : 1;
      const near = [[dir, 0], [dir, 1], [dir, -1], [0, 1], [0, -1], [-dir, 0], [-dir, 1], [-dir, -1]];
      while (q.length) {
        const [x, y] = q.shift();
        if ((x !== u.x || y !== u.y) && foes.some(o => Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) <= u.range)) {
          let c = key(x, y); const start = key(u.x, u.y);
          while (from[c] !== start) c = from[c];
          return [c % COLS, Math.floor(c / COLS)];
        }
        for (const [dx, dy] of near) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || key(nx, ny) in from || this.at(nx, ny)) continue;
          from[key(nx, ny)] = key(x, y); q.push([nx, ny]);
        }
      }
      return null;
    }
    hurt(src, dst, amount, o) {
      if (dst.dead) return;
      const crit = src && src.crit && this.rand() < src.crit;
      let d = amount * (crit ? 2 : 1) * (1 + (src ? src.power : 0)) * (1 - dst.armour);
      if (this.t > OVERTIME) d *= 1 + (this.t - OVERTIME) / 100;
      d = Math.max(1, Math.round(d));
      const soak = Math.min(dst.shield, d); dst.shield -= soak; dst.hp -= d - soak;
      if (src && src.leech && !src.dead) src.hp = Math.min(src.max, src.hp + Math.round(d * src.leech));
      if (src && src.chill && this.rand() < src.chill) dst.slow = this.t + 2 * TPS;
      dst.energy = Math.min(100, dst.energy + 6);
      this.emit('hurt', { src, u: dst, d, crit, big: o && o.big });
      if (dst.hp <= 0) this.kill(dst);
    }
    kill(u) {
      if (this.rise[u.side]) {
        this.rise[u.side] = false; u.hp = Math.round(u.max * .6); u.shield = 0;
        this.emit('rise', { u }); return;
      }
      u.dead = true; u.hp = 0; this.emit('die', { u });
    }
    act(u) {
      if (u.dead || this.t < u.stun || this.t < u.busy) return;
      if (!u.target || u.target.dead || this.dist(u, u.target) > u.range) u.target = this.pickTarget(u);
      if (!u.target) return;
      if (this.dist(u, u.target) > u.range) {
        const s = this.step(u); if (!s) { u.busy = this.t + 4; return; }
        u.px = u.x; u.py = u.y; u.x = s[0]; u.y = s[1]; u.moveAt = this.t; u.busy = this.t + MOVE; u.target = null;
        this.emit('move', { u }); return;
      }
      if (this.t < u.ready) return;
      const speed = (1 + u.haste + (this.t < 5 * TPS ? u.opening : 0)) * (this.t < u.slow ? .65 : 1);
      const period = Math.max(5, Math.round(u.period / speed)), wind = Math.max(2, Math.round(period * .4));
      const cast = u.energy >= 100;
      u.energy = cast ? 0 : Math.min(100, u.energy + 18);
      u.ready = this.t + period; u.busy = this.t + wind + 1;
      const shot = u.range > 1, fly = shot ? 3 + this.dist(u, u.target) : 0;
      this.emit('attack', { u, target: u.target, wind, period, cast });
      this.queue.push({ at: this.t + wind, fire: true, u, target: u.target, cast, fly });
    }
    fire(p) {
      const { u, cast } = p; if (u.dead) return;
      let target = p.target; if (target.dead) target = this.pickTarget(u); if (!target) return;
      if (cast && u.role === 'guard') {
        const s = Math.round(u.max * .25); u.shield += s;
        for (const o of this.foes(u)) if (this.dist(u, o) <= 2) o.target = this.dist(o, u) <= o.range ? u : o.target;
        this.emit('guard', { u }); this.hurt(u, target, u.atk); return;
      }
      let list = [[target, u.atk]];
      if (cast && u.role === 'blade') list = [[target, u.atk * 2.5]];
      if (cast && u.role === 'archer') {
        const more = this.foes(u).filter(o => o !== target).sort((a, b) => this.dist(u, a) - this.dist(u, b) || a.uid - b.uid).slice(0, 2);
        list = [target, ...more].map(o => [o, u.atk * 1.3]);
      }
      const blast = cast && u.role === 'mage';
      for (const [o, d] of list) {
        if (p.fly) { this.emit('shot', { u, target: o, fly: p.fly, cast }); this.queue.push({ at: this.t + p.fly, u, target: o, d, blast, cast }); }
        else this.land({ u, target: o, d, blast, cast });
      }
    }
    land(p) {
      if (p.blast) {
        const x = p.target.x, y = p.target.y; this.emit('blast', { u: p.u, x, y });
        for (const o of this.foes(p.u)) if (Math.max(Math.abs(o.x - x), Math.abs(o.y - y)) <= 1) this.hurt(p.u, o, p.u.atk * 1.7, { big: true });
      } else this.hurt(p.u, p.target, p.d, { big: p.cast });
    }
    tick() {
      if (this.over) return;
      this.t++;
      const due = this.queue.filter(p => p.at <= this.t); this.queue = this.queue.filter(p => p.at > this.t);
      for (const p of due) p.fire ? this.fire(p) : this.land(p);
      const first = this.rand() < .5 ? 0 : 1;           // a coin toss for who goes first, so neither side has an edge
      for (const u of [...this.units.filter(u => u.side === first), ...this.units.filter(u => u.side !== first)]) this.act(u);
      const a = this.alive(0).length, b = this.alive(1).length;
      if (!a || !b || this.t >= LIMIT) this.over = a && !b ? 'A' : b && !a ? 'B' : 'draw';
    }
    run() { while (!this.over) { this.tick(); this.events.length = 0; } return this.over; }
  }
  Object.assign(G, { Sim, rng, traitCounts, traitLevel, statsOf, TPS, COLS, ROWS, MOVE });
})();
