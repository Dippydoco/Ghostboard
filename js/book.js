/* ============ book.js: the compendium. Everything in it comes from data/units.js, so new units appear by themselves. ============ */
(() => {
  const V = G.View, U = G.UNITS, T = G.TRAITS, H = G.HEROES;
  const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };
  const pct = v => Math.round(v * 100) + '%';
  const TABS = { heroes: 'Heroes', units: 'Units', monsters: 'Monsters', traits: 'Traits', rules: 'How to play' };
  const LIST = {
    heroes: Object.keys(H), traits: Object.keys(T),
    units: Object.keys(U).filter(id => !U[id].wild).sort((a, b) => U[a].tier - U[b].tier),
    monsters: Object.keys(U).filter(id => U[id].wild)
  };
  let tab = 'heroes', star = 1; const sel = { heroes: LIST.heroes[0], units: LIST.units[0], monsters: LIST.monsters[0], traits: LIST.traits[0] };

  const rules = `<ul><li>Survive 15 rounds. A boss waits at rounds 5, 10 and 15.</li>
    <li>Buy units, then drag them onto the blue squares. Guardians and blades in front, archers and mages behind.</li>
    <li>Three of the same unit combine into a stronger one with an extra star.</li>
    <li>Two or four different units that share a trait switch on a team bonus.</li>
    <li>A bigger team costs gold, and brings stronger units into the shop.</li>
    <li>You see the enemy before you fight, so move your units to counter them.</li>
    <li>Drag a unit onto the shop to sell it for what you paid.</li></ul>`;

  const tile = (id, name, colour) => `<button class="tile" data-act="book" data-v="${id}" aria-pressed="${sel[tab] === id}" style="--c:${colour || 'transparent'}"><canvas data-art="${id}"></canvas>${name}</button>`;
  /** The first round a monster shows up in. */
  const firstSeen = id => G.WAVES.findIndex(w => w.u.some(u => u[0] === id)) + 1;

  function detail() {
    const id = sel[tab];
    if (tab === 'heroes') { const h = H[id]; return `<canvas class="main"></canvas><h3>${h.name}</h3><small>${h.title}</small><p><b>${h.power}.</b> ${h.text}</p><p>${h.cost ? `Costs ${h.cost} gold, once a round.` : 'Always on.'}</p>`; }
    if (tab === 'traits') {
      const t = T[id], team = LIST.units.filter(u => U[u].faction === id || U[u].role === id);
      return `<h3>${t.name}</h3><p><b>2 units.</b> ${t.text(pct(t.v[0]))}</p><p><b>4 units.</b> ${t.text(pct(t.v[1]))}</p><div class="team">${team.map(u => `<button class="tile" data-act="book" data-v="unit:${u}" style="--c:${T[U[u].faction].colour}"><canvas data-art="${u}"></canvas>${U[u].name}</button>`).join('')}</div>`;
    }
    const d = U[id], n = d.boss ? 1 : star, s = G.statsOf({ id, star: n, k: d.boss ? G.WAVE_POWER[firstSeen(id) - 1] : 1 }), a = G.ABILITIES[d.role];
    return `<canvas class="main"></canvas><h3>${d.name}</h3><small>${d.wild ? `${d.boss ? 'Boss' : T[d.role].name}, round ${firstSeen(id)}${d.boss ? '' : ' onwards'}` : `${T[d.faction].name}, ${T[d.role].name}, ${d.tier} gold`}</small>
      ${d.boss ? '' : `<div class="seg" role="group" aria-label="Stars">${[1, 2, 3].map(i => `<button data-act="book" data-v="star:${i}" aria-pressed="${i === star}">${i} star${i > 1 ? 's' : ''}</button>`).join('')}</div>`}
      <dl><dt>Health</dt><dd>${s.hp}</dd><dt>Attack</dt><dd>${s.atk}</dd><dt>Attacks per second</dt><dd>${(1 / s.period).toFixed(2)}</dd><dt>Range</dt><dd>${s.range}</dd></dl><p><b>${a.name}.</b> ${a.text}</p>`;
  }
  function draw() {
    const grid = tab === 'rules' ? `<div class="rules">${rules}</div>` : `<div class="cols"><div class="grid ${tab === 'heroes' ? 'wide' : tab === 'traits' ? 'list' : ''}">${LIST[tab].map(id =>
      tab === 'traits' ? `<button class="tile" data-act="book" data-v="${id}" aria-pressed="${sel[tab] === id}" style="--c:${T[id].colour}"><b>${T[id].name}</b><small>${T[id].text(`${pct(T[id].v[0])} or ${pct(T[id].v[1])}`)}</small></button>`
        : tab === 'heroes' ? tile(id, H[id].name) : tile(id, U[id].name, U[id].faction ? T[U[id].faction].colour : U[id].boss ? '#ff6257' : null)).join('')}</div><aside>${detail()}</aside></div>`;
    const b = el(`<div id="book"><header><h2>Compendium</h2><div class="seg" role="group" aria-label="Section">${Object.keys(TABS).map(k => `<button data-act="book" data-v="tab:${k}" aria-pressed="${k === tab}">${TABS[k]}</button>`).join('')}</div><button class="item" data-act="close"><span>Back</span></button></header>${grid}</div>`);
    b.querySelectorAll('canvas[data-art]').forEach(c => {
      const id = c.dataset.art, hero = tab === 'heroes', d = hero ? H[id] : U[id], small = !!c.closest('.team');
      V.face(c, d.art, hero ? 240 : 140, hero ? 172 : small ? 96 : 106, hero ? 2.8 : d.boss ? 1.2 : small ? 1.6 : 1.8);
    });
    const main = b.querySelector('canvas.main');
    if (main) { const id = sel[tab], d = tab === 'heroes' ? H[id] : U[id]; V.face(main, d.art, 318, tab === 'heroes' ? 230 : 190, d.boss ? 2.1 : 3, true); }
    return b;
  }
  G.Book = {
    rules, draw,
    act(v) {
      const [k, x] = v.split(':');
      if (x === undefined) sel[tab] = k; else if (k === 'tab') tab = x; else if (k === 'star') star = +x; else { tab = 'units'; sel.units = x; }
    }
  };
})();
