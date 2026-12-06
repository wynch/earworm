// Chapter 4: Chords. Chapter 5: Progressions.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const QCOL = { maj: 'var(--amber)', min: 'var(--sky)', dim: 'var(--coral)', aug: 'var(--pink)' };
  const KEYS = [[0, 'C'], [7, 'G'], [2, 'D'], [9, 'A'], [4, 'E'], [5, 'F'], [10, 'B♭'], [3, 'E♭']].map(x => ({ value: x[0], label: x[1] }));
  const bassOf = ch => { const r = 36 + ch.rootPc; return r > 43 ? r - 12 : r; };
  // Play one chord with its root in the bass.
  const hit = function (ch, voicing, o) {
    o = o || {};
    A.chord(voicing, { t: o.t, dur: o.dur || 1, patch: o.patch || 'keys' });
    A.note(bassOf(ch), { t: o.t, dur: o.dur || 1, patch: 'bass', vel: 0.65 });
  };
  // The row of chord boxes that lights up as the band plays.
  const slotsUI = function (parent, st, onPick) {
    const el = parent.appendChild(h('div.prog'));
    const api = { el, sel: -1,
      draw() {
        el.innerHTML = ''; el.style.setProperty('--n', Math.min(4, st.prog.length));
        S.compile(st).chords.forEach((ch, i) => el.appendChild(h('div.prog-slot' + (i === api.sel ? '.sel' : ''), { onclick() { if (onPick) onPick(i); } }, h('b', ch.roman), h('span', ch.name))));
      },
      light(i) { Array.from(el.children).forEach((x, k) => x.classList.toggle('now', k === i)); } };
    api.draw(); return api;
  };
  EW.progSlots = slotsUI; EW.chordHit = hit;

  EW.chapter({
    id: 'chords', world: 'compose', title: 'Chords', tagline: 'Notes that agree to sound together', icon: '🎶', color: 'sky',
    lessons: [
      {
        id: 'triads', title: 'Stack two thirds',
        intro: '<p>Play a note, skip the next one in the scale, play, skip, play. Three notes stacked like this make a <b>triad</b>, the basic chord. The gaps are <em>thirds</em>, and which kind you stack decides the mood:</p><p><b>Major</b> = big third + small third: bright. <b>Minor</b> = small + big: dark. <b>Diminished</b> = small + small: tense. <b>Augmented</b> = big + big: floating.</p>',
        mission: 'Build C major, A minor and B diminished on the keyboard.',
        tip: 'The middle note carries the mood. Move it one semitone and major becomes minor; everything else stays put.',
        heard: [['Kraftwerk, “The Model”', 'Plain triads on a synthesiser, most of them minor. Nothing fancier is needed for a hit.'], ['Most pop, rock and dance music', 'Major and minor triads do nine tenths of the work.']],
        mount(el, L) {
          const sel = new Set(), WANT = ['C major', 'A minor', 'B diminished'];
          const name = el.appendChild(h('div.big-read', 'Pick three keys'));
          const detect = function () {
            const pcs = Array.from(new Set(Array.from(sel).map(m => m % 12)));
            if (pcs.length !== 3) return null;
            for (const r of pcs) { const ty = T.typeOf(pcs.map(p => T.mod(p - r, 12)).sort((a, b) => a - b)); if (['maj', 'min', 'dim', 'aug'].includes(ty)) return T.name(r) + ' ' + T.CHORDS[ty].name; }
            return null;
          };
          const paint = function () {
            kb.only(Array.from(sel), 'on');
            const nm = detect();
            name.textContent = sel.size < 3 ? 'Pick three keys' : nm || 'No triad yet: try leaving one white key between notes';
            if (nm && WANT.includes(nm)) { chips.children[WANT.indexOf(nm)].classList.add('on'); L.collect(nm, 3, 'built'); }
          };
          const kb = W.keyboard(el, { from: 48, to: 72, labels: 'all', onDown(m) { if (sel.has(m)) sel.delete(m); else sel.add(m); paint(); } });
          const chips = el.appendChild(h('div.chips-out', WANT.map(n => h('span.chip', n))));
          const row = W.row(el, 'mid');
          W.btn(row, W.ICON.play + '<span>Play together</span>', () => { if (sel.size) A.chord(Array.from(sel), { dur: 1.2 }); });
          W.btn(row, 'Clear', () => { sel.clear(); paint(); }, 'ghost');
          el.appendChild(h('h3', 'Or hear the four kinds on C'));
          W.pads(el, [['maj', 'Major', '4 + 3 semitones'], ['min', 'Minor', '3 + 4'], ['dim', 'Diminished', '3 + 3'], ['aug', 'Augmented', '4 + 4']].map(x => ({ label: x[1], sub: x[2], color: QCOL[x[0]], onDown() { sel.clear(); T.chord(60, x[0]).forEach(n => sel.add(n)); paint(); A.chord(T.chord(60, x[0]), { dur: 1.2 }); } })), { cols: 4 });
          W.text(el, 'Tap keys to switch them on and off. A triad can be spread over the keyboard in any order: it is the three note names that count.');
        }
      },
      {
        id: 'family', title: 'Seven chords for free',
        intro: '<p>Build a triad on every note of a scale, using only notes of that scale, and you get <b>seven chords that belong together</b>: the chords of the key. In every major key the pattern is the same: chords <b>I, IV, V</b> are major, <b>ii, iii, vi</b> are minor, and <b>vii°</b> is diminished.</p><p>The <em>Roman numerals</em> name a chord by its position, so an idea works in any key: I–V–vi–IV is C–G–Am–F in C major and G–D–Em–C in G major.</p>',
        mission: 'Play all seven chords of a key.',
        tip: 'Think in numerals, not letters. “vi–IV–I–V” is a song idea; “Am–F–C–G” is that idea in one key.',
        heard: [['Daft Punk, “Get Lucky”', 'Bm7, D, F♯m7, E: four chords from one family of seven. No outsiders needed for a worldwide hit.']],
        mount(el, L) {
          let key = 0, scale = 'major';
          const host = W.box(el), kb = W.keyboard(el, { from: 48, to: 79, labels: 'c', keys: false });
          const build = function () {
            host.innerHTML = '';
            W.pads(host, T.diatonicAll(key, scale).map((ch, d) => ({ label: ch.roman, sub: ch.name, color: QCOL[ch.type], onDown() {
              const v = T.rootPos(ch, 55); A.stopAll(); hit(ch, v, { dur: 1.1 }); kb.only(v, 'on'); L.collect(d, 7, 'chords');
            } })), { cols: 7 });
          };
          const row = W.row(el, 'mid');
          W.seg(row, { label: 'Key', options: KEYS, value: 0, onChange(v) { key = v; build(); } });
          W.seg(row, { options: [{ value: 'major', label: 'Major' }, { value: 'minor', label: 'Minor' }], value: 'major', onChange(v) { scale = v; build(); } });
          build();
          W.text(el, 'Amber pads are major chords, blue are minor, red is diminished. Capital numerals mean major, small ones minor.');
        }
      },
      {
        id: 'colours', title: 'Sevenths and other colours',
        intro: '<p>Stack one more third on a triad and you get a <b>seventh chord</b>: four notes, richer and less certain of itself. The <em>major 7th</em> is dreamy. The <em>dominant 7th</em> is bluesy and wants to move. The <em>minor 7th</em> is mellow: the sound of soul, disco and house.</p><p>Other colours: <em>sus</em> chords swap the third for a neighbour and hang unresolved; <em>add9</em> sprinkles one sweet note on top; full <em>9th</em> chords go further still.</p>',
        mission: 'Listen to eight different chord colours.',
        tip: 'Same progression, new mood: turn every chord of a plain loop into its seventh chord and a campfire song becomes late-night soul.',
        heard: [['Daft Punk, “Get Lucky”', 'The Bm7 and F♯m7 are minor 7th chords: the mellow glue of disco and French house.'], ['Erik Satie, “Gymnopédie No. 1”', 'It rocks between two major 7th chords for most of its length. Press the button below.']],
        mount(el, L) {
          const TYPES = [['maj', 'Major', 'bright'], ['min', 'Minor', 'dark'], ['maj7', 'Major 7th', 'dreamy'], ['dom7', '7th', 'bluesy, restless'], ['min7', 'Minor 7th', 'mellow, soulful'], ['m7b5', 'Half-dim.', 'uneasy'],
            ['sus2', 'Sus2', 'open, airy'], ['sus4', 'Sus4', 'waiting'], ['add9', 'Add 9', 'sparkling'], ['six', '6th', 'vintage, sweet'], ['maj9', 'Major 9th', 'lush'], ['min9', 'Minor 9th', 'silky, deep'], ['dom9', '9th', 'funky']];
          let root = 48, arp = false;
          const name = el.appendChild(h('div.big-read', 'Press a pad')), kb = W.keyboard(el, { from: 48, to: 76, labels: 'c', keys: false });
          W.pads(el, TYPES.map(x => ({ label: x[1], sub: x[2], onDown() {
            const v = T.chord(root + 12 > 60 ? root : root + 12, x[0]); A.stopAll(); const t = A.now() + 0.03;
            if (arp) v.forEach((n, i) => A.note(n, { t: t + i * 0.16, dur: 1.4 - i * 0.16 })); else A.chord(v, { t, dur: 1.4 });
            A.note(root - 12, { t, dur: 1.4, patch: 'bass', vel: 0.6 });
            kb.only(v, 'on'); name.textContent = T.name(root) + T.CHORDS[x[0]].sym + '  ·  ' + T.CHORDS[x[0]].name; L.collect(x[0], 8, 'colours heard');
          } })), { cols: 5 });
          const row = W.row(el, 'mid');
          W.seg(row, { label: 'Root', options: [[48, 'C'], [50, 'D'], [52, 'E'], [53, 'F'], [55, 'G'], [57, 'A']].map(x => ({ value: x[0], label: x[1] })), value: 48, onChange(v) { root = v; } });
          W.toggle(row, { label: 'One note at a time', value: false, onChange(v) { arp = v; } });
          W.btn(row, W.ICON.play + '<span>Satie’s two chords</span>', function () {
            A.stopAll(); const t = A.now() + 0.05, b = 0.78;
            for (let k = 0; k < 4; k++) { const g = k % 2 === 0; A.note(g ? 43 : 38, { t: t + k * 3 * b, dur: 3 * b, patch: 'keys', vel: 0.7 }); A.chord(g ? [59, 62, 66] : [57, 61, 66], { t: t + (k * 3 + 1) * b, dur: 2 * b, vel: 0.6 }); }
            name.textContent = 'Gmaj7  ↔  Dmaj7';
          }, 'ghost');
        }
      },
      {
        id: 'inversions', title: 'Inversions and smooth moves',
        intro: '<p>The notes of a chord can be stacked in any order. C–E–G, E–G–C and G–C–E are all C major: the <b>root position</b> and its two <em>inversions</em>.</p><p>Why care? If every chord sits in root position, all the voices jump about together. Pick inversions so that each note moves <b>as little as possible</b> and the chords melt into one another. Keyboard players do this by instinct; it is called <em>voice leading</em>.</p>',
        mission: 'Choose inversions so the four chords move as little as possible.',
        tip: 'Smooth chords up top, roots in the bass: you get the gentle motion of inversions and the clarity of root position at once.',
        heard: [['J. S. Bach, Prelude in C major', 'Five-note chords that change one or two notes at a time. It is voice leading and nothing else. Press the button.'], ['House piano and organ stabs', 'Chords in inversions that barely move, so the hand never leaves its spot.']],
        mount(el, L) {
          const chords = T.prog('I V vi IV', 0, 'major'), inv = [0, 0, 0, 0], LOW = 55;
          const voic = iv => chords.map((ch, i) => T.inversion(ch, iv[i], LOW));
          const total = v => v.reduce((s, x, i) => s + T.motion(x, v[(i + 1) % v.length]), 0);
          let best = Infinity;
          for (let a = 0; a < 81; a++) best = Math.min(best, total(voic([a % 3, Math.floor(a / 3) % 3, Math.floor(a / 9) % 3, Math.floor(a / 27) % 3])));
          const goal = best + 2, worst = total(voic([0, 0, 0, 0]));
          const kb = W.keyboard(el, { from: 48, to: 84, labels: 'c', keys: false, sound: false });
          const meter = W.meter(el, { label: 'Total movement of all voices', max: worst, fmt: v => v + ' semitones' });
          const grid = el.appendChild(h('div.prog')), slots = [];
          const check = function () { const tot = total(voic(inv)); meter.set(tot, tot <= goal); L.status(tot + ' semitones (goal: ' + goal + ' or fewer)'); if (tot <= goal) L.pass(); };
          chords.forEach(function (ch, i) {
            const cell = grid.appendChild(h('div')), slot = cell.appendChild(h('div.prog-slot', h('b', ch.roman), h('span', ch.name)));
            slots.push(slot);
            W.seg(cell, { options: [{ value: 0, label: 'Root' }, { value: 1, label: '1st' }, { value: 2, label: '2nd' }], value: 0, onChange(v) { inv[i] = v; const x = voic(inv)[i]; A.chord(x, { dur: 0.7 }); kb.only(x, 'on'); check(); } });
          });
          const seq = A.seq({ bpm: 84, steps: 4, div: 0.5,
            step(i, t, dur) { const v = voic(inv); A.chord(v[i], { t, dur: dur * 0.96 }); A.note(bassOf(chords[i]), { t, dur: dur * 0.9, patch: 'bass', vel: 0.6 }); },
            ui(i) { slots.forEach((s, k) => s.classList.toggle('now', k === i)); kb.only(voic(inv)[i], 'on'); }, onstop() { slots.forEach(s => s.classList.remove('now')); } });
          const row = W.row(el, 'mid');
          W.play(row, seq, { label: 'Play the loop' });
          W.btn(row, W.ICON.play + '<span>Bach’s Prelude in C</span>', function () {
            seq.stop(); A.stopAll(); const t = A.now() + 0.05, dt = 0.17;
            [[60, 64, 67, 72, 76], [60, 62, 69, 74, 77], [59, 62, 67, 74, 77], [60, 64, 67, 72, 76]].forEach(function (c, bar) {
              for (let rep = 0; rep < 2; rep++) [0, 1, 2, 3, 4, 2, 3, 4].forEach((k, j) => A.note(c[k], { t: t + (bar * 16 + rep * 8 + j) * dt, dur: k < 2 ? dt * (8 - j) : dt * 1.6, vel: k < 2 ? 0.7 : 0.6 }));
            });
          }, 'ghost');
          check();
        }
      },
      {
        id: 'ear', title: 'Chord gym',
        intro: '<p><b>Major or minor?</b> It is the first thing to hear about any chord, and with a little practice it becomes as obvious as light and shade.</p><p>Each chord is played whole, then one note at a time. Listen to the middle note: high and bright, or lowered and dark.</p>',
        mission: 'Tell major from minor five times.',
        tip: 'When a chord in your song feels wrong, try its opposite before anything else. Major where minor was expected is a classic surprise.',
        mount(el, L) { W.quiz(el, { need: 5, cols: 2, make: EW.games.chords.levels[0].make, onPass: L.pass }); }
      }
    ]
  });

  // ---- Chapter 5 ------------------------------------------------------------------------------
  const FN = { T: ['Home', 'fn-T'], S: ['Away', 'fn-S'], D: ['Tension', 'fn-D'] };
  const LOOPS = [
    { id: 'axis', label: 'I–V–vi–IV', prog: 'I V vi IV', note: 'The pop loop of the last forty years: the Beatles’ “Let It Be”, Bob Marley’s “No Woman, No Cry”, U2’s “With or Without You”.' },
    { id: 'sad', label: 'vi–IV–I–V', prog: 'vi IV I V', bpm: 124, groove: 'four', style: 'pulse', note: 'The same four chords started on the minor one: at once more wistful. Avicii’s “Wake Me Up”, Alan Walker’s “Faded”. Seen from the minor key it reads i–VI–III–VII.' },
    { id: 'lucky', label: 'ii–IV–vi–V', prog: 'ii7 IV vi7 V', key: 9, bpm: 116, groove: 'four', style: 'push', bass: 'funk', note: 'Daft Punk’s “Get Lucky”: Bm7, D, F♯m7, E at 116 BPM, round and round for the whole song. The loop never lands on its home chord, so it never needs to stop.' },
    { id: 'doowop', label: 'I–vi–IV–V', prog: 'I vi IV V', bpm: 112, note: 'The 1950s in four chords: Ben E. King’s “Stand by Me”.' },
    { id: 'sweet', label: 'i–VI–V', prog: 'i i VI V', scale: 'minor', key: 0, bpm: 125, groove: 'four', style: 'eighths', bass: 'sequencer', note: 'A minor home, then down to a major V that pulls straight back. Eurythmics’ “Sweet Dreams” lives on these chords: C minor, A♭, G.' },
    { id: 'andalusian', label: 'i–VII–VI–V', prog: 'i VII VI V', scale: 'minor', key: 9, note: 'The Andalusian cadence, a staircase down from the minor home: “Hit the Road Jack”.' },
    { id: 'twofive', label: 'ii–V–I', prog: 'ii7 V7 Imaj7 Imaj7', bpm: 120, swing: 0.3, bass: 'walking', note: 'The engine of jazz: away, tension, home, in seventh chords. “Autumn Leaves” is a chain of them.' },
    { id: 'blues', label: '12-bar blues', prog: 'I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7', bpm: 120, swing: 0.3, bass: 'walking', key: 4, note: 'Twelve bars, three chords, all dominant 7ths. Rock and roll grew from it, and so did most of what came after.' },
    { id: 'pachelbel', label: 'Pachelbel', prog: 'I V vi iii IV I IV V', key: 2, bpm: 96, note: 'Pachelbel’s Canon, more than three centuries old and still in service: the Pet Shop Boys’ “Go West” rides on it.' },
    { id: 'royal', label: 'IV–V–iii–vi', prog: 'IV V iii vi', bpm: 110, groove: 'four', style: 'push', note: 'The “royal road” of Japanese pop, city pop and future funk: bright, then bittersweet.' },
    { id: 'dorian', label: 'i–IV vamp', prog: 'i7 IV i7 IV', scale: 'dorian', key: 9, bpm: 112, groove: 'four', style: 'offbeat', bass: 'octaves', note: 'Two chords are enough: a minor chord and the major chord a 4th above it. Funk, disco and house vamps run on this for ten minutes at a time.' }
  ];
  const SPICES = [
    { id: 'iv', label: 'Minor four', plain: 'I IV IV I', spiced: 'I IV iv I', note: 'Borrowed from the minor key: IV turns minor before going home. Instant nostalgia. Radiohead’s “Creep” ends its loop on it.' },
    { id: 'bVII', label: 'Flat seven', plain: 'I V IV I', spiced: 'I bVII IV I', note: 'A major chord one tone below home, where no chord of the key lives. Rock’s favourite outsider: the long ending of “Hey Jude” circles I–♭VII–IV.' },
    { id: 'bVI', label: 'Flat six, flat seven', plain: 'I IV V I', spiced: 'I bVI bVII I', note: 'Two borrowed chords climbing back home: heroic, video-game victorious.' },
    { id: 'sec', label: 'Secondary dominant', plain: 'I I vi IV', spiced: 'I V7/vi vi IV', note: 'Any chord can get its own tension chord. Here E7 (the V of A minor) is slipped in to pull harder into vi.' },
    { id: 'lift', label: 'Key lift', plain: 'I V vi IV', lift: 2, note: 'Play the same loop one tone higher and everything brightens: the classic last-chorus trick. Beyoncé’s “Love On Top” does it four times running.' }
  ];

  EW.chapter({
    id: 'progressions', world: 'compose', title: 'Progressions', tagline: 'Chords that go somewhere', icon: '🧭', color: 'violet',
    lessons: [
      {
        id: 'functions', title: 'Home, away, tension',
        intro: '<p>The chords of a key are not equals: each has a <b>job</b>. <b>I</b> is <em>home</em>, where the music rests. <b>V</b> is <em>tension</em>: it leans hard towards home. <b>IV</b> is <em>away</em>: motion without urgency.</p><p>The other chords are stand-ins. <b>vi</b> and <b>iii</b> can replace home, <b>ii</b> can replace away, <b>vii°</b> can replace tension. Most progressions are the same walk: home → away → tension → home.</p>',
        mission: 'Walk the full circle: a home chord, then away, then tension, then home.',
        tip: 'Stuck on what chord comes next? Ask what job is needed: more tension, a rest, a departure. Then pick any chord with that job.',
        heard: [['Twelve-bar blues and early rock and roll', 'Only I, IV and V: home, away and tension carrying a whole genre.'], ['Dance music build-ups', 'The track hangs on a tension chord, sometimes for 16 bars, and the drop is the return home.']],
        mount(el, L) {
          const chs = T.diatonicAll(0, 'major'), path = [];
          let prev = null;
          const trail = h('div.chips-out');
          W.pads(el, chs.map((ch, d) => ({ label: ch.roman, sub: ch.name + ' · ' + FN[T.FUNCTION[d]][0], cls: FN[T.FUNCTION[d]][1], onDown() {
            prev = T.voice(ch.pcs, prev, 62); A.stopAll(); hit(ch, prev, { dur: 1.3 });
            path.push(T.FUNCTION[d]); if (path.length > 4) path.shift();
            trail.innerHTML = ''; path.forEach(f => trail.appendChild(h('span.chip.on', FN[f][0])));
            if (path.join('') === 'TSDT') L.pass();
          } })), { cols: 7 });
          el.appendChild(trail);
          W.text(el, 'Green pads are home, blue are away, red are tension. Try the walk with different chords each time: I–IV–V–I, then vi–ii–V–I, then I–ii–vii°–vi.');
        }
      },
      {
        id: 'cadences', title: 'Musical punctuation',
        intro: '<p>A <b>cadence</b> is the way a phrase ends: its punctuation mark. <b>V → I</b> is a full stop. <b>IV → I</b> is softer, the “A-men” of hymns. Ending <b>on V</b> is a question: the phrase hangs in the air. And <b>V → vi</b> is a plot twist: you expect home and get its melancholy cousin.</p>',
        mission: 'Name three cadences by ear.',
        tip: 'End your verse on a question (V) and your chorus on a full stop (I). The listener feels the difference without knowing why.',
        heard: [['Hymns and gospel', 'The sung “A-men” at the very end is IV → I.'], ['Any song that fades out or loops forever', 'It is avoiding the full stop on purpose.']],
        mount(el, L) {
          W.pads(el, Object.keys(EW.CADENCES).map(id => ({ label: EW.CADENCES[id].label, sub: EW.CADENCES[id].sub, onDown() { EW.playProg(T.prog(EW.CADENCES[id].prog, 0, 'major'), { dt: 0.95 }); } })), { cols: 4 });
          el.appendChild(h('h3', 'Now by ear'));
          W.quiz(el, { need: 3, cols: 2, make: EW.games.cadences.levels[0].make, onPass: L.pass });
        }
      },
      {
        id: 'loops', title: 'The four-chord toolbox',
        intro: '<p>A large part of popular music runs on a handful of chord loops. Because they are written as <b>numbers, not letters</b>, each works in every key and at every tempo, which is why the same loop can be a ballad, a house track and a punk song.</p><p>Hear them with a band, change the key, and send the one you like to your Studio.</p>',
        mission: 'Listen to four different loops all the way round.',
        tip: 'Nobody owns a chord loop. Take one, then make it yours with rhythm, melody and sound: that is where songs actually differ.',
        heard: [['Daft Punk, “Get Lucky”', 'ii–IV–vi–V, never resolving. Pharrell’s melody is what changes between verse and chorus; the chords never do.'], ['Avicii, “Wake Me Up”', 'vi–IV–I–V on an acoustic guitar, then the very same chords as a dance drop.'], ['Eurythmics, “Sweet Dreams”', 'Three chords in C minor under one synth riff.']],
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.mix.chords = 0.62;
          let cur = LOOPS[0];
          W.seg(el, { chips: true, options: LOOPS.map(x => ({ value: x.id, label: x.label })), value: cur.id, onChange(v) { cur = LOOPS.find(x => x.id === v); load(); } });
          const note = W.text(el, ''), slots = slotsUI(el, st);
          const seq = S.player(() => st, { ui(i, bar) { if (i === 0) { slots.light(bar % st.prog.length); if (bar >= st.prog.length) L.collect(cur.id, 4, 'loops heard'); } }, onstop: () => slots.light(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          const ksel = W.select(row, { label: 'Key', options: S.KEYS.map(k => ({ value: k, label: T.name(k, [1, 3, 5, 8, 10].includes(k)) })), value: 0, onChange(v) { st.key = v; slots.draw(); } });
          const tempo = W.slider(row, { label: 'Tempo', min: 70, max: 170, value: 100, unit: 'BPM', onInput(v) { st.bpm = v; } });
          L.studioBtn(row, 'Use these chords', function (s) { s.prog = st.prog.slice(); s.key = st.key; s.scale = st.scale; S.fit(s); });
          function load() {
            st.scale = cur.scale || 'major'; st.key = cur.key == null ? (st.scale === 'minor' ? 9 : 0) : cur.key; st.prog = cur.prog.split(' ');
            st.bpm = cur.bpm || 100; st.swing = cur.swing || 0; st.drums = S.groove(cur.groove || 'backbeat'); st.chords.style = cur.style || 'block';
            st.bass.bars = S.gen.bass(cur.bass || 'eighths', st);
            note.innerHTML = '<b>' + cur.label + '.</b> ' + cur.note; ksel.set(st.key); tempo.set(st.bpm); slots.draw();
            if (seq.playing) { seq.stop(); seq.start(); }
          }
          load();
        }
      },
      {
        id: 'builder', title: 'Write your own loop',
        intro: '<p>Three rules of thumb, good enough to write with today. <b>Start somewhere stable</b>: a home chord. <b>End on a chord that wants to go back</b> to the start: tension (V) or away (IV). And <b>leave some chords out</b>: three or four are plenty.</p><p>Tap a box, then tap a chord to put it there. When the rules feel easy, break one and listen to what happens.</p>',
        mission: 'Write a loop with at least three different chords that starts at home and ends on an “away” or “tension” chord.',
        tip: 'If a loop feels aimless, look at its last chord. Changing only that one to V often fixes everything.',
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.prog = ['I', 'I', 'I', 'I']; st.bass.bars = S.gen.bass('eighths', st); st.chords.style = 'pulse';
          let sel = 0;
          const degs = () => T.diatonicAll(st.key, st.scale);
          const check = function () {
            const ds = st.prog.map(r => T.parseRoman(r, st.key, st.scale).deg);
            const kinds = new Set(st.prog).size, first = T.FUNCTION[ds[0]], last = T.FUNCTION[ds[3]];
            L.status(kinds + ' different chords · starts ' + (first === 'T' ? 'at home ✓' : 'away from home') + ' · ends on ' + (last === 'T' ? 'home (no pull back)' : (last === 'D' ? 'tension' : 'away') + ' ✓'));
            if (kinds >= 3 && first === 'T' && last !== 'T') L.pass();
          };
          const slots = slotsUI(el, st, function (i) { sel = i; slots.sel = i; slots.draw(); });
          slots.sel = 0; slots.draw();
          const host = W.box(el);
          const build = function () {
            host.innerHTML = '';
            W.pads(host, degs().map((ch, d) => ({ label: ch.roman, sub: ch.name + ' · ' + FN[T.FUNCTION[d]][0], cls: FN[T.FUNCTION[d]][1], onDown() {
              st.prog[sel] = ch.roman; if (!seq.playing) hit(ch, T.voice(ch.pcs, null, 62), { dur: 0.9 });
              sel = (sel + 1) % 4; slots.sel = sel; slots.draw(); check();
            } })), { cols: 7 });
          };
          const seq = S.player(() => st, { ui(i, bar) { if (i === 0) slots.light(bar % 4); }, onstop: () => slots.light(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.seg(row, { options: [{ value: 'major', label: 'Major' }, { value: 'minor', label: 'Minor' }], value: 'major', onChange(v) { st.scale = v; st.key = v === 'minor' ? 9 : 0; st.prog = v === 'minor' ? ['i', 'i', 'i', 'i'] : ['I', 'I', 'I', 'I']; build(); slots.draw(); check(); } });
          W.btn(row, W.ICON.dice + '<span>Surprise me</span>', () => { st.prog = S.gen.prog(st.scale).map(r => r); slots.draw(); check(); }, 'ghost');
          L.studioBtn(row, 'Use these chords', function (s) { s.prog = st.prog.slice(); s.key = st.key; s.scale = st.scale; S.fit(s); });
          build(); check();
        }
      },
      {
        id: 'borrowed', title: 'Borrowed colours',
        intro: '<p>Seven chords can start to feel predictable. So composers smuggle in chords from <b>outside the key</b>. The easiest source is the minor key with the same home note: its <b>iv</b>, <b>♭VI</b> and <b>♭VII</b> drop straight into a major-key song. Another trick is the <em>secondary dominant</em>: a tension chord aimed at a chord other than home.</p><p>Each pair below plays a plain phrase and the same phrase with one spice added.</p>',
        mission: 'Hear all five spiced versions.',
        tip: 'One outside chord per section is plenty. Its power comes from everything around it staying inside the key.',
        heard: [['Radiohead, “Creep”', 'I–III–IV–iv, four chords, two of them outsiders. The minor four at the end is the whole mood.'], ['The Beatles, “Hey Jude”', 'The long singalong ending circles I–♭VII–IV.'], ['Beyoncé, “Love On Top”', 'Four key lifts in a row to finish.']],
        mount(el, L) {
          const info = W.text(el, 'Press “plain” first, then “spiced”, and listen for the moment it turns.');
          const play = function (sp, spiced) {
            let ch = T.prog(spiced && sp.spiced ? sp.spiced : sp.plain, 0, 'major');
            if (sp.lift) ch = ch.concat(T.prog(sp.plain, spiced ? sp.lift : 0, 'major'));
            EW.playProg(ch, { dt: sp.lift ? 0.8 : 1 });
            info.innerHTML = '<b>' + sp.label + (spiced ? ', spiced: ' : ', plain: ') + ch.map(c => c.name).join(' – ') + '.</b> ' + (spiced ? sp.note : '');
            if (spiced) L.collect(sp.id, 5, 'spices heard');
          };
          SPICES.forEach(function (sp) {
            const row = W.row(el, 'mid');
            row.appendChild(h('b', { style: { flex: '1 1 150px' } }, sp.label));
            W.btn(row, W.ICON.play + '<span>Plain</span>', () => play(sp, false), 'ghost');
            W.btn(row, W.ICON.play + '<span>Spiced</span>', () => play(sp, true));
          });
        }
      },
      {
        id: 'ear', title: 'Name that loop',
        intro: '<p>Time to hear chords as <b>numbers</b>. Four chords play in a random key; you say which loop it is. The trick is to follow the <em>bass</em>, which plays the root of each chord, and to listen for where “home” is: the chord everything else seems to lean on.</p>',
        mission: 'Recognise four loops.',
        tip: 'This is the skill behind “working out a song by ear”. Find the home chord first; the rest is counting steps away from it.',
        mount(el, L) { W.quiz(el, { need: 4, cols: 1, make: EW.games.progs.levels[0].make, onPass: L.pass }); }
      }
    ]
  });
})();
