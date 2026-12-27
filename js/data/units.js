/* ============ units.js: every unit, trait, hero, boss and wave. Change numbers here to rebalance. ============ */

/* Each player unit has a faction and a role. hp and atk are for one star. period = seconds between attacks. */
const UNITS = {
  squire:   { art: 'f1_silverguardsquire', name: 'Shield Squire',  tier: 1, faction: 'dawn',    role: 'guard' },
  sunbow:   { art: 'f1_ranged',            name: 'Sun Archer',     tier: 1, faction: 'dawn',    role: 'archer' },
  lancer:   { art: 'f1_sunforgelancer',    name: 'Forge Lancer',   tier: 2, faction: 'dawn',    role: 'blade' },
  seer:     { art: 'f1_leovoyant',         name: 'Lion Seer',      tier: 3, faction: 'dawn',    role: 'mage' },
  ronin:    { art: 'f2_melee',             name: 'Straw Ronin',    tier: 1, faction: 'lantern', role: 'blade' },
  fourwind: { art: 'f2_mage4winds',        name: 'Wind Caller',    tier: 1, faction: 'lantern', role: 'mage' },
  slinger:  { art: 'f2_flareslinger',      name: 'Flare Slinger',  tier: 2, faction: 'lantern', role: 'archer' },
  bull:     { art: 'f2_tank',              name: 'Temple Bull',    tier: 3, faction: 'lantern', role: 'guard' },
  sorrow:   { art: 'f4_nightsorrow',       name: 'Night Sorrow',   tier: 1, faction: 'grave',   role: 'archer' },
  hulk:     { art: 'f4_juggernaut',        name: 'Tomb Hulk',      tier: 2, faction: 'grave',   role: 'guard' },
  skull:    { art: 'f4_skullcaster',       name: 'Skull Caster',   tier: 2, faction: 'grave',   role: 'mage' },
  pale:     { art: 'f4_klaxon',            name: 'Pale Blade',     tier: 3, faction: 'grave',   role: 'blade' },
  bear:     { art: 'f6_waterbear',         name: 'Ice Bear',       tier: 1, faction: 'frost',   role: 'guard' },
  hunter:   { art: 'f6_kindredhunter',     name: 'Rime Hunter',    tier: 2, faction: 'frost',   role: 'blade' },
  moth:     { art: 'f6_huldra',            name: 'Frost Moth',     tier: 2, faction: 'frost',   role: 'mage' },
  dryad:    { art: 'f6_icedryad',          name: 'Glacier Dryad',  tier: 3, faction: 'frost',   role: 'archer' },

  /* Enemies that only appear in the Boss Run */
  golem:    { art: 'neutral_golemstone',              name: 'Stone Golem',   tier: 1, wild: true, role: 'guard' },
  raider:   { art: 'neutral_tribalmelee2',            name: 'Raider',        tier: 1, wild: true, role: 'blade' },
  lynx:     { art: 'neutral_ghostlynx',               name: 'Ember Lynx',    tier: 2, wild: true, role: 'blade' },
  tiger:    { art: 'neutral_beastsaberspinetiger',    name: 'Spine Tiger',   tier: 1, wild: true, role: 'blade' },
  scout:    { art: 'neutral_tribalranged1',           name: 'Scout',         tier: 1, wild: true, role: 'archer' },
  bloodgolem:{ art: 'neutral_golembloodshard',        name: 'Blood Golem',   tier: 2, wild: true, role: 'guard' },
  mantis:   { art: 'neutral_monstershreddingmantis',  name: 'Shred Mantis',  tier: 2, wild: true, role: 'blade' },
  grenadier:{ art: 'neutral_mercgrenadier',           name: 'Grenadier',     tier: 2, wild: true, role: 'archer' },
  oracle:   { art: 'neutral_monsterdreamoracle',      name: 'Dream Oracle',  tier: 2, wild: true, role: 'mage' },
  mystic:   { art: 'neutral_healingmystic',           name: 'Coil Mystic',   tier: 3, wild: true, role: 'mage' },
  flayer:   { art: 'neutral_monsterputridmindflayer', name: 'Mind Flayer',   tier: 3, wild: true, role: 'mage' },

  /* Bosses. big: drawn larger and cannot be frozen for long. */
  solfist:  { art: 'boss_solfist',          name: 'Cinderfist',      tier: 3, wild: true, boss: true, role: 'blade', hp: 3300, atk: 100, period: 1.3 },
  boreal:   { art: 'boss_borealjuggernaut', name: 'Glacier Maw',     tier: 3, wild: true, boss: true, role: 'guard', hp: 9500, atk: 190, period: 1.3 },
  chaos:    { art: 'boss_chaosknight',      name: 'The Rift Knight', tier: 3, wild: true, boss: true, role: 'mage',  hp: 15500, atk: 230, period: 1.4, range: 2 }
};

