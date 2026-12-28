# Ghostboard

A small autobattler for friends. Pick a hero, buy units, place them, and they fight by themselves.

- **Boss Run:** 15 rounds of monsters, with bosses at 5, 10 and 15.
- **Ghost Run:** win 10 fights before losing 5, against saved teams, including your own earlier runs.

Plain HTML, CSS and JavaScript with no build step. Open `index.html` to play, or serve the folder.
"Ghostboard" is a working title: to change it, edit `index.html`, `drawMenu` in `js/main.js` and this file.

| File | What it holds |
|---|---|
| `js/data/units.js` | Units, traits, heroes, bosses, waves, arenas. Change numbers here. |
| `js/data/art.js` | Where each frame sits on each sprite sheet |
| `js/data/changelog.js` | What's new. The Game Hub reads it. |
| `js/account.js` | Reads the shared sign-in, and works out the player's level (kept in the browser) |
| `js/sim.js` | The fight. Same teams and seed always give the same fight. |
| `js/run.js` | Gold, shop, merging, hero powers, opponents, and the bot |
| `js/view.js` | Drawing |
| `js/main.js` | Screens, buttons, dragging, saving |
| `tools/balance.js` | `node tools/balance.js 100` has a bot play every hero and prints win rates |

## Adding it to the Game Hub

Add this to the list in `js/games.js` of the Dippydoco.github.io repo:

```js
  {
    id: 'ghostboard',
    name: 'Ghostboard',
    tag: 'Build a team and let it fight. Boss runs and ghost battles.',
    url: '/Ghostboard/',
    art: '/Ghostboard/assets/og-image.jpg',
    colour: '#ff6257',
    status: 'live',
    changelog: '/Ghostboard/js/data/changelog.js'
  }
```

## Credits

- Characters, effects and arenas: [Open Duelyst](https://github.com/open-duelyst/duelyst) by Counterplay Games, released under CC0 1.0. Frames were trimmed and repacked, and arena layers flattened. This game isn't affiliated with Duelyst.
- Fonts: Pixeloid Sans (SIL Open Font License, see `assets/fonts/OFL-Pixeloid.txt`), Marcellus and Alegreya Sans (same license, texts in `assets/fonts`), and m6x11plus by Daniel Linssen.
