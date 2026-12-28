# Ghostboard

A small autobattler for friends. Pick a hero, buy units, place them, and they fight by themselves.

Play is a 15-round run against monsters, with bosses at 5, 10 and 15. An older mode against saved ghost teams is
still in the code but no longer on the menu.

Plain HTML, CSS and JavaScript with no build step. Open `index.html` to play, or serve the folder.
"Ghostboard" is a working title: to change it, edit `index.html`, `drawMenu` in `js/main.js` and this file.

| File | What it holds |
|---|---|
| `js/data/units.js` | Units, traits, heroes, bosses, waves, arenas. Change numbers here. |
| `js/data/art.js` | Where each frame sits on each sprite sheet |
| `js/data/changelog.js` | What's new. The Game Hub reads it. |
| `js/account.js` | The shared sign-in, the player's level, and saving it to the account |
| `js/book.js` | The compendium. It fills itself from `units.js`. |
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

## Saving levels to the account

Levels go in the shared Firebase project `megamon-2164e`, in the Firestore collection `gb_players`. That project's rules
live in the Megamon repo (`firestore.rules`) and need this block, just above the final `match /{document=**}`:

```
    match /gb_players/{uid} {
      allow read, delete: if signedIn() && me() == uid;
      allow create, update: if signedIn() && me() == uid
        && request.resource.data.keys().hasOnly(['xp', 'runs', 'wins', 'hero', 'at'])
        && request.resource.data.xp is int && request.resource.data.xp >= 0
        && request.resource.data.runs is int && request.resource.data.runs >= 0
        && request.resource.data.wins is int && request.resource.data.wins >= 0
        && request.resource.data.hero is string && request.resource.data.hero.size() <= 16
        && request.resource.data.at == request.time;
    }
```

Until the rule is published, levels stay in the browser and are added to the account later.

## Credits

- Characters, effects and arenas: [Open Duelyst](https://github.com/open-duelyst/duelyst) by Counterplay Games, released under CC0 1.0. Frames were trimmed and repacked, and arena layers flattened. This game isn't affiliated with Duelyst.
- Fonts: Pixeloid Sans (SIL Open Font License, see `assets/fonts/OFL-Pixeloid.txt`), Marcellus and Alegreya Sans (same license, texts in `assets/fonts`), and m6x11plus by Daniel Linssen.
