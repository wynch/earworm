Earworm: music theory for composers, learned by playing. Short interactive missions on rhythm, notes, chords, bass, melody and form, then on sound (waves, synthesis, effects, mixing); a Studio to write a track and take it away as WAV, MIDI or a link; an Arcade of ear-training games. A static single-page app in plain JavaScript with no dependencies and no build step: every sound is synthesised with the Web Audio API. This file is the whole working agreement for this folder.

## Run, check, build

| What | How |
|---|---|
| Run | open `index.html`, or any static server on this folder (locally: preview config `earworm`, port 8821). Nothing to compile. The service worker and the updates exist only in the built site: after `npm run build`, preview config `earworm-dist` (port 8822) serves `dist/`. |
| Tests | `npm test` (Node's test runner; no DOM, no packages to install) |
| Build | `npm run build` → `dist/`: the site with a stamped service worker, and `dist/earworm.html`, the whole app in one file |
| Deploy | push to `main`: `.github/workflows/deploy.yml` tests, builds and publishes `dist/` to GitHub Pages (https://wynch.github.io/earworm/) |
| Icons | `npm run icons` redraws the PNG icons and `icons/icon.svg` |

## Files

Scripts are classic `<script>` files loaded in the order below and sharing one namespace, `window.EW`. That is what lets the app run from `file://` and as one HTML file. A new script must be added to `index.html` (a test checks it); the build and the service worker read the list from there.

| Path | Holds |
|---|---|
| `index.html` | The shell: header, navigation, `<main id="view">`, the script list |
| `css/app.css` | All styles. Colours are variables; a lesson's colour arrives as `--accent`. No `url()` and no imports. |
| `js/theory.js` | `EW.T`: pure arithmetic. Notes, scales, chords, roman numerals, voice leading, Euclidean rhythms. Loads in Node. |
| `js/audio.js` | `EW.A`: the audio context, master chain, synth patches, drum synthesis, the sequencer, effects, offline rendering, WAV |
| `js/widgets.js` | `EW.W`: what lessons are built from (`h`, slider, seg, select, toggle, btn, play, meter, xy, keyboard, grid, pads, canvas, scope, necklace, fifths, quiz, toast, confetti, download) |
| `js/song.js` | `EW.S`: a song as plain data, its player, generators (grooves, bass styles, melodies), MIDI, WAV, share links, `clean`. Loads in Node. |
| `js/update.js` | `EW.update`: registers the service worker and reloads the page into a new build once the worker has stored it. `watch` holds the decisions and loads in Node. |
| `js/app.js` | Saved progress (`EW.store`), the router, the map, the lesson screen, the arcade shell, the About page |
| `js/games.js` | The eight Arcade games |
| `js/ch-rhythm.js`, `ch-notes.js`, `ch-harmony.js`, `ch-lines.js` | The Compose chapters: rhythm; notes and intervals; chords and progressions; bass, melody and form |
| `js/ch-sound.js`, `ch-studio.js` | The Sound chapters: waves and synthesis; effects and mixing |
| `js/studio.js` | The Studio screen |
| `sw.js` | The service worker: answers from its cache, and takes over open pages as soon as a new build is stored. Its version and file list are placeholders the build fills in. |
| `tools/build.mjs` | Builds `dist/`. `tools/icons.mjs` draws the icons (its own PNG writer). |
| `test/` | `theory`, `song` (format, MIDI, links, cleaning), `update` (when a page reloads into a new build, and when it must not), `sw` (the service worker against a stand-in browser) and `project` (every script parses, the build stands alone, no personal data in the files) |

Routes are hashes: `#/` (the map), `#/l/<chapter>/<lesson>`, `#/studio`, `#/studio/<encoded song>` (a shared link), `#/arcade`, `#/arcade/<game>/<level>`, `#/about`. Progress is one `localStorage` value, `earworm.v1`.

## Adding a lesson

A chapter registers itself; chapters appear on the map in script order.

```js
EW.chapter({ id, world: 'compose' | 'sound', title, tagline, icon, color, lessons: [{
  id, title,
  intro,      // one or two sentences of HTML: the idea
  mission,    // what to do, as an instruction
  tip,        // optional hint
  heard: [[track or artist, html]],   // optional: where to hear it on records
  mount(el, L) { /* build the toy in el */ }
}] });
```

`L` is the lesson's handle: `L.pass()` (mission done, once), `L.status(text)`, `L.collect(key, need, noun)` (count distinct things tried; passes at `need`), `L.onStop(fn)` (clean-up when the lesson closes), `L.song` (the player's own Studio song), `L.studioBtn(parent, label, apply)` (a button that copies something from the lesson into that song), `L.color`.

- A lesson is a toy with a goal, not a page to read. The mission must be checkable by the code and passable in a minute or two. Text stays short: the idea in `intro`, the rest is found by playing.
- Build from `EW.W` widgets and the shared helpers (`EW.progSlots`, `EW.chordHit`, `EW.rollView`, `EW.bus`, `EW.fmtHz`) before writing new ones.
- A game is `EW.game({ id, title, icon, color, blurb, cols, prompt, levels: [{ label, make }] })`, where `make()` returns one question (`{ prompt, play(), answer, options: [{ label, sub, value, hear() }] }`); or `custom(host, level, report)` for a game with its own screen. The same generators serve as missions inside lessons, through `W.quiz`.

## Small screens

Earworm is meant for a phone as much as for a computer, so every screen is checked at 375 px wide (and 320 px for overflow) before it is called done.

- Under 640 px the navigation is a tab bar fixed to the bottom and the mission sticks under the top bar while its toy is on screen. A lesson shows the idea, then the mission, then the toy: the goal comes before the thing to play with. A met mission offers "Next" itself.
- `W.keyboard` keeps its keys at least 34 px wide on a phone. A keyboard wider than its frame scrolls under a strip that shows the whole keyboard, the part in view and the lit keys; marking or flashing a key brings it into view. Dragging on the keys plays them, dragging the strip moves the view.
- `W.grid` cuts a long row of steps into lines of whole beats when a step would be under 24 px wide (`T.perLine`, tested). Elements are placed by hand and the labels are copied on each line, so reach cells through `grid.cells[r][c]`, never by their order in the page, and give a grid with long labels `cls: 'wide-lab'` instead of setting `--labw` in a style.
- `W.pads` takes fewer columns on a phone when there are many pads or long words. Do not set fixed widths on things that hold text.
- Anything a finger must hit is at least 24 px in both directions, and 34 px or more where it can be.

## Sound rules

- No audio files. Notes go through `A.note` / `A.chord` with a patch name, drums through `A.drum`, time through `A.seq` or `S.player` (both schedule ahead of the clock; never time notes with `setTimeout`).
- `A.stopAll()` runs on every route change. It replaces the shared buses (`A.out`, `A.dry`, `A.raw`) and raises `A.gen`; anything holding an old bus is silent afterwards. `S.player` checks `A.gen` and rewires itself.
- A lesson with its own audio graph (an oscillator that keeps running, an effect chain) gets its output from `EW.bus(L, { fft, room, raw })`: it is wired to the master directly, survives `A.stopAll()`, and is unplugged when the lesson closes. Stop every running oscillator and LFO in `L.onStop`.
- Timers and window listeners register their clean-up with `L.onStop` or `W.trash`.
- Everything passes through the master limiter. Keep patches at a level where a full chord does not push it.

## The song

One plain object, used by the lessons, the Studio, the exports and the links. The header of `js/song.js` is the reference:

```js
{ v: 1, bpm, swing, key /* 0..11 */, scale,
  prog: ['I', 'V', 'vi', 'IV'],                         // one roman numeral per bar, up to 8
  drums: { kick: 'x...x...x...x...', snare, hat, ohat, clap },   // one bar of sixteen steps each
  chords: { style, patch },
  bass: { patch, bars: [[[step, degree, length], …], …] },      // one list of notes per bar
  lead: { patch, bars: […] },
  mix: { drums, bass, chords, lead },                   // 0..1
  mute: {}, arr: [{ name, on: { drums, bass, chords, lead } }] }
```

Bass degrees count scale steps up from the chord's root (0 root, 2 third, 4 fifth, 7 octave); 100 and 101 are the notes a semitone below and above the next chord's root. Lead degrees count scale steps from the tonic.

Anything from outside (a link, an imported file, `localStorage`) goes through `S.clean` before use. Text from a song is never written as HTML.

## Content rules

- Page copy is English, plain words, short sentences. Explain a term the first time it appears.
- Famous tracks are named as landmarks, with what to listen for. The app holds no recordings and no samples, and never plays the melody or riff of a work under copyright: a study uses the same ingredients (tempo, chord loop, drum pattern, sound trick). Whole melodies only for public-domain tunes.
- Facts about records (tempo, key, chords, the gear used) are checked against a source before they are written. If unsure, describe the technique and leave the claim out.
- The explanations are original. Sources that shaped them are listed on the About page and in the README.

## Rules

- No dependencies, no external requests, no tracking. The page must work from `file://` and offline.
- Keep `theory.js` and `song.js` free of the DOM so they stay testable.
- The published site shares its origin with the owner's other apps on GitHub Pages, so storage is shared too. Everything Earworm stores carries its name (the `earworm.v1` key, `earworm.updated` in the tab's storage, caches named `earworm-<version>`), and the service worker only reads, writes and deletes its own caches. A test checks the worker.
- A new build reaches an open or installed copy by itself. The worker takes over as soon as the build's files are stored; the page then reloads, at once if nobody has touched it, otherwise at the next change of screen (`js/update.js`). That reload must stay harmless: keep every route in the hash, save what is worth keeping as it changes, and give anything that saves late a closer (`L.onStop`, the Studio's `closers`), since closers run before the reload. The About page shows the running build and can ask for a newer one.
- Run `npm test` before calling a change done, and look at the changed screen in a browser: the tests cannot hear.
- The repository is public. No personal data in files or commits: the commit identity is a GitHub no-reply address, set in this repository's own git config. A test fails on a home-folder path or an email address in any file.
