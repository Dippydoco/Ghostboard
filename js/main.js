/* ============ main.js: screens, buttons and dragging. The rules live in run.js and sim.js. ============ */
(() => {
  const V = G.View, R = G.Run, ui = document.getElementById('ui');
  let s = null, screen = 'menu', show = null, speed = 1, drag = null, hover = null, info = null, aim = false, toast = null, offer = null, mode = null, result = null;
  let panel = null;                                            // what is open on top: help, settings, resume or book

  const store = G.store, A = G.Account;
  const known = t => t && G.HEROES[t.hero] && Array.isArray(t.units) && t.units.every(u => G.UNITS[u.id]);
  G.savedGhosts = () => (store.get('ghosts') || []).filter(g => Array.isArray(g.teams) && g.teams.every(known));
  function saveRun() { store.set('run', s && !s.done ? s : null); }
  function loadRun() { const r = store.get('run'); return r && r.v === 1 && G.HEROES[r.hero] && R.all(r).every(u => G.UNITS[u.id]) ? r : null; }
  function keepGhost() {
    if (!s || s.mode !== 'ghost' || !s.teams || s.teams.length < 2) return;
    const when = new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    store.set('ghosts', [{ seed: s.seed, when: `Your run on ${when}`, teams: s.teams }, ...G.savedGhosts().filter(g => g.seed !== s.seed)].slice(0, 12));
  }
  const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

  /* ---------- small helpers ---------- */
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const say = m => { toast = { m, till: performance.now() + 2200 }; drawToast(); };
  function drawToast() { document.getElementById('toast')?.remove(); if (toast) ui.append(el(`<div id="toast" class="pane" role="status">${toast.m}</div>`)); }
  const pct = v => Math.round(v * 100) + '%';
  const T = G.TRAITS;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- the scene behind the menu: your last hero and two others face a boss ---------- */
  const SCENES = [
    { map: 'crystals', boss: 'boss_chaosknight', with: ['f6_icedryad', 'f1_silverguardsquire'] },
    { map: 'redrock', boss: 'boss_solfist', with: ['f2_flareslinger', 'f6_waterbear'] },
    { map: 'frostring', boss: 'boss_borealjuggernaut', with: ['f1_ranged', 'f4_juggernaut'] }
  ];
  let scene = null, profileHero = 'banner';
  function setScene() { scene = SCENES[Math.floor(Math.random() * SCENES.length)]; V.map = scene.map; show = null; }
  const heroNow = () => { const h = A.profile().hero; return G.HEROES[h] ? h : 'banner'; };
  function go(to) {
    screen = to; info = null; aim = false; drag = null; hover = null;
    if (to === 'menu') { s = null; setScene(); }
    profileHero = heroNow();
    if (to === 'shop') { V.map = s.mode === 'boss' ? G.BOSS_RUN_MAPS(s.round) : Object.keys(G.MAPS)[(s.seed + s.round) % 7]; show = null; saveRun(); }
    draw();
  }

  /* ---------- screens ---------- */
  function draw() {
    ui.innerHTML = '';
    if (screen === 'menu') drawMenu(); else if (screen === 'pick') drawPick(); else drawGame();
    if (panel) ({ help: drawHelp, settings: drawSettings, resume: drawResume, book: () => ui.append(G.Book.draw()) })[panel](); if (toast) drawToast();
  }
  const hub = location.hostname.endsWith('github.io');
  function drawMenu() {
    const p = A.profile(), l = A.level(p.xp);
    const item = (act, label, main) => `<button class="item ${main ? 'main' : ''}" data-act="${act}"><span>${label}</span></button>`;
    const m = el(`<div id="menu">
      <button id="me" data-act="settings"><span class="frame"><canvas></canvas></span><span class="who"><b></b><span class="lv">Level ${l.n}</span><span class="bar"><i style="width:${l.xp / l.need * 100}%"></i></span></span></button>
      <h1><svg viewBox="0 0 60 84" aria-hidden="true"><path fill="#f4ecd6" d="M30 0 60 10v44L30 84 0 54V10z"/><path fill="#1a1330" d="M30 17c-11 0-17 8-17 19v24l6-5 5 6 6-6 6 6 5-6 6 5V36c0-11-6-19-17-19z"/><path fill="#f4ecd6" d="m20 37 7 3-7 5zm20 0-7 3 7 5z"/></svg>Ghostboard</h1>
      <nav>${item('play', 'Play', true)}${item('book', 'Compendium')}${item('settings', 'Settings')}${hub ? '<a class="item" href="/"><span>All games</span></a>' : ''}</nav></div>`);
    m.querySelector('#me b').textContent = A.name || 'Guest';
    V.face(m.querySelector('#me canvas'), G.HEROES[heroNow()].art, 72, 72, 1.25);
    ui.append(m);
  }
  A.onChange = () => { profileHero = heroNow(); if (screen === 'menu' && panel !== 'book') draw(); };
  function drawResume() {
    const r = loadRun(); if (!r) { panel = null; return; }
    ui.append(el(`<div class="veil"><div class="sheet small"><h2>Carry on?</h2><p>You have a run on round ${r.round} with ${G.HEROES[r.hero].name}. Starting a new one replaces it.</p>
      <div class="row"><button class="item main" data-act="resume"><span>Continue</span></button><button class="item" data-act="fresh"><span>New run</span></button><button class="item" data-act="close"><span>Back</span></button></div></div></div>`));
  }

  /* ---------- settings, kept in this browser ---------- */
  const opt = { speed: 1, numbers: true, motion: !V.calm(), ...store.get('settings') };
  function useSettings() { speed = [1, 2, 4].includes(opt.speed) ? opt.speed : 1; V.numbers = opt.numbers; V.motion(opt.motion); }
  useSettings();
  function drawSettings() {
    const p = A.profile(), l = A.level(p.xp);
    const pick = (key, label, choices) => `<div class="set"><span>${label}</span><span class="seg" role="group" aria-label="${label}">${choices.map(([v, t]) => `<button data-act="set" data-v="${key}:${v}" aria-pressed="${String(key === 'full' ? !!document.fullscreenElement : opt[key]) === String(v)}">${t}</button>`).join('')}</span></div>`;
    const w = el(`<div class="veil"><div class="sheet"><h2>Settings</h2>
      ${pick('speed', 'Fight speed', [[1, '1x'], [2, '2x'], [4, '4x']])}${pick('numbers', 'Damage numbers', [[true, 'On'], [false, 'Off']])}${pick('motion', 'Animation', [[true, 'Full'], [false, 'Less']])}${document.fullscreenEnabled ? pick('full', 'Full screen', [[true, 'On'], [false, 'Off']]) : ''}
      <h3></h3><p>Level ${l.n}, ${l.need - l.xp} XP to the next. ${plural(p.runs, 'run')} finished, ${p.wins} won.<br>${A.uid ? A.saved ? 'Saved to your Megamon account.' : 'Not saved to your account yet, so it is only in this browser.' : `Sign in through ${hub ? '<a href="/Megamon/">Megamon</a>' : 'Megamon'} to keep your level on every device.`}</p>
      <div class="row"><button class="item main" data-act="close"><span>Done</span></button></div></div></div>`);
    w.querySelector('h3').textContent = A.name || 'Guest'; ui.append(w);
  }
  function drawPick() {
    const p = el(`<div id="pick"><h2>Choose your hero</h2><div class="three">${offer.map(id => { const h = G.HEROES[id];
      return `<button data-act="hero" data-v="${id}"><canvas></canvas><h3>${h.name}</h3><small>${h.title}</small><b>${h.power}${h.cost ? `: ${h.cost} gold` : ''}</b><p>${h.text}</p></button>`; }).join('')}</div>
      <div class="row"><button class="item" data-act="other"><span>Other heroes</span></button><button class="item" data-act="menu"><span>Back</span></button></div></div>`);
    p.querySelectorAll('canvas').forEach((c, i) => V.face(c, G.HEROES[offer[i]].art, 280, 200, 3.4));
    ui.append(p);
  }
  function drawHelp() {
    ui.append(el(`<div class="veil"><div class="sheet"><h2>How to play</h2>${G.Book.rules}
      <div class="row"><button class="item main" data-act="close"><span>Play on</span></button>${s ? '<button class="item" data-act="settings"><span>Settings</span></button><button class="item" data-act="map"><span>Arena</span></button><button class="item" data-act="menu"><span>Leave</span></button><button class="item" data-act="quit"><span>End run</span></button>' : ''}</div></div></div>`));
  }
  function drawGame() {
    const boss = s.mode === 'boss', next = [5, 10, 15].find(r => r >= s.round);
    ui.append(el(`<div id="top" class="pane"><button data-act="help" aria-label="Menu and help">Menu</button>
      <div><span class="big">Round ${s.round}</span>${boss ? `<small>${next === s.round ? 'Boss round' : `Boss in ${plural(next - s.round, 'round')}`}</small>` : ''}</div>
      <div><span class="big ${s.hp <= (boss ? 6 : 1) ? 'bad' : ''}">${s.hp}</span><small>${boss ? 'health' : s.hp === 1 ? 'life' : 'lives'}</small></div>
      ${boss ? '' : `<div><span class="big good">${s.wins}</span><small>of 10 wins</small></div>`}
      <div class="foe"><small>${s.foe.note || 'Enemy'}</small><span class="big">${s.foe.name}</span></div></div>`));
    drawTraits(); drawHero();
    if (screen === 'shop') drawShop();
    if (screen === 'fight') ui.append(el(`<div id="fight" class="pane"><button class="btn" data-act="speed">Speed ${speed}x</button><button class="btn" data-act="skip">Skip to the end</button></div>`));
    if (screen === 'result') drawResult();
    if (info) drawInfo();
  }
  function drawTraits() {
    const n = G.traitCounts(s.board), keys = Object.keys(n).sort((a, b) => G.traitLevel(n[b]) - G.traitLevel(n[a]) || n[b] - n[a]);
    ui.append(el(`<div id="traits" class="pane">${keys.length ? keys.map(k => `<button data-act="trait" data-v="${k}" class="${G.traitLevel(n[k]) ? 'on' : ''}"><i style="background:${T[k].colour}"></i>${T[k].name}<b>${n[k]}/${n[k] < 2 ? 2 : 4}</b></button>`).join('') : '<p>Your team bonuses appear here.</p>'}</div>`));
  }
  function drawHero() {
    const h = G.HEROES[s.hero], can = screen === 'shop' && !s.used && s.gold >= h.cost;
    const p = el(`<div id="hero" class="pane"><canvas></canvas><h3>${h.name}</h3><p>${h.text}</p>${h.cost
      ? `<button class="btn ${aim ? 'aim' : ''}" data-act="power" ${can ? '' : 'disabled'}>${aim ? 'Tap a unit' : s.used ? 'Used this round' : `${h.power} <span class="cost">${h.cost}g</span>`}</button>`
      : `<span class="tag">${s.hero === 'merchant' ? plural(s.free, 'free reroll') + ' left' : 'Always on'}</span>`}</div>`);
    V.face(p.querySelector('canvas'), h.art, 160, 116, 2); ui.append(p);
  }
  function drawShop() {
    if (drag && drag.on) { ui.append(el(`<div id="shop" class="pane sell">Drop here to sell for ${R.price(drag.u)} gold</div>`)); return; }
    const p = el(`<div id="shop" class="pane"><div class="left"><div class="gold"><span><span class="big">${s.gold}</span> gold</span><small>+${R.income(s.round + 1) + (s.hero === 'merchant' ? 1 : 0)} next</small></div>
      <button class="btn" data-act="up" ${s.up !== 0 && s.gold < s.up || s.size >= R.MAX_SIZE ? 'disabled' : ''}>${s.size < R.MAX_SIZE ? `Team of ${s.size + 1} <span class="cost">${s.up ? s.up + 'g' : 'free'}</span>` : 'Full team of 7'}</button>
      <button class="btn" data-act="roll" ${s.free || s.gold >= R.REROLL ? '' : 'disabled'}>New shop <span class="cost">${s.free ? 'free' : R.REROLL + 'g'}</span></button></div>
      <div class="cards">${s.shop.map((id, i) => { if (!id) return '<div class="card gone"></div>'; const d = G.UNITS[id], c = R.copies(s, id, 1);
        return `<button class="card ${c >= 2 ? 'set' : ''}" style="--c:${T[d.faction].colour}" data-act="buy" data-v="${i}" ${s.gold < d.tier ? 'disabled' : ''} aria-label="Buy ${d.name} for ${d.tier} gold"><canvas></canvas><span class="cost">${d.tier}g</span><span>${d.name}</span><small>${T[d.faction].name}</small><small>${T[d.role].name}</small></button>`; }).join('')}</div>
      <div class="right"><button class="btn go" data-act="fight">Fight</button><button class="btn ${s.keep ? 'on' : ''}" id="keep" data-act="keep">${s.keep ? 'Shop kept' : 'Keep this shop'}</button></div></div>`);
    p.querySelectorAll('.card[data-v]').forEach(b => V.face(b.querySelector('canvas'), G.UNITS[s.shop[b.dataset.v]].art, 130, 92, 1.7));
    ui.append(p);
  }
  function drawInfo() {
    const { u, foe } = info, d = G.UNITS[u.id], st = G.statsOf(u), ab = G.ABILITIES[d.role];
    const at = info.at, left = Math.min(1280 - 482, Math.max(210, at.x + 60)), top = Math.max(66, Math.min(at.y - 130, 230));
    const p = el(`<div id="info" class="pane" style="left:${left}px;top:${top}px"><h3>${d.name}</h3><small>${plural(u.star, 'star')}${d.faction ? ', ' + T[d.faction].name : ''}, ${T[d.role].name}</small>
      <dl><dt>Health</dt><dd>${st.hp}</dd><dt>Attack</dt><dd>${st.atk}</dd><dt>Attacks per second</dt><dd>${(1 / st.period).toFixed(2)}</dd><dt>Range</dt><dd>${st.range}</dd></dl>
      <p><b>${ab.name}.</b> ${ab.text}</p>${foe || screen !== 'shop' ? '' : `<button class="btn" data-act="sell">Sell for ${R.price(u)} gold</button>`}</div>`);
    ui.append(p);
  }
  function drawResult() {
    const r = result, end = s.done, boss = s.mode === 'boss';
    const title = end ? (end === 'win' ? 'Run complete' : 'Run over') : r.won ? 'Victory' : r.draw ? 'Draw' : 'Defeat';
    const line = end ? (boss ? (end === 'win' ? `The Rift Knight has fallen. ${s.hp} health left.` : s.hp ? 'The Rift Knight still stands.' : `You reached round ${s.round}.`) : `${plural(s.wins, 'win')} in ${plural(s.round, 'fight')}. Your team is now a ghost.`)
      : r.won ? `Next round brings ${R.income(s.round + 1) + (s.hero === 'merchant' ? 1 : 0)} gold.` : r.lost ? `You lost ${boss ? r.lost + ' health' : 'a life'}.` : 'Nobody was hurt.';
    ui.append(el(`<div id="banner" class="pane ${r.won ? 'win' : 'loss'}"><h2>${title}</h2><p>${line} +${r.xp} XP</p><button class="btn go" data-act="${end ? 'finish' : 'next'}">${end ? 'Back to the menu' : 'Next round'}</button></div>`));
  }

  /* ---------- actions ---------- */
  const act = {
    help() { panel = panel ? null : 'help'; }, close() { panel = null; }, settings() { panel = 'settings'; },
    book(v) { if (v) G.Book.act(v); panel = 'book'; },
    set(v) {
      const [k, x] = v.split(':');
      if (k === 'full') { const f = x === 'true' ? document.documentElement.requestFullscreen() : document.fullscreenElement && document.exitFullscreen(); f && f.catch(() => say('Full screen is not available here')); return; }
      opt[k] = k === 'speed' ? +x : x === 'true'; store.set('settings', opt); useSettings();
    },
    play() { if (loadRun()) panel = 'resume'; else act.fresh(); },
    menu() { panel = null; if (screen !== 'result') saveRun(); go('menu'); },
    quit() { panel = null; keepGhost(); store.set('run', null); go('menu'); },
    map() { const k = Object.keys(G.MAPS); V.map = k[(k.indexOf(V.map) + 1) % k.length]; panel = null; say(G.MAPS[V.map].name); },
    resume() { panel = null; s = loadRun(); if (s) go('shop'); },
    fresh() { panel = null; mode = 'boss'; const h = Object.keys(G.HEROES); for (let i = h.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [h[i], h[j]] = [h[j], h[i]]; } offer = h.slice(0, 3); screen = 'pick'; },
    other() { offer = Object.keys(G.HEROES).filter(h => !offer.includes(h)); },
    hero(v) { s = R.create(mode, v, newSeed()); s.teams = []; A.setHero(v); if (!store.get('seen')) panel = 'help'; store.set('seen', 1); go('shop'); },
    up() { if (R.upgrade(s)) saveRun(); }, roll() { if (R.reroll(s)) { s.keep = false; saveRun(); } }, keep() { s.keep = !s.keep; saveRun(); },
    buy(v) { const r = R.buy(s, +v); if (!r) return say('Your bench is full'); if (r.merged) say(`${G.UNITS[r.merged.id].name} is now ${r.merged.star} stars`); saveRun(); },
    power() {
      const h = G.HEROES[s.hero];
      if (h.target) { if (!s.board.length) return say('Put a unit on the board first'); aim = !aim; info = null; return; }
      const r = R.power(s); if (!r) return say('Your bench is full'); say(`${G.UNITS[(r.merged || r.u).id].name} joins you`); saveRun();
    },
    sell() { R.sell(s, info.u); info = null; saveRun(); },
    trait(v) { const n = G.traitCounts(s.board)[v] || 0, l = G.traitLevel(n); say(T[v].text(l ? pct(T[v].v[l - 1]) : `${pct(T[v].v[0])} (at 2) or ${pct(T[v].v[1])} (at 4)`)); },
    fight() {
      R.fill(s); if (!s.board.length) return say('Buy a unit first');
      saveRun(); const team = R.team(s); (s.teams = s.teams || [])[s.round - 1] = team;
      show = new V.Show(new G.Sim(team, s.foe.team, R.fightSeed(s))); show.read(); info = null; aim = false; screen = 'fight';
    },
    speed() { opt.speed = speed = speed === 1 ? 2 : speed === 2 ? 4 : 1; store.set('settings', opt); },
    skip() { while (!show.sim.over) { show.sim.tick(); show.sim.events.length = 0; } show.clock = show.sim.t + 99; show.end = 9; show.sim.units.forEach(u => { if (u.dead) show.gone[u.uid] = -99; }); show.text = []; show.shots = []; show.fx = []; },
    next() { R.nextRound(s); go('shop'); }, finish() { go('menu'); }
  };
  ui.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b || b.disabled) { return; }
    const a = b.dataset.act; if (!['sell', 'trait', 'help', 'close', 'set'].includes(a)) info = null;
    act[a](b.dataset.v); draw();
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (panel) panel = null; else { info = null; aim = false; } return draw(); }
    if (screen !== 'shop' || panel || e.repeat || e.ctrlKey || e.metaKey) return;
    if (e.key >= '1' && e.key <= '5') { const id = s.shop[e.key - 1]; if (id && s.gold >= G.UNITS[id].tier) act.buy(e.key - 1); }
    else if (e.key === 'r') act.roll(); else if (e.key === 'u') act.up(); else return;
    draw();
  });

  /* ---------- dragging units ---------- */
  function unitAt(p) {
    const c = V.spot(p); if (!c) return null;
    if ('i' in c) return s.bench[c.i] ? { u: s.bench[c.i], at: V.bench(c.i) } : null;
    const mine = s.board.find(u => u.x === c.x && u.y === c.y); if (mine) return { u: mine, at: V.cell(c.x, c.y) };
    const foe = s.foe.team.units.find(u => 8 - u.x === c.x && u.y === c.y); return foe ? { u: foe, foe: true, at: V.cell(c.x, c.y) } : null;
  }
  V.cv.addEventListener('pointerdown', e => {
    if (screen !== 'shop' || panel || drag) return;
    const p = V.toStage(e), hit = unitAt(p);
    if (aim) { if (hit && !hit.foe && s.board.includes(hit.u)) { R.power(s, hit.u); say(`${G.UNITS[hit.u.id].name} is drilled`); saveRun(); } aim = false; return draw(); }
    if (!hit) { if (info) { info = null; draw(); } return; }
    if (hit.foe) { info = info && info.u === hit.u ? null : hit; return draw(); }
    try { V.cv.setPointerCapture(e.pointerId); } catch (x) { /* the pointer has already gone */ }
    drag = { u: hit.u, hit, id: e.pointerId, from: p, p, on: false };
  });
  V.cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.p = V.toStage(e);
    if (!drag.on && Math.hypot(drag.p.x - drag.from.x, drag.p.y - drag.from.y) > 9) { drag.on = true; info = null; draw(); }
    const c = V.spot(drag.p); hover = c && ('i' in c || c.x < 4) ? c : null;
  });
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag, p = d.p, c = hover; drag = null; hover = null;
    if (!d.on) { info = info && info.u === d.u ? null : d.hit; return draw(); }
    if (e.type !== 'pointercancel') {
      if (p.y > 548) { R.sell(s, d.u); }
      else if (c && !R.move(s, d.u, c) && 'x' in c && !s.board.includes(d.u)) say(`Your team is full at ${s.size}. Make it bigger or swap a unit.`);
    }
    saveRun(); draw();
  }
  V.cv.addEventListener('pointerup', drop); V.cv.addEventListener('pointercancel', drop);

  /* ---------- the clock ---------- */
  let last = performance.now();
  function reward() {
    const before = A.level(A.profile().xp).n; result.xp = A.earned(result.won, s.foe.boss, s.done === 'win');
    A.add({ xp: result.xp, runs: s.done ? 1 : 0, wins: s.done === 'win' ? 1 : 0 }); const now = A.level(A.profile().xp).n; if (now > before) say(`You reached level ${now}`);
  }
  function frame(t) {
    const dt = Math.min(.1, (t - last) / 1000); last = t;
    V.frame();
    if (show) {
      if (screen === 'fight') { if (!panel) show.play(dt * speed); }
      else show.clock += dt * G.TPS;
      V.drawBoard({}); show.draw();
      if (screen === 'fight' && show.end > 1) {
        result = R.settle(s, show.sim.over, show.sim); if (s.done) keepGhost(); reward();
        // The result is saved straight away, so leaving here can't replay a lost fight.
        if (s.done) store.set('run', null); else { const nxt = JSON.parse(JSON.stringify(s)); R.nextRound(nxt); store.set('run', nxt); }
        screen = 'result'; draw();
      }
    } else if (!s) {
      V.poster(scene.boss, [G.HEROES[profileHero].art, ...scene.with]);
    } else {
      V.drawBoard({ bench: true, hover });
      const list = [...s.board.map(u => ({ u, p: V.cell(u.x, u.y) })), ...s.foe.team.units.map(u => ({ u, p: V.cell(8 - u.x, u.y), flip: true })),
        ...s.bench.map((u, i) => u && ({ u, p: V.bench(i) })).filter(Boolean)].sort((a, b) => a.p.y - b.p.y);
      for (const { u, p, flip } of list) if (!(drag && drag.on && drag.u === u)) {
        if (aim && s.board.includes(u)) { V.cx.strokeStyle = '#5fe0a4'; V.cx.lineWidth = 4; V.cx.strokeRect(p.x - V.TW / 2 + 4, p.y - V.TH / 2 + 4, V.TW - 8, V.TH - 8); }
        V.idle(u, p.x, p.y, { flip, alpha: flip ? .82 : 1 });
      }
      if (drag && drag.on) V.idle(drag.u, drag.p.x, drag.p.y + 14, { lift: true });
      V.cx.font = '24px m6x11, sans-serif'; V.cx.textAlign = 'center'; V.cx.lineWidth = 5; V.cx.strokeStyle = '#0b1226'; V.cx.fillStyle = s.board.length < s.size ? '#ffd23f' : '#fff';
      const m = `${s.board.length} of ${s.size} on the board`; V.cx.strokeText(m, 208 + 192, 124); V.cx.fillText(m, 208 + 192, 124);
    }
    V.drawFaces();
    if (toast && performance.now() > toast.till) { toast = null; drawToast(); }
    requestAnimationFrame(frame);
  }
  // Fetch the shop units early so they are never missing when a card appears.
  const order = Object.values(G.UNITS).filter(d => !d.wild).map(d => d.art); order.forEach(a => V.pic('units/' + a));
  G.debug = () => ({ s, screen, show });
  addEventListener('fullscreenchange', () => { if (panel === 'settings') draw(); });
  go('menu'); requestAnimationFrame(frame);
})();
