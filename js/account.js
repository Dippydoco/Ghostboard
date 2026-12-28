/* ============ account.js: who's signed in (read only), and the player's level ============
 * Every game on dippydoco.github.io shares one Firebase sign-in, so signing in inside any of them shows the name
 * here. This is the same read-only approach as the Game Hub's js/account.js. The values below aren't secret.
 * The level is kept in this browser only, not in the account.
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
  const A = G.Account = { name: null, onChange: null };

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
      await load(SDK + 'firebase-app-compat.js'); await load(SDK + 'firebase-auth-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(CONFIG);
      firebase.auth().onAuthStateChanged(u => { A.name = u && !u.isAnonymous ? nameOf(u) : null; A.onChange && A.onChange(); });
    } catch (e) { /* offline or blocked: the game still works */ }
  })();

  /* ---------- level: 100 XP for the first, then 50 more for each one after ---------- */
  A.level = xp => { let n = 1, need = 100; while (xp >= need) { xp -= need; n++; need += 50; } return { n, xp, need }; };
  /** XP for one fight: something for trying, more for winning, most for bosses and finished runs. */
  A.earned = (won, boss, finished) => 10 + (won ? boss ? 40 : 10 : 0) + (finished ? 100 : 0);
})();
