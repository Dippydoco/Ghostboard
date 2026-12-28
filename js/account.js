/* ============ account.js: who's signed in, and the player's level ============
 * Every game on dippydoco.github.io shares one Firebase sign-in, so signing in inside any of them shows the name
 * here. Signing in and out happens inside Megamon. The values below aren't secret: the Firestore rules protect the data.
 *
 * The level is saved to the account in Firestore, at gb_players/{uid} (rule in the README). XP is first written down
 * in this browser as "pending", then added to the account, so nothing is lost offline, signed out, or on two devices.
 */
(() => {
  const SDK = 'https://www.gstatic.com/firebasejs/13.0.0/';   // same version as the other games
  const CONFIG = {
    apiKey: 'AIzaSyD5cjBD5L7Bbnu0QTV-MUjNaTrrZZs9cEk',
    authDomain: 'megamon-2164e.firebaseapp.com',
    projectId: 'megamon-2164e',
    storageBucket: 'megamon-2164e.firebasestorage.app',
    messagingSenderId: '4975853875',
    appId: '1:4975853875:web:0151426f89d9a9ea843e46',
    databaseURL: 'https://megamon-2164e-default-rtdb.europe-west1.firebasedatabase.app'
  };
  const NAME_DOMAIN = 'jugadores.pokesurvivor.net';           // username accounts: the name in hex @ this domain
  const A = G.Account = { name: null, uid: null, ready: false, saved: false, onChange: null };
  let fs = null, busy = false;

  /* Every game on this web address shares one storage, so the keys carry the game's name. */
  const store = G.store = {
    get(k) { try { return JSON.parse(localStorage.getItem('ghostboard.' + k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem('ghostboard.' + k, JSON.stringify(v)); } catch (e) { /* private window or full: play on without saving */ } }
  };

  function nameOf(u) {
    const email = u.email || '';
    if (email.endsWith('@' + NAME_DOMAIN)) {
      try { return new TextDecoder().decode(new Uint8Array(email.split('@')[0].match(/../g).map(h => parseInt(h, 16)))); } catch (e) { /* falls through */ }
    }
    return (u.displayName || 'Player').trim().split(/\s+/)[0];
  }
  const load = src => new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = fail; document.head.appendChild(s); });
  (async () => {
    if (!location.hostname.endsWith('github.io')) return;     // the shared sign-in only exists on the real site
    try {
      await load(SDK + 'firebase-app-compat.js'); await load(SDK + 'firebase-auth-compat.js'); await load(SDK + 'firebase-firestore-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      fs = firebase.firestore();
      try { fs.settings({ experimentalAutoDetectLongPolling: true }); } catch (e) { /* already set */ }
      firebase.auth().onAuthStateChanged(u => {
        const real = u && !u.isAnonymous;
        A.name = real ? nameOf(u) : null; A.uid = real ? u.uid : null; A.ready = true; A.saved = false; changed(); sync();
      });
    } catch (e) { /* offline or blocked: the game still works */ }
  })();

  const changed = () => A.onChange && A.onChange();

  /* ---------- level: 100 XP for the first, then 50 more for each one after ---------- */
  A.level = xp => { let n = 1, need = 100; while (xp >= need) { xp -= need; n++; need += 50; } return { n, xp, need }; };
  /** XP for one fight: something for trying, more for winning, most for bosses and finished runs. */
  A.earned = (won, boss, finished) => 10 + (won ? boss ? 40 : 10 : 0) + (finished ? 100 : 0);

  const num = v => Math.max(0, Math.floor(+v) || 0);
  const tally = o => ({ xp: num(o && o.xp), runs: num(o && o.runs), wins: num(o && o.wins) });
  const old = store.get('profile');                           // the first version kept everything under one key
  if (old) { store.set('pending', tally(old)); store.set('hero', old.hero); store.set('profile', null); }

  /** What to show: the account's last known total plus anything not added to it yet. */
  A.profile = () => {
    const c = store.get('cloud'), mine = c && (!A.ready || c.uid === A.uid) ? c : null, a = tally(mine), p = tally(store.get('pending'));
    return { xp: a.xp + p.xp, runs: a.runs + p.runs, wins: a.wins + p.wins, hero: store.get('hero') || (mine && mine.hero) || 'banner' };
  };
  A.setHero = h => store.set('hero', h);
  A.add = o => {
    const p = tally(store.get('pending')), n = tally(o);
    store.set('pending', { xp: p.xp + n.xp, runs: p.runs + n.runs, wins: p.wins + n.wins }); sync();
  };
  /** Adds the pending XP to the account, then reads the account's total back. */
  async function sync() {
    if (!fs || !A.uid || busy) return;
    busy = true; const uid = A.uid, sent = tally(store.get('pending'));
    try {
      const ref = fs.collection('gb_players').doc(uid), F = firebase.firestore.FieldValue;
      if (sent.xp || sent.runs || sent.wins) {
        await ref.set({ xp: F.increment(sent.xp), runs: F.increment(sent.runs), wins: F.increment(sent.wins), hero: A.profile().hero, at: F.serverTimestamp() }, { merge: true });
        const p = tally(store.get('pending')); store.set('pending', { xp: p.xp - sent.xp, runs: p.runs - sent.runs, wins: p.wins - sent.wins });
      }
      const d = (await ref.get()).data() || {};
      store.set('cloud', { uid, ...tally(d), hero: d.hero || null }); A.saved = A.uid === uid;
    } catch (e) { A.saved = false; console.info('Ghostboard: level not saved to the account yet.', e && e.code); }
    busy = false; changed();
    const p = tally(store.get('pending')); if (A.uid && (A.uid !== uid || (A.saved && p.xp))) sync();   // more arrived meanwhile
  }
  addEventListener('online', sync);
})();