const ROLE_BASE = {
  guard:  { hp: 650, atk: 38, period: 1.1, range: 1 },
  blade:  { hp: 500, atk: 56, period: 0.85, range: 1 },
  archer: { hp: 360, atk: 50, period: 0.95, range: 4 },
  mage:   { hp: 360, atk: 44, period: 1.15, range: 3 }
};
const TIER_MULT = [0, 1, 1.4, 1.95];
for (const id in UNITS) {
  const u = UNITS[id], b = ROLE_BASE[u.role], m = TIER_MULT[u.tier];
  u.id = id;
  u.hp = u.hp || Math.round(b.hp * m); u.atk = u.atk || Math.round(b.atk * m);
  u.period = u.period || b.period; u.range = u.range || b.range;
}

/* What a unit does when its energy bar fills. */
const ABILITIES = {
  guard:  { name: 'Hold the line', text: 'Gains a shield worth 25% of its health and draws nearby enemies onto itself.' },
  blade:  { name: 'Heavy strike',  text: 'Hits its target for 250% damage.' },
  archer: { name: 'Volley',        text: 'Shoots up to 3 enemies for 130% damage.' },
  mage:   { name: 'Blast',         text: 'Hits its target and every enemy next to it for 170% damage.' }
};

/* Traits switch on at 2 and 4 different units on the board. v: the two strengths. */
const TRAITS = {
  dawn:    { name: 'Dawnguard',    colour: '#ffcf4a', v: [0.2, 0.45],  text: v => `Dawnguard start with a shield worth ${v} of their health.` },
  lantern: { name: 'Lanterns', colour: '#ff6a5c', v: [0.25, 0.5],  text: v => `Lanterns have a ${v} chance to hit twice as hard.` },
  grave:   { name: 'Gravebound',   colour: '#c58bff', v: [0.2, 0.45],  text: v => `Gravebound heal for ${v} of the damage they deal.` },
  frost:   { name: 'Frostkin',     colour: '#6fe3ff', v: [0.25, 0.5],  text: v => `Frostkin attacks have a ${v} chance to slow the target's attacks.` },
  guard:   { name: 'Guardian',     colour: '#d6dde8', v: [0.18, 0.36], text: v => `Guardians take ${v} less damage.` },
  blade:   { name: 'Blade',        colour: '#ff9d5c', v: [0.2, 0.45],  text: v => `Blades attack ${v} faster.` },
  archer:  { name: 'Archer',       colour: '#9be86a', v: [0.2, 0.45],  text: v => `Archers deal ${v} more damage.` },
  mage:    { name: 'Mage',         colour: '#7ea6ff', v: [0.4, 0.8],   text: v => `Mages start each fight with ${v} of their energy.` }
};

/* Heroes. cost: an active power bought once per round. No cost: it always works. */
const HEROES = {
  banner:   { art: 'f1_general', name: 'Aurel',  title: 'The Banneret',     power: 'Drill',        cost: 1, target: true, text: 'Pick a unit on your board. It permanently gains 20 attack and 170 health.' },
  duelist:  { art: 'f2_general', name: 'Sen',    title: 'The Duelist',      power: 'First blood',  text: 'Your units attack 25% faster for the first 5 seconds of every fight.' },
  merchant: { art: 'f3_general', name: 'Zahir',  title: 'The Merchant',     power: 'Silver tongue', text: 'Your first 2 rerolls each round are free, and you earn 1 extra gold a round.' },
  soul:     { art: 'f4_general', name: 'Mora',   title: 'The Soul Keeper',  power: 'Not yet',      text: 'The first of your units to fall in each fight rises again with 60% health.' },
  beast:    { art: 'f5_general', name: 'Garro',  title: 'The Beastcaller',  power: 'Call the wild', cost: 1, text: 'Recruit a random unit of the highest tier you have unlocked.' },
  warden:   { art: 'f6_general', name: 'Ysolde', title: 'The Winter Warden', power: 'Deep freeze', text: 'The 2 strongest enemies start every fight frozen for 2 seconds.' }
};

