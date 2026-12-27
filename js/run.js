/* ============ run.js: one playthrough: gold, shop, bench, board, hero power, opponents. ============
 * The state is plain data, so it can be saved, sent to a server, or handed to the bot that builds starter ghosts.
 */
(() => {
  const BENCH = 8, REROLL = 1, MAX_SIZE = 7, BOSS_HP = 20;
  const ODDS = { 3: [100, 0, 0], 4: [70, 30, 0], 5: [48, 40, 12], 6: [33, 42, 25], 7: [22, 40, 38] };
  const UP_COST = { 3: 5, 4: 7, 5: 9, 6: 11 };
  const POOL = [1, 2, 3].map(t => Object.keys(G.UNITS).filter(id => !G.UNITS[id].wild && G.UNITS[id].tier === t));
  const mix = (a, b) => (Math.imul(a ^ 0x9E3779B9, 2654435761) ^ Math.imul(b + 1, 1597334677)) >>> 0;

  /** Rolls that belong to the run: they continue from where the saved run left off. */
  function roll(s) { const r = G.rng(s.rs); const v = r(); s.rs = r.state(); return v; }

  const R = {
    BENCH, REROLL, MAX_SIZE, ODDS, BOSS_HP,
    create(mode, hero, seed) {
      const s = { v: 1, mode, hero, seed, rs: seed, round: 0, gold: 0, size: 3, up: UP_COST[3], hp: mode === 'boss' ? BOSS_HP : 5, wins: 0,
        shop: [], keep: false, bench: Array(BENCH).fill(null), board: [], used: false, free: 0, foe: null, done: null, trail: [] };
      R.nextRound(s); return s;
    },
    income: r => Math.min(10, 4 + r),
    nextRound(s) {
      s.round++; s.gold += R.income(s.round) + (s.hero === 'merchant' ? 1 : 0); s.used = false; s.free = s.hero === 'merchant' ? 2 : 0;
      if (s.round > 1 && s.up) s.up = Math.max(0, s.up - 1);
      if (!s.keep || !s.shop.length) R.stock(s); s.keep = false;
      s.foe = R.opponent(s);
    },
    stock(s) {
      const odds = ODDS[s.size];
      s.shop = Array.from({ length: 5 }, () => {
        let p = roll(s) * 100, t = 0; while (t < 2 && p >= odds[t]) p -= odds[t++];
        return POOL[t][Math.floor(roll(s) * POOL[t].length)];
      });
    },
    reroll(s) {
      if (s.free > 0) s.free--; else if (s.gold >= REROLL) s.gold -= REROLL; else return false;
      R.stock(s); return true;
    },
    upgrade(s) {
      if (s.size >= MAX_SIZE || s.gold < s.up) return false;
      s.gold -= s.up; s.size++; s.up = s.size < MAX_SIZE ? UP_COST[s.size] : 0; return true;
    },
    all: s => [...s.board, ...s.bench.filter(Boolean)],
    copies: (s, id, star) => R.all(s).filter(u => u.id === id && u.star === star).length,
    add(s, id) {
      const u = { id, star: 1, ba: 0, bh: 0 };
      const i = s.bench.indexOf(null);
      if (i >= 0) s.bench[i] = u;
      else if (R.copies(s, id, 1) >= 2) s.bench.push(u);      // no room, but it completes a set
      else return null;
      const merged = R.merge(s); s.bench.length = BENCH; return { u, merged };
    },
    buy(s, i) {
      const id = s.shop[i]; if (!id || s.gold < G.UNITS[id].tier) return null;
      const r = R.add(s, id); if (!r) return null;
      s.gold -= G.UNITS[id].tier; s.shop[i] = null; return r;
    },
    /** Three of the same unit and star become one of the next star. Keeps the place and any drills. */
    merge(s) {
      let made = null;
      for (let again = true; again;) {
        again = false;
        for (const u of R.all(s)) {
          if (u.star > 2) continue;
          const set = R.all(s).filter(o => o.id === u.id && o.star === u.star); if (set.length < 3) continue;
          const [k, ...rest] = set.slice(0, 3);
          for (const o of rest) { k.ba += o.ba; k.bh += o.bh; R.remove(s, o); }
          k.star++; made = k; again = true; break;
        }
      }
      return made;
    },
    remove(s, u) {
      const b = s.board.indexOf(u); if (b >= 0) s.board.splice(b, 1);
      const i = s.bench.indexOf(u); if (i >= 0) s.bench[i] = null;
    },
    price: u => G.UNITS[u.id].tier * Math.pow(3, u.star - 1),
    sell(s, u) { R.remove(s, u); s.gold += R.price(u); },
    /** Move a unit to a board square {x,y} or bench place {i}. Swaps with whatever is there. */
    move(s, u, to) {
      const fromBench = s.bench.indexOf(u), home = { x: u.x, y: u.y };
      if ('i' in to) {
        const o = s.bench[to.i]; if (o === u) return false;
        if (fromBench >= 0) s.bench[fromBench] = o;
        else { s.board.splice(s.board.indexOf(u), 1); if (o) { o.x = home.x; o.y = home.y; s.board.push(o); } }
        s.bench[to.i] = u; delete u.x; delete u.y; return true;
      }
      const o = s.board.find(b => b.x === to.x && b.y === to.y); if (o === u) return false;
      if (fromBench >= 0) {
        if (!o && s.board.length >= s.size) return false;
        if (o) { s.board.splice(s.board.indexOf(o), 1); delete o.x; delete o.y; }
        s.bench[fromBench] = o || null; s.board.push(u);
      } else if (o) { o.x = home.x; o.y = home.y; }
      u.x = to.x; u.y = to.y; return true;
    },
    power(s, target) {
      const h = G.HEROES[s.hero]; if (!h.cost || s.used || s.gold < h.cost) return null;
      if (s.hero === 'banner') { if (!target) return null; target.ba += 20; target.bh += 170; s.gold -= h.cost; s.used = true; return { u: target }; }
      const pool = POOL[ODDS[s.size].filter(Boolean).length - 1];
      const r = R.add(s, pool[Math.floor(roll(s) * pool.length)]); if (!r) return null;
      s.gold -= h.cost; s.used = true; return r;
    },
    home(s, u) {                                               // a sensible free square for a unit
      const cols = G.UNITS[u.id].range > 1 ? [0, 1, 2, 3] : [3, 2, 1, 0];
      for (const x of cols) for (const y of [2, 1, 3, 0, 4]) if (!s.board.some(b => b.x === x && b.y === y)) return { x, y };
    },
    /** Fills empty places on the team from the bench. */
    fill(s) { for (const u of s.bench) if (u && s.board.length < s.size) R.move(s, u, R.home(s, u)); },
    team: s => ({ hero: s.hero, units: s.board.map(({ id, star, x, y, ba, bh }) => ({ id, star, x, y, ba, bh })) }),
    opponent(s) {
      if (s.mode === 'bot') return null;
      if (s.mode === 'boss') {
        const w = G.WAVES[s.round - 1];
        return { name: w.name, boss: !!w.boss, team: { hero: null, units: w.u.map(([id, star, x, y]) => ({ id, star, x, y, ba: 0, bh: 0, k: G.WAVE_POWER[s.round - 1] })) } };
      }
      const mine = (G.savedGhosts ? G.savedGhosts() : []).filter(g => g.teams[s.round - 1] && g.seed !== s.seed);
      if (mine.length && roll(s) < .35) {
        const g = mine[Math.floor(roll(s) * mine.length)];
        return { name: 'Your own ghost', note: g.when, team: g.teams[s.round - 1] };
      }
      const seed = Math.floor(roll(s) * 4294967295), team = G.starterGhost(seed, s.round);
      return { name: `${G.HEROES[team.hero].name}'s ghost`, note: 'Starter ghost', team };
    },
    fightSeed: s => mix(s.seed, s.round),
    /** Records the fight's outcome and says what it cost. Call nextRound after, unless s.done is set. */
    settle(s, over, sim) {
      const won = over === 'A'; let lost = 0;
      s.trail.push(won ? 'w' : over === 'draw' ? 'd' : 'l');
      if (won) s.wins++;
      if (s.mode === 'boss') {
        if (over === 'B') lost = sim.alive(1).reduce((n, u) => n + (u.d.boss ? 5 : 1), 1);
        s.hp = Math.max(0, s.hp - lost);
        if (s.round === G.WAVES.length) s.done = won ? 'win' : 'loss'; else if (!s.hp) s.done = 'loss';
      } else {
        if (over === 'B') { lost = 1; s.hp--; }
        if (s.wins >= 10) s.done = 'win'; else if (s.hp <= 0) s.done = 'loss';
      }
      return { won, draw: over === 'draw', lost };
    }
  };
  G.Run = R;

  /* ---------- the bot: plays the same shop as you, to build starter ghosts and to test the balance ---------- */
  function botTurn(s) {
    const D = G.UNITS;
    const worth = (id, star) => {
      const n = G.traitCounts(R.all(s)), d = D[id];
      const c = R.copies(s, id, star);
      return d.tier * 2 + (c === 2 ? 12 : c === 1 ? 5 : 0) + (n[d.faction] || 0) * 1.5 + (n[d.role] || 0);
    };
    if (s.hero === 'beast') R.power(s);
    for (let guard = 0; guard < 30; guard++) {
      if (s.size < G.Run.MAX_SIZE && s.gold >= s.up && s.round >= s.size - 1) { R.upgrade(s); continue; }
      const full = R.all(s).length >= s.size + 3;
      const best = s.shop.map((id, i) => id && s.gold >= D[id].tier ? [worth(id, 1), i] : [-1, i]).sort((a, b) => b[0] - a[0])[0];
      if (best[0] > (full ? 9 : 0)) {
        if (!R.buy(s, best[1])) { const u = R.all(s).sort((a, b) => R.price(a) - R.price(b))[0]; R.sell(s, u); }
        continue;
      }
      if (s.free > 0 || s.gold >= 3) { R.reroll(s); continue; }
      break;
    }
    // Field the strongest units, then the ones that switch traits on.
    const rank = R.all(s).map(u => { const t = G.statsOf(u); return [t.hp * t.atk / t.period, u]; }).sort((a, b) => b[0] - a[0]).map(r => r[1]);
    const team = [];
    for (const u of rank) if (team.length < s.size && !team.some(o => o.id === u.id)) team.push(u);
    for (const u of rank) if (team.length < s.size && !team.includes(u)) team.push(u);
    const rest = rank.filter(u => !team.includes(u));
    s.board = []; for (const u of rank) { delete u.x; delete u.y; }
    for (const u of team) { Object.assign(u, R.home(s, u)); s.board.push(u); }
    s.bench = Array(BENCH).fill(null); rest.slice(0, BENCH).forEach((u, i) => s.bench[i] = u);
    if (s.hero === 'banner' && team[0]) R.power(s, team[0]);
  }
  G.botTurn = botTurn;
  G.starterGhost = (seed, round) => {
    const heroes = Object.keys(G.HEROES), s = R.create('bot', heroes[seed % heroes.length], seed);
    for (;;) { botTurn(s); if (s.round >= round) return R.team(s); R.nextRound(s); }
  };
})();