/* Boss Run: [unit, star, column, row]. Column 3 is the front line, 0 the back.
 * WAVE_POWER multiplies the health and attack of everyone in that wave: the main dial for difficulty. */
const WAVE_POWER = [1, 1, 1.05, 1.15, 1.15, 1.25, 1.35, 1.45, 1.5, 1.05, 1.35, 1.5, 1.3, 1.17, 1.5];
const WAVES = [
  { name: 'Raiders',           u: [['raider',1,3,1],['raider',1,3,3]] },
  { name: 'Raiders and scout', u: [['raider',1,3,1],['raider',1,3,3],['scout',1,1,2]] },
  { name: 'Stone patrol',      u: [['golem',1,3,2],['tiger',1,3,0],['scout',1,1,1],['scout',1,1,3]] },
  { name: 'Tiger pack',        u: [['tiger',1,3,0],['tiger',1,3,1],['tiger',1,3,3],['tiger',1,3,4],['oracle',1,1,2]] },
  { name: 'Boss: Cinderfist',  boss: true, u: [['solfist',1,2,2],['raider',1,3,0],['raider',1,3,4]] },
  { name: 'Blood quarry',      u: [['bloodgolem',1,3,1],['bloodgolem',1,3,3],['grenadier',1,0,2],['scout',2,1,0],['scout',1,1,4]] },
  { name: 'Ember hunt',        u: [['lynx',1,3,1],['lynx',1,3,3],['tiger',2,3,2],['oracle',1,1,1],['oracle',1,1,3]] },
  { name: 'Shred swarm',       u: [['mantis',1,3,0],['mantis',2,3,2],['mantis',1,3,4],['golem',2,2,2],['grenadier',1,0,1],['grenadier',1,0,3]] },
  { name: 'Coiled ambush',     u: [['bloodgolem',2,3,2],['golem',2,3,0],['golem',2,3,4],['mystic',1,1,1],['mystic',1,1,3]] },
  { name: 'Boss: Glacier Maw', boss: true, u: [['boreal',1,2,2],['oracle',2,0,1],['oracle',2,0,3]] },
  { name: 'War camp',          u: [['bloodgolem',2,3,1],['bloodgolem',2,3,3],['lynx',2,3,2],['grenadier',2,0,1],['grenadier',2,0,3],['raider',2,3,0]] },
  { name: 'Mind trap',         u: [['mantis',2,3,1],['mantis',2,3,3],['golem',3,3,2],['flayer',2,1,1],['flayer',1,1,3],['mystic',1,0,2]] },
  { name: 'Night of claws',    u: [['lynx',2,3,0],['lynx',2,3,1],['mantis',2,3,3],['lynx',2,3,4],['bloodgolem',2,3,2],['grenadier',2,0,2],['mystic',2,0,4]] },
  { name: 'Last guard',        u: [['bloodgolem',3,3,2],['golem',3,3,0],['golem',3,3,4],['flayer',2,1,1],['flayer',2,1,3],['grenadier',2,0,0],['grenadier',2,0,4]] },
  { name: 'Boss: The Rift Knight', boss: true, u: [['chaos',1,2,2],['mantis',2,3,0],['mantis',2,3,4],['oracle',2,0,2]] }
];

const MAPS = {
  ringstone: { name: 'Ringstone', cx: .5,  cy: .47 },
  lionhall:  { name: 'Lion Hall', cx: .48, cy: .5 },
  desert:    { name: 'Sunken Dial', cx: .49, cy: .45 },
  redrock:   { name: 'Red Mesa',  cx: .5,  cy: .55 },
  lanterns:  { name: 'Lantern Court', cx: .5, cy: .5 },
  frostring: { name: 'Frost Ring', cx: .46, cy: .47 },
  crystals:  { name: 'Crystal Rift', cx: .49, cy: .5 }
};
/* Boss Run arenas change after each boss; each boss has its own. */
const BOSS_RUN_MAPS = r => r < 5 ? 'desert' : r === 5 ? 'redrock' : r < 10 ? 'lionhall' : r === 10 ? 'frostring' : r < 15 ? 'lanterns' : 'crystals';

Object.assign(G, { WAVE_POWER, UNITS, ABILITIES, TRAITS, HEROES, WAVES, MAPS, BOSS_RUN_MAPS });
