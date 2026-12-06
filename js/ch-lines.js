// Chapter 6: Bass. Chapter 7: Melody. Chapter 8: Form.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const zeros = n => Array(n).fill(0);
  const E = '................';
  // The same one-bar shape under every chord of the song (bass degrees are counted from each chord's root).
  const everyBar = (st, ev) => st.prog.map(() => ev.map(e => e.slice()));
  const onMap = list => { const o = {}; S.TRACKS.forEach(k => { o[k] = list.includes(k) ? 1 : 0; }); return o; };
  const OFF = onMap([]);
  // A read-only piano roll of several bars. o: { h, bars() -> [[[step, degree, length], ...], ...], pos() -> bars played (or null), color(event, bar) }
  const rollView = EW.rollView = function (parent, o) {
    const accent = W.css('--accent');
    return W.canvas(parent, { h: o.h || 130, animate: true, draw(ctx, w, hh) {
      const bars = o.bars(), n = bars.length || 1;
      let lo = 99, hi = -99;
      bars.forEach(b => b.forEach(e => { lo = Math.min(lo, e[1]); hi = Math.max(hi, e[1]); }));
      if (lo > hi) { lo = 0; hi = 7; }
      lo -= 1; hi += 1;
      const bw = w / n, rh = (hh - 8) / (hi - lo + 1);
      for (let b = 0; b < n; b++) { ctx.fillStyle = b % 2 ? 'rgba(255,255,255,.03)' : 'rgba(255,255,255,.07)'; ctx.fillRect(b * bw + 1, 0, bw - 2, hh); }
      bars.forEach((bar, b) => bar.forEach(function (e) {
        ctx.fillStyle = o.color ? o.color(e, b) : accent;
        ctx.fillRect(b * bw + e[0] / 16 * bw + 1, 4 + (hi - e[1]) * rh + 1, Math.max(3, e[2] / 16 * bw - 2), Math.max(3, rh - 2));
      }));
      const p = o.pos ? o.pos() : null;
      if (p != null) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect((p % n) / n * w, 0, 2, hh); }
    } });
  };

  // ---- Chapter 6 ------------------------------------------------------------------------------
  const BASS_TOUR = [
    { id: 'sequencer', label: 'Sequencer', sub: 'Moroder, 1977', style: 'sequencer', patch: 'bass', groove: 'four', bpm: 126, note: 'Sixteen notes to the bar, played by a machine that never tires. Giorgio Moroder built Donna Summer’s “I Feel Love” on a line like this, and electronic dance music followed.' },
    { id: 'octaves', label: 'Disco octaves', sub: 'low, high, low, high', style: 'octaves', patch: 'bass', groove: 'four', bpm: 120, note: 'The root bouncing between two octaves on every eighth note. Disco, Italo and synth-pop: New Order’s “Blue Monday” gallops on octaves.' },
    { id: 'offbeat', label: 'House off-beat', sub: 'between the kicks', style: 'offbeat', patch: 'organ', groove: 'four', bpm: 124, note: 'The bass only speaks between the kicks, so the two never collide and the track bounces. A house music trademark.' },
    { id: 'funk', label: 'Funk', sub: 'gaps and jumps', style: 'funk', patch: 'bass', groove: 'funk', bpm: 108, note: 'Short notes, rests, hops to the octave and the seventh. The silences are part of the line. Daft Punk’s “Around the World” puts a funk bass line like this inside a house track.' },
    { id: 'acid', label: 'Acid', sub: 'the squelch', style: 'acid', patch: 'acid', groove: 'four', bpm: 124, note: 'A Roland TB-303 with its filter squealing. Phuture’s “Acid Tracks” (1987) gave the style its name; Daft Punk’s “Da Funk” brings one in half-way through.' },
    { id: 'reese', label: 'Reese', sub: 'dark and wide', style: 'roots', patch: 'reese', groove: 'dnb', bpm: 172, note: 'Detuned saw waves grinding against each other on long notes. Named after Kevin “Reese” Saunderson, whose 1988 track “Just Want Another Chance” introduced it. Jungle and drum and bass made it their own.' },
    { id: 'sub', label: '808', sub: 'long and very low', style: 'sub', patch: 'sub', groove: 'trap', bpm: 140, note: 'A long, pure, very low note that began life as the TR-808’s kick drum. In trap the 808 is the bass. On small speakers you will barely hear it: every producer of this style has to solve that.' },
    { id: 'reggae', label: 'Reggae', sub: 'heavy and unhurried', style: 'reggae', patch: 'bass', groove: 'onedrop', bpm: 76, swing: 0.12, note: 'Melodic, heavy, with rests where you expect notes. In reggae and dub the bass is the lead instrument.' },
    { id: 'tresillo', label: '3-3-2', sub: 'the tresillo', style: 'tresillo', patch: 'bass', groove: 'dembow', bpm: 98, note: 'The tresillo from the rhythm chapter, moved to the bass. Reggaeton, dancehall, afrobeats and a good half of current pop.' }
  ];

  EW.chapter({
    id: 'bass', world: 'compose', title: 'Bass', tagline: 'The note under everything', icon: '🎸', color: 'lime',
    lessons: [
      {
        id: 'root', title: 'The bass decides the chord',
        intro: '<p>The lowest note you hear tells your ear <b>what the chord is</b>. Keep the same three notes on top, change only the bass, and the harmony changes with it.</p><p>That gives the bass player (or your left hand, or your bass synth) quiet power over the whole song. Most of the time the bass plays the chord’s <em>root</em>, the note the chord is named after. Choosing anything else is a deliberate colour.</p>',
        mission: 'Hear the same C–E–G over five different bass notes.',
        tip: 'Before you change a chord that feels dull, try changing only its bass note. It is the cheapest reharmonisation there is.',
        heard: [['Daft Punk, “Around the World”', 'Ask anyone to sing this track and they sing the bass line. It is the tune.'], ['Queen, “Another One Bites the Dust”', 'One more song everybody knows by its bass.']],
        mount(el, L) {
          const UP = [60, 64, 67];
          const LOW = [[36, 'C', 'C major', 'the plain chord, feet on the ground'], [45, 'A', 'A minor 7th', 'the same notes turn wistful'], [41, 'F', 'F major 7th, suspended', 'wide open and lush'],
            [38, 'D', 'C over D', 'floating: the disco and gospel “sus” chord'], [40, 'E', 'C over E', 'C major again, lighter on its feet'], [44, 'A♭', 'A♭ major 7th, sharp 5th', 'film-noir strange']];
          const name = el.appendChild(h('div.big-read', 'C – E – G on top. Pick a bass note.'));
          const kb = W.keyboard(el, { from: 36, to: 72, labels: 'c', keys: false, sound: false });
          kb.mark(UP, 'on');
          W.pads(el, LOW.map(x => ({ label: 'Bass: ' + x[1], sub: x[3], onDown() {
            A.stopAll(); const t = A.now() + 0.03;
            A.chord(UP, { t, dur: 1.8 }); A.note(x[0], { t, dur: 1.8, patch: 'bass', vel: 0.85 });
            kb.unmark('root'); kb.mark([x[0]], 'root'); name.textContent = x[2]; L.collect(x[1], 5, 'bass notes tried');
          } })), { cols: 3 });
          W.btn(W.row(el, 'mid'), W.ICON.play + '<span>The three notes with no bass</span>', () => { A.stopAll(); A.chord(UP, { dur: 1.6 }); kb.unmark('root'); name.textContent = 'C – E – G, undecided'; }, 'ghost');
        }
      },
      {
        id: 'shape', title: 'Root, fifth, octave',
        intro: '<p>Three notes are always safe under a chord: its <b>root</b>, its <b>fifth</b> and the root again an <b>octave</b> up. They add rhythm and movement without changing the harmony, which is why so many bass lines use nothing else.</p><p>Draw one bar below. The same shape then follows every chord of the loop, because the grid counts from each chord’s own root.</p>',
        mission: 'Write a bar that uses the root, the fifth and the octave.',
        tip: 'Write the bass rhythm first, all on the root. Only then move a few notes to the fifth or the octave. Rhythm matters more than pitch down there.',
        heard: [['New Order, “Blue Monday”', 'A sequenced bass jumping between octaves.'], ['Country, polka, ska and half of rock', 'Root on beat 1, fifth on beat 3. It is called “two-feel” and it has been working for a century.']],
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.bpm = 108; st.mix.chords = 0.5;
          const DEGS = [7, 4, 0], LABELS = ['Octave', '5th', 'Root'];
          let len = 2;
          const slots = EW.progSlots(el, st);
          const check = function (p) {
            const used = p.map(r => r.some(v => v > 0)), n = p.reduce((s, r) => s + r.filter(v => v > 0).length, 0);
            L.status(n + (n === 1 ? ' note · ' : ' notes · ') + (used.every(Boolean) ? 'root, fifth and octave all used ✓' + (n < 4 ? ' · now make it four notes or more' : '') : 'still missing: ' + LABELS.filter((_, i) => !used[i]).join(', ').toLowerCase()));
            if (used.every(Boolean) && n >= 4) L.pass();
          };
          const seq = S.player(() => st, { ui(i, bar) { grid.playhead(i); if (i === 0) slots.light(bar % 4); }, onstop() { grid.playhead(-1); slots.light(-1); } });
          const grid = W.grid(el, { rows: LABELS.map(x => ({ label: x })), steps: 16, roll: true, mono: true, len: () => len, head: 'count',
            onChange(p) { st.bass.bars = everyBar(st, S.fromGrid(p, DEGS)); check(p); },
            onSet(r) { if (!seq.playing) A.note(S.bassNote(S.compile(st), 0, DEGS[r]), { dur: 0.3, patch: 'bass' }); } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.seg(row, { label: 'New notes', options: [{ value: 1, label: 'Short' }, { value: 2, label: 'Medium' }, { value: 4, label: 'Long' }], value: 2, onChange(v) { len = v; } });
          const row2 = W.row(el, 'mid');
          W.btn(row2, 'Roots only', () => grid.set(S.toGrid(S.BASS_STYLES.pulse.make(), DEGS)), 'ghost');
          W.btn(row2, 'Clear', () => grid.clear(), 'ghost');
          L.studioBtn(row2, 'Use this bass line', function (s) { s.bass.bars = everyBar(s, S.fromGrid(grid.pattern, DEGS)); });
          grid.set(S.toGrid(S.BASS_STYLES.pulse.make(), DEGS));
        }
      },
      {
        id: 'lock', title: 'Lock in with the kick',
        intro: '<p>Bass and kick drum live in the same low frequencies. When they hit <b>together</b> they fuse into one big instrument; when they miss each other at random the bottom of the track turns to mud.</p><p>So the first job of a bass line is rhythmic: <b>know where the kick is</b>. Either land on it, or stay deliberately out of its way.</p>',
        mission: 'Put a bass note on every kick, with no more than two notes elsewhere.',
        tip: 'Two options that always work: bass exactly on the kicks (rock, funk, hip-hop), or bass exactly between them (house). What rarely works is “sometimes”.',
        heard: [['Michael Jackson, “Billie Jean”', 'Kick, snare and bass line locked together for the whole track, before any chord appears.'], ['Daft Punk, “Get Lucky”', 'Nathan East’s bass and Omar Hakim’s kick drum land together, which leaves the guitar free to dance on top.'], ['Classic house', 'The opposite choice: the bass waits for the off-beat and the kick has the beat to itself.']],
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.mix.chords = 0.4; st.scale = 'minor'; st.key = 9; st.prog = ['i', 'VI', 'III', 'VII'];
          const kickRow = () => st.drums.kick.split('').map(c => (c === 'x' ? 1 : 0));
          const meter = W.meter(el, { label: 'Kicks that have a bass note', max: 1 });
          const sync = function (p) {
            const b = p[0], k = p[1], ev = [];
            for (let s = 0; s < 16; s++) if (b[s]) { let n = 1; while (n < 3 && s + n < 16 && !b[s + n]) n++; ev.push([s, 0, n]); }
            st.bass.bars = everyBar(st, ev);
            const kicks = k.filter(Boolean).length, hit = k.filter((v, s) => v && b[s]).length, extra = b.filter((v, s) => v && !k[s]).length;
            meter.set(kicks ? hit / kicks : 0, hit === kicks);
            for (let s = 0; s < 16; s++) grid.mark(0, s, 'good', !!(b[s] && k[s]));
            L.status(hit + ' of ' + kicks + ' kicks doubled' + (extra ? ' · ' + extra + ' note' + (extra > 1 ? 's' : '') + ' elsewhere' : ''));
            if (kicks && hit === kicks && extra <= 2) L.pass();
          };
          const seq = S.player(() => st, { ui: i => grid.playhead(i), onstop: () => grid.playhead(-1) });
          const grid = W.grid(el, { rows: [{ label: 'Bass' }, { label: 'Kick' }], steps: 16, head: 'count', pattern: [zeros(16), kickRow()], lock: r => r === 1, onChange: sync,
            onSet() { if (!seq.playing) A.note(S.compile(st).roots[0], { dur: 0.25, patch: 'bass' }); } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          const gseg = W.seg(row, { label: 'Drum beat', options: ['backbeat', 'four', 'boombap', 'funk', 'dembow', 'trap'].map(g => ({ value: g, label: S.GROOVES[g].label })), value: 'backbeat', onChange(g) {
            st.drums = S.groove(g); st.bpm = S.GROOVES[g].bpm; st.swing = S.GROOVES[g].swing; grid.set([zeros(16), kickRow()]);
          } });
          W.btn(W.row(el, 'mid'), 'The house trick: play between the kicks', function () {
            gseg.set('four', true); grid.set([[0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], kickRow()]);
          }, 'ghost');
          W.text(el, 'The kick row is fixed. Tap the bass row; cells turn green where bass and kick land together.');
          sync(grid.pattern);
        }
      },
      {
        id: 'walk', title: 'Walk to the next chord',
        intro: '<p>A bass line can do more than sit on roots: it can <b>lead the ear</b> to the next chord. The trick is the last note of the bar. Play the note <em>one semitone below or above</em> the next root and the chord change feels inevitable.</p><p>Jazz bassists build whole lines this way, one note per beat: root, something from the chord, something else, then an <b>approach note</b>. That is a <em>walking bass</em>.</p>',
        mission: 'Fill all four beats: the root on beat 1, and an approach note on beat 4.',
        tip: 'You do not need to walk all the time. One approach note before an important chord change is enough to make a pop bass line sound written rather than typed.',
        heard: [['Any jazz record with a double bass', 'Four notes to the bar, each one a step on the way to the next chord.'], ['Blues and early rock and roll', 'The same idea as a fixed pattern climbing up the chord and back.']],
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.bpm = 126; st.swing = -0.33; st.prog = ['Imaj7', 'vi7', 'ii7', 'V7']; st.chords.patch = 'epiano'; st.mix.chords = 0.55;
          st.drums = { kick: E, snare: E, hat: 'x...x..xx...x..x', ohat: E, clap: E };
          const ROWS = [[101, '½ above next'], [7, 'Octave'], [4, '5th'], [2, '3rd'], [1, '2nd'], [0, 'Root'], [100, '½ below next']], DEGS = ROWS.map(r => r[0]);
          const slots = EW.progSlots(el, st);
          const sync = function (p) {
            const ev = S.fromGrid(p, DEGS).map(e => [e[0] * 4, e[1], 4]);
            st.bass.bars = everyBar(st, ev);
            const at = b => { const e = ev.find(x => x[0] === b * 4); return e ? e[1] : null; };
            const full = ev.length === 4, root = at(0) === 0, appr = at(3) === 100 || at(3) === 101;
            L.status(ev.length + ' / 4 beats · beat 1 ' + (root ? 'is the root ✓' : 'should be the root') + ' · beat 4 ' + (appr ? 'approaches the next chord ✓' : 'needs an approach note'));
            if (full && root && appr) L.pass();
          };
          const seq = S.player(() => st, { ui(i, bar) { if (i % 4 === 0) grid.playhead(i / 4); if (i === 0) slots.light(bar % 4); }, onstop() { grid.playhead(-1); slots.light(-1); } });
          const grid = W.grid(el, { rows: ROWS.map(r => ({ label: r[1] })), steps: 4, beat: 1, roll: true, mono: true, cls: 'wide-lab', len: () => 1, head: ['Beat 1', 'Beat 2', 'Beat 3', 'Beat 4'], onChange: sync,
            onSet(r) { if (!seq.playing) A.note(S.bassNote(S.compile(st), 0, DEGS[r]), { dur: 0.35, patch: 'bass' }); } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.btn(row, 'Roots only', () => grid.set(ROWS.map(r => (r[0] === 0 ? [1, 1, 1, 1] : zeros(4)))), 'ghost');
          W.btn(row, 'Clear', () => grid.clear(), 'ghost');
          W.text(el, 'The two outer rows aim at the <b>next</b> chord, so they change note every bar. Compare “roots only” with your walking line.');
          grid.set(ROWS.map(r => (r[0] === 0 ? [1, 1, 1, 1] : zeros(4))));
        }
      },
      {
        id: 'styles', title: 'Bass lines of the dance floor',
        intro: '<p>A bass style is three choices at once: a <b>rhythm</b>, a few <b>notes</b>, and a <b>sound</b>. Change any one and the genre changes. Here are nine classics over the same four chords, each with the drum beat it grew up with.</p>',
        mission: 'Listen to five styles for at least a bar each.',
        tip: 'When you borrow a style, borrow all three parts. An acid line played on a soft sine wave is no longer acid.',
        heard: [['Donna Summer, “I Feel Love” (1977)', 'Produced by Giorgio Moroder: a sequenced synth bass with nothing human about its timing. Brian Eno called it the sound of the future.'], ['Phuture, “Acid Tracks” (1987)', 'Twelve minutes of one TB-303 pattern while someone turns the filter.'], ['Daft Punk, “Da Funk” and “Around the World”', 'One acid line, one funk line: the two poles of the “Homework” album.']],
        mount(el, L) {
          const st = S.blank(); st.mute.lead = 1; st.scale = 'minor'; st.key = 9; st.prog = ['i', 'VI', 'III', 'VII']; st.mix.chords = 0.4; st.chords.patch = 'pad';
          let cur = null;
          const info = W.text(el, 'Pick a style to start the band.');
          const slots = EW.progSlots(el, st);
          const seq = S.player(() => st, { ui(i, bar) { if (i === 0) { slots.light(bar % 4); if (bar >= 1 && cur) L.collect(cur.id, 5, 'styles heard'); } }, onstop: () => slots.light(-1) });
          const pads = W.pads(el, BASS_TOUR.map((x, k) => ({ label: x.label, sub: x.sub, onDown() {
            cur = x; st.bpm = x.bpm; st.swing = x.swing || 0; st.drums = S.groove(x.groove); st.bass.patch = x.patch; st.bass.bars = S.gen.bass(x.style, st);
            info.innerHTML = '<b>' + x.label + '.</b> ' + x.note; pads.active(k);
            if (seq.playing) seq.stop();
            seq.start();
          } })), { cols: 3 });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          L.studioBtn(row, 'Use this bass', function (s) { if (!cur) return; s.bass.patch = cur.patch; s.bass.bars = S.gen.bass(cur.style, s); });
        }
      }
    ]
  });

  // ---- Chapter 7 ------------------------------------------------------------------------------
  const MOTIFS = [
    { id: 'fifth', label: 'Beethoven’s Fifth', scale: 'minor', key: 0, ev: [[2, 4, 2], [4, 4, 2], [6, 4, 2], [8, 2, 8]], note: 'Short, short, short, long. Beethoven’s own second bar is “Step down”.' },
    { id: 'rise', label: 'Up and back', scale: 'major', key: 0, ev: [[0, 0, 2], [2, 1, 2], [4, 2, 4], [8, 4, 2], [10, 2, 6]], note: 'A little climb and a fall.' },
    { id: 'bounce', label: 'Bounce', scale: 'dorian', key: 2, ev: [[0, 0, 3], [3, 2, 3], [6, 4, 2], [8, 3, 2], [10, 2, 2], [12, 0, 4]], note: 'A syncopated riff in the Dorian mode.' }
  ];
  const TRICKS = {
    same: ['Repeat', ev => ev], down: ['Step down', ev => ev.map(e => [e[0], e[1] - 1, e[2]])], up: ['Step up', ev => ev.map(e => [e[0], e[1] + 1, e[2]])],
    flip: ['Upside down', ev => ev.map(e => [e[0], 2 * ev[0][1] - e[1], e[2]])], back: ['Backwards', ev => ev.map((e, i) => [e[0], ev[ev.length - 1 - i][1], e[2]])]
  };
  // [[degree, beats], ...] -> bars of [step, degree, length]
  const tuneBars = function (notes) {
    const bars = []; let s = 0;
    notes.forEach(function (e) {
      const n = Math.round(e[1] * 4), b = Math.floor(s / 16);
      while (bars.length <= b) bars.push([]);
      if (e[0] != null) bars[b].push([s % 16, e[0], Math.max(1, n)]);
      s += n;
    });
    return bars;
  };

  EW.chapter({
    id: 'melody', world: 'compose', title: 'Melody', tagline: 'The part people hum', icon: '🎤', color: 'pink',
    lessons: [
      {
        id: 'tones', title: 'Chord notes and passing notes',
        intro: '<p>Why do some notes sound right over a chord and others sound like mistakes? The safest notes are the <b>notes of the chord itself</b>. Everything else in the scale is a <em>passing note</em>: fine on the way from one chord note to another, uneasy if you sit on it.</p><p>So a good melody is not “only chord notes” (dull) or “any notes” (random). It puts <b>chord notes on the strong beats</b> and uses the others to travel between them.</p>',
        mission: 'Write a bar where every note that starts on a beat is a chord note, with at least two passing notes in between.',
        tip: 'When a melody note sounds wrong, do not delete it: move it off the beat, or shorten it. A clash that passes quickly is flavour.',
        heard: [['Beethoven, “Ode to Joy”', 'Nearly all steps, and the notes on the beats spell out the chord underneath.'], ['Daft Punk, “Veridis Quo”', 'A slow lead that mostly walks through the notes of each chord, one after another, like a baroque keyboard piece.']],
        mount(el, L) {
          const st = S.blank(); st.bpm = 92; st.prog = ['I']; st.bass.bars = [S.BASS_STYLES.pulse.make()]; st.lead.bars = [[]]; st.mix.chords = 0.5;
          const DEGS = S.LEAD_DEGS;
          let len = 2;
          const midi = d => S.leadNote(S.compile(st), st, d), tone = d => S.compile(st).chords[0].pcs.includes(T.pc(midi(d)));
          const check = function (p) {
            const ev = S.fromGrid(p, DEGS); st.lead.bars = [ev];
            const on = ev.filter(e => e[0] % 4 === 0), good = on.filter(e => tone(e[1])).length, pass = ev.filter(e => e[0] % 4 !== 0 && !tone(e[1])).length;
            L.status(good + ' of ' + on.length + ' on-beat notes are chord notes · ' + pass + ' passing note' + (pass === 1 ? '' : 's') + ' between beats');
            if (on.length >= 3 && good === on.length && pass >= 2) L.pass();
          };
          const seq = S.player(() => st, { ui: i => grid.playhead(i), onstop: () => grid.playhead(-1) });
          const chordSeg = W.seg(el, { label: 'Chord under the melody', options: ['I', 'IV', 'V', 'vi'], value: 'I', onChange(v) { st.prog = [v]; paint(); check(grid.pattern); } });
          const grid = W.grid(el, { rows: DEGS.map(() => ({ label: '' })), steps: 16, roll: true, mono: true, len: () => len, head: 'count', onChange: check,
            onSet(r) { if (!seq.playing) A.note(midi(DEGS[r]), { dur: 0.3, patch: st.lead.patch }); } });
          const labs = grid.el.querySelectorAll('.g-lab');
          function paint() {
            DEGS.forEach(function (d, r) {
              const t = tone(d); labs[r].textContent = T.name(midi(d)) + (t ? ' ●' : '');
              grid.cells[r].forEach(k => { k.classList.toggle('c-tone', t); k.classList.toggle('c-pass', !t); });
            });
          }
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.seg(row, { label: 'New notes', options: [{ value: 1, label: 'Short' }, { value: 2, label: 'Medium' }, { value: 4, label: 'Long' }], value: 2, onChange(v) { len = v; } });
          W.btn(row, 'Clear', () => grid.clear(), 'ghost');
          W.text(el, 'Rows marked ● are the notes of the chord: they turn <b style="color:var(--mint)">green</b>. The others turn <b style="color:var(--amber)">amber</b>. Columns 1, 2, 3 and 4 are the beats.');
          paint(); check(grid.pattern); void chordSeg;
        }
      },
      {
        id: 'contour', title: 'Shape: steps, leaps and one summit',
        intro: '<p>Forget the note names for a moment and look at a melody’s <b>shape</b>. Tunes that people remember tend to share three habits. They move mostly by <b>step</b>, to the next-door note. They take an occasional <b>leap</b> for drama. And they have <b>one highest note</b>, reached once: the summit of the phrase.</p><p>Draw eight notes, one per column, and see how yours measures up.</p>',
        mission: 'Draw eight notes with at least four steps, at least one leap, and a highest note that appears only once.',
        tip: 'After a big leap, turn round and walk back by step. Singers have done this for centuries because it is what a voice finds comfortable.',
        heard: [['“Over the Rainbow”', 'Opens with a leap of a whole octave on “Some-where”, then comes back down by step.'], ['“Twinkle, Twinkle, Little Star”', 'One leap of a fifth at the start, then a walk all the way home.']],
        mount(el, L) {
          const DEGS = [7, 6, 5, 4, 3, 2, 1, 0];
          let ln = [];
          const line = p => Array.from({ length: 8 }, (_, c) => { const r = p.findIndex(row => row[c]); return r < 0 ? null : DEGS[r]; });
          const check = function (p) {
            ln = line(p);
            const ns = ln.filter(x => x != null);
            if (ns.length < 8) { L.status(ns.length + ' / 8 notes drawn'); return; }
            let steps = 0, leaps = 0;
            for (let i = 1; i < 8; i++) { if (Math.abs(ln[i] - ln[i - 1]) <= 1) steps++; else leaps++; }
            const top = Math.max.apply(null, ns), tops = ns.filter(x => x === top).length;
            L.status(steps + ' step' + (steps === 1 ? '' : 's') + ' · ' + leaps + ' leap' + (leaps === 1 ? '' : 's') + ' · the highest note appears ' + (tops === 1 ? 'once ✓' : tops + ' times'));
            if (steps >= 4 && leaps >= 1 && tops === 1) L.pass();
          };
          const seq = A.seq({ bpm: 104, steps: 8, div: 2,
            step(i, t, dur) { if (i === 0) A.chord([48, 55, 64], { t, dur: dur * 7.6, patch: 'pad', vel: 0.5 }); if (ln[i] != null) A.note(T.deg(60, 'major', ln[i]), { t, dur: dur * 0.9 }); },
            ui: i => grid.playhead(i), onstop: () => grid.playhead(-1) });
          const grid = W.grid(el, { rows: DEGS.map(d => ({ label: T.nameOct(T.deg(60, 'major', d)) })), steps: 8, beat: 2, roll: true, mono: true, len: () => 1, head: ['1', '&', '2', '&', '3', '&', '4', '&'], onChange: check,
            onSet(r) { if (!seq.playing) A.note(T.deg(60, 'major', DEGS[r]), { dur: 0.3 }); } });
          const shape = list => grid.set(DEGS.map(d => list.map(x => (x === d ? 1 : 0))));
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.btn(row, 'Staircase', () => shape([0, 1, 2, 3, 4, 5, 6, 7]), 'ghost');
          W.btn(row, 'Zigzag', () => shape([0, 6, 1, 7, 2, 6, 0, 5]), 'ghost');
          W.btn(row, 'Flat', () => shape([2, 2, 2, 3, 2, 2, 2, 2]), 'ghost');
          W.btn(row, 'Clear', () => grid.clear(), 'ghost');
          W.text(el, 'The three examples each break one habit: all steps and no drama, all leaps and no line, or no shape at all. Listen to them, then fix one.');
          check(grid.pattern);
        }
      },
      {
        id: 'motif', title: 'A small idea, repeated and changed',
        intro: '<p>Melodies are built from <b>motifs</b>: tiny ideas of three to six notes with a recognisable rhythm. The craft lies in what happens next. <em>Repeat</em> it and the ear learns it. <em>Move it</em> up or down a step and it becomes a journey. Turn it <em>upside down</em> or play it <em>backwards</em> and it is new but still related.</p><p>Too much repetition bores; too much change confuses. Bar 1 below is the motif. Decide what bars 2, 3 and 4 do with it.</p>',
        mission: 'Give bars 2, 3 and 4 three different tricks, and listen to the whole phrase.',
        tip: 'A reliable four-bar recipe: idea, idea again, idea changed, something new that lands home. Listeners need to hear a thing twice before they notice it changing.',
        heard: [['Beethoven, Symphony No. 5', 'Four notes. The first movement plays that rhythm hundreds of times and never runs out of things to do with it.'], ['Daft Punk, “Around the World”', 'One three-word phrase, sung 144 times on the album version. The motif stays put and the arrangement moves round it.'], ['Daft Punk, “Harder, Better, Faster, Stronger”', 'The same few words, re-ordered and chopped into new rhythms as the track goes on.']],
        mount(el, L) {
          const st = S.blank(); st.mute.chords = 1; st.bpm = 108;
          let m = MOTIFS[0], pos = null;
          const pick = ['same', 'same', 'same'];
          const info = W.text(el, '');
          const build = function () {
            st.scale = m.scale; st.key = m.key; st.prog = (m.scale === 'major' ? 'I I I I' : 'i i i i').split(' ');
            st.bass.bars = S.gen.bass('pulse', st);
            st.lead.bars = [m.ev].concat(pick.map(k => TRICKS[k][1](m.ev))).map(b => b.map(e => e.slice()));
            const kinds = new Set(pick).size;
            info.innerHTML = '<b>' + m.label + '.</b> ' + m.note;
            L.status(kinds + ' different trick' + (kinds === 1 ? '' : 's') + ' in use');
          };
          W.seg(el, { label: 'Motif (bar 1)', options: MOTIFS.map(x => ({ value: x.id, label: x.label })), value: m.id, onChange(v) { m = MOTIFS.find(x => x.id === v); build(); } });
          rollView(el, { h: 140, bars: () => st.lead.bars, pos: () => pos });
          const opts = Object.keys(TRICKS).map(k => ({ value: k, label: TRICKS[k][0] }));
          [0, 1, 2].forEach(i => W.seg(el, { label: 'Bar ' + (i + 2), options: opts, value: 'same', onChange(v) { pick[i] = v; build(); } }));
          const seq = S.player(() => st, { ui(i, bar) { pos = bar % 4 + i / 16; if (i === 0 && bar >= 4 && new Set(pick).size === 3) L.pass(); }, onstop() { pos = null; } });
          W.play(W.row(el, 'mid'), seq);
          build();
        }
      },
      {
        id: 'phrases', title: 'Question and answer',
        intro: '<p>Melodies breathe in <b>phrases</b>, usually two or four bars long, and phrases come in pairs. The first ends <em>away from home</em>: it sounds unfinished, like a question. The second starts the same way but ends <b>on the home note</b>: the answer.</p><p>“Ode to Joy” is the textbook case. Its two opening phrases are identical except for their last three notes. Choose where each phrase lands, and listen to what that does.</p>',
        mission: 'Make the first phrase end away from home and the second end on home, then listen to both.',
        tip: 'If your chorus feels as if it never arrives, check its last note. Ending on the home note, on a strong beat, is the melodic full stop.',
        heard: [['Beethoven, “Ode to Joy”', 'First phrase ends on D, hanging. Second phrase ends on C, home.'], ['Verse and chorus in most songs', 'The same idea one size up: the verse asks, the chorus answers.']],
        mount(el, L) {
          const HEAD = [[2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1]];
          const phrase = x => HEAD.concat([[x + 1, 1.5], [x, 0.5], [x, 2]]), chordFor = x => (x === 1 || x === 4 ? 'V' : 'I');
          const ENDS = [{ value: 0, label: 'C (home)' }, { value: 1, label: 'D' }, { value: 2, label: 'E' }, { value: 4, label: 'G' }];
          const st = S.blank(); st.mute.drums = 1; st.bpm = 116; st.chords.style = 'pulse'; st.mix.chords = 0.45; st.lead.patch = 'keys'; st.mix.lead = 0.9;
          let q = 0, a = 0, pos = null, bar0 = 0;
          const ok = () => q !== 0 && a === 0;
          const build = function () {
            st.prog = ['I', 'V', 'I', chordFor(q), 'I', 'V', 'I', chordFor(a)];
            st.lead.bars = tuneBars(phrase(q).concat(phrase(a))); st.bass.bars = S.gen.bass('roots', st);
            L.status((q !== 0 ? 'The first phrase stays open ✓' : 'The first phrase already lands home, so there is nothing left to answer') + ' · ' + (a === 0 ? 'the second lands home ✓' : 'the second is left hanging'));
          };
          rollView(el, { h: 140, bars: () => st.lead.bars, pos: () => pos, color: (e, b) => (b === 3 || b === 7 ? W.css('--amber') : W.css('--accent')) });
          W.seg(el, { label: 'First phrase ends on', options: ENDS, value: 0, onChange(v) { q = v; build(); } });
          W.seg(el, { label: 'Second phrase ends on', options: ENDS, value: 0, onChange(v) { a = v; build(); } });
          const seq = S.player(() => st, {
            before(i, t, dur, bar) { bar0 = bar; }, on: () => (bar0 >= 8 ? OFF : null),
            ui(i, bar) { if (bar >= 8) { seq.stop(); if (ok()) L.pass(); return; } pos = bar + i / 16; }, onstop() { pos = null; } });
          W.play(W.row(el, 'mid'), seq, { label: 'Play both phrases' });
          W.text(el, 'The amber notes are the two endings. Everything else is identical.');
          build();
        }
      },
      {
        id: 'hook', title: 'The hook machine',
        intro: '<p>Everything in this chapter fits in a recipe a machine can follow: a <b>rhythm that repeats</b>, <b>chord notes on the strong beats</b>, <b>mostly steps</b>, and a <b>last note that comes home</b>. The dice below write melodies by exactly those rules.</p><p>Most of what comes out is passable and forgettable. Now and then one sticks. Composing often works the same way: produce many, keep few.</p>',
        mission: 'Roll at least three hooks, then keep the one you like best.',
        tip: 'Sing the hook back without the app. If you cannot remember it after two listens, neither will anyone else. Roll again.',
        heard: [['Eurythmics, “Sweet Dreams”', 'A two-bar synth riff, repeated for nearly the whole song.'], ['Daft Punk, “Da Funk”', 'One short riff carries nearly the whole track. What changes is everything round it: layers arrive, the drums drop out and return.']],
        mount(el, L) {
          const LOOPS = [['Bright', 'I V vi IV', 'major', 0], ['Wistful', 'vi IV I V', 'major', 0], ['Minor', 'i VI III VII', 'minor', 9], ['Dorian vamp', 'i7 IV i7 IV', 'dorian', 2]];
          const MINT = W.css('--mint'), AMBER = W.css('--amber');
          const st = S.demo(); st.bpm = 108; st.mix.lead = 0.8;
          let rolls = 0, stepw = 0.7, rep = 0.7, pos = null;
          const roll = function () { st.lead.bars = S.gen.lead(st, { steps: stepw, repeat: rep }); rolls++; L.status(rolls + ' hook' + (rolls === 1 ? '' : 's') + ' rolled'); };
          W.seg(el, { label: 'Chords', options: LOOPS.map((x, i) => ({ value: i, label: x[0] })), value: 0, onChange(i) {
            const x = LOOPS[i]; st.prog = x[1].split(' '); st.scale = x[2]; st.key = x[3]; st.bass.bars = S.gen.bass('eighths', st); roll();
          } });
          rollView(el, { h: 150, bars: () => st.lead.bars, pos: () => pos, color(e, b) { const c = S.compile(st); return c.chords[b % c.chords.length].pcs.includes(T.pc(S.leadNote(c, st, e[1]))) ? MINT : AMBER; } });
          const seq = S.player(() => st, { ui(i, bar) { pos = bar % st.prog.length + i / 16; }, onstop() { pos = null; } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.btn(row, W.ICON.dice + '<span>Roll a hook</span>', () => { roll(); if (!seq.playing) seq.start(); });
          L.studioBtn(row, 'Keep this hook', function (s) {
            s.prog = st.prog.slice(); s.key = st.key; s.scale = st.scale; s.lead.bars = st.lead.bars.map(b => b.map(e => e.slice())); s.lead.patch = st.lead.patch; S.fit(s);
            if (rolls >= 3) L.pass();
          });
          const cols = W.box(el, 'cols');
          W.slider(cols, { label: 'Leaps ↔ steps', min: 0, max: 1, step: 0.05, value: stepw, fmt: v => (v < 0.35 ? 'jumpy' : v > 0.75 ? 'smooth' : 'mixed'), onInput(v) { stepw = v; } });
          W.slider(cols, { label: 'Repetition', min: 0, max: 1, step: 0.05, value: rep, fmt: v => (v < 0.35 ? 'restless' : v > 0.75 ? 'insistent' : 'balanced'), onInput(v) { rep = v; } });
          W.seg(el, { label: 'Sound', options: ['lead', 'pluck', 'bell', 'keys', 'supersaw'].map(p => ({ value: p, label: p.charAt(0).toUpperCase() + p.slice(1) })), value: 'lead', onChange(v) { st.lead.patch = v; } });
          W.text(el, 'Green notes belong to the chord under them; amber notes are passing through.');
        }
      }
    ]
  });

  // ---- Chapter 8 ------------------------------------------------------------------------------
  const PARTS = {
    intro: { label: 'Intro', sub: 'set the scene', on: onMap(['chords']), e: 20 },
    verse: { label: 'Verse', sub: 'tell the story', on: onMap(['drums', 'bass', 'chords']), e: 55 },
    chorus: { label: 'Chorus', sub: 'the hook, the drop', on: onMap(['drums', 'bass', 'chords', 'lead']), e: 100 },
    bridge: { label: 'Bridge', sub: 'a change of air', on: onMap(['chords', 'lead']), e: 35 },
    outro: { label: 'Outro', sub: 'say goodbye', on: onMap(['drums', 'bass']), e: 25 }
  };

  EW.chapter({
    id: 'form', world: 'compose', title: 'Form', tagline: 'From an eight-bar loop to a whole track', icon: '🏗️', color: 'coral',
    lessons: [
      {
        id: 'sections', title: 'Sections',
        intro: '<p>A loop is not yet a song. A song is a <b>journey through sections</b>, each with a job. The <em>intro</em> sets the scene. The <em>verse</em> tells the story at medium energy. The <em>chorus</em> is the summit, the part people wait for (in dance music: the <em>drop</em>). The <em>bridge</em> or <em>breakdown</em> offers a change of air so the last chorus feels fresh. The <em>outro</em> lets everyone leave.</p><p>What makes it work is <b>contrast</b>: a chorus only sounds big next to something smaller.</p>',
        mission: 'Build a song of at least five parts: intro first, a verse, two choruses, outro last. Then play it through.',
        tip: 'Sketch the energy curve on paper before arranging anything: where is the summit, and what comes just before it? The quietest moment usually sits right before the loudest.',
        heard: [['Daft Punk, “Get Lucky”', 'Verse, pre-chorus and chorus all sit on the same four chords. The sections differ by melody and by which instruments play.'], ['Almost any pop single', 'Verse, chorus, verse, chorus, bridge, chorus. The plan is so common that breaking it is a statement.']],
        mount(el, L) {
          const st = S.demo(); st.bpm = 124; st.prog = ['I', 'IV']; st.bass.bars = S.gen.bass('eighths', st); st.lead.bars = S.gen.lead(st); st.chords.style = 'pulse';
          let song = ['verse', 'chorus'], now = -1, bar0 = 0;
          const tl = el.appendChild(h('div.timeline'));
          const valid = () => song.length >= 5 && song[0] === 'intro' && song[song.length - 1] === 'outro' && song.filter(x => x === 'chorus').length >= 2 && song.includes('verse');
          const draw = function () {
            tl.innerHTML = '';
            song.forEach(function (id, i) {
              const b = h('div.tl-block' + (i === now ? '.now' : ''), { title: 'Tap to remove', onclick() { if (seq.playing) return; song.splice(i, 1); sync(); } }, PARTS[id].label, h('small', PARTS[id].sub), h('i'));
              b.style.setProperty('--e', PARTS[id].e + '%'); tl.appendChild(b);
            });
            if (!song.length) tl.appendChild(h('p.note', 'Empty. Add parts with the buttons below.'));
          };
          const sync = function () {
            st.arr = song.map(id => ({ name: PARTS[id].label, on: PARTS[id].on }));
            draw();
            const mark = ok => (ok ? '✓' : '✗');
            L.status(song.length + ' parts · intro first ' + mark(song[0] === 'intro') + ' · a verse ' + mark(song.includes('verse')) + ' · two choruses ' + mark(song.filter(x => x === 'chorus').length >= 2) + ' · outro last ' + mark(song.length > 1 && song[song.length - 1] === 'outro'));
          };
          const seq = S.player(() => st, { song: () => true,
            before(i, t, dur, bar) { bar0 = bar; }, on: () => (bar0 >= song.length * 2 ? OFF : null),
            ui(i, bar) { if (i) return; const k = Math.floor(bar / 2); if (k >= song.length) { seq.stop(); if (valid()) L.pass(); return; } now = k; draw(); },
            onstop() { now = -1; draw(); } });
          const add = W.row(el, 'mid');
          Object.keys(PARTS).forEach(id => W.btn(add, '+ ' + PARTS[id].label, () => { if (song.length < 10 && !seq.playing) { song.push(id); sync(); } }, 'ghost'));
          const row = W.row(el, 'mid');
          W.play(row, seq, { label: 'Play the song' });
          W.btn(row, 'Start over', () => { if (!seq.playing) { song = []; sync(); } }, 'ghost');
          L.studioBtn(row, 'Use this structure', function (s) { s.arr = st.arr.map(x => ({ name: x.name, on: Object.assign({}, x.on) })); });
          W.text(el, 'Each part lasts two bars here so you can hear the whole shape in half a minute. The shaded area is its energy. Tap a part to remove it.');
          sync();
        }
      },
      {
        id: 'layers', title: 'Arrange by adding and taking away',
        intro: '<p>In loop-based music the sections are often made from <b>the same material</b>: what changes is <b>which layers are playing</b>. Start with one element, add a second, then a third. Take the drums away for four bars and bring them back. Each entry and each exit is an event the listener feels.</p><p>The grid has four layers and eight bars. Switch cells on and off to shape the energy.</p>',
        mission: 'Build eight bars that do not start with everything, reach the full band at some point, and change at least four times.',
        tip: 'Taking something away is as strong as adding something. If your track feels stuck, mute a part for eight bars instead of writing a new one.',
        heard: [['Daft Punk, “Around the World”', 'Michel Gondry’s video shows the arrangement: robots are the voice, athletes the bass, skeletons the guitar, mummies the drum machine, swimmers the synth. Watch which group moves and you see which layer is playing.'], ['Ravel, “Boléro”', 'One tune for a quarter of an hour. Only the layers grow.']],
        mount(el, L) {
          const st = S.demo(); st.bpm = 122; st.drums = S.groove('four'); st.chords.style = 'offbeat'; st.bass.bars = S.gen.bass('octaves', st);
          const ROWS = ['lead', 'chords', 'bass', 'drums'];
          let cur = 0;
          const check = function (p) {
            const col = c => ROWS.map((_, r) => (p[r][c] ? 1 : 0)).join('');
            let changes = 0, full = false;
            for (let c = 0; c < 8; c++) { if (c && col(c) !== col(c - 1)) changes++; if (col(c) === '1111') full = true; }
            const first = col(0) === '1111';
            L.status(changes + ' change' + (changes === 1 ? '' : 's') + ' · ' + (first ? 'starts with everything ✗' : 'room to grow ✓') + ' · ' + (full ? 'full band reached ✓' : 'never the full band yet'));
            if (changes >= 4 && !first && full) L.pass();
          };
          const grid = W.grid(el, { rows: ['Lead', 'Chords', 'Bass', 'Drums'].map(x => ({ label: x })), steps: 8, beat: 4, head: ['1', '2', '3', '4', '5', '6', '7', '8'],
            pattern: [zeros(8), [1, 1, 1, 1, 1, 1, 1, 1], zeros(8), zeros(8)], onChange: check });
          const seq = S.player(() => st, {
            before(i, t, dur, bar) { cur = bar % 8; },
            on() { const p = grid.pattern, o = {}; ROWS.forEach((k, r) => { o[k] = p[r][cur] ? 1 : 0; }); return o; },
            ui(i, bar) { if (i === 0) grid.playhead(bar % 8); }, onstop: () => grid.playhead(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.btn(row, 'Everything, all the time', () => grid.set(ROWS.map(() => [1, 1, 1, 1, 1, 1, 1, 1])), 'ghost');
          W.btn(row, 'Clear', () => grid.clear(), 'ghost');
          W.text(el, 'Each column is one bar. “Everything, all the time” is how a first draft usually sounds: listen to how flat it feels, then carve.');
          check(grid.pattern);
        }
      },
      {
        id: 'tension', title: 'Build, drop, release',
        intro: '<p>Dance music has turned the join between two sections into an art. The <b>build-up</b> piles on tension with a handful of standard tools: take the <em>kick and bass away</em> so the floor loses its footing; a <em>snare roll</em> that doubles in speed; a <em>riser</em> of noise climbing in pitch; a <em>filter</em> that slowly opens; and one beat of <em>silence</em> before the hit.</p><p>Then the <b>drop</b>: everything returns at once, on beat 1.</p>',
        mission: 'Switch on at least three build-up tools and ride the build into the drop.',
        tip: 'A drop is only as big as the hole before it. Remove the low end during the build and the same kick drum sounds twice the size when it comes back.',
        heard: [['Daft Punk, “One More Time”', 'In the middle the drums vanish for a long stretch, leaving voice and chords. When the kick returns the room goes up.'], ['deadmau5, “Strobe”', 'A build measured in minutes: the beat takes its time to arrive.'], ['Almost any festival track', 'Snare roll, riser, a beat of silence, drop. The tools on this page, in that order.']],
        mount(el, L) {
          const FULL = S.groove('four'), ROLL = ['x...x...x...x...', 'x.x.x.x.x.x.x.x.', 'xxxxxxxxxxxxxxxx', 'xxxxxxxxxxxxxxxx'];
          const st = S.blank(); st.bpm = 126; st.scale = 'minor'; st.key = 9; st.prog = ['i', 'VI', 'III', 'VII']; st.chords.style = 'eighths'; st.chords.patch = 'pluck'; st.mix.chords = 0.65;
          st.bass.bars = S.gen.bass('offbeat', st); st.lead.bars = S.gen.lead(st); st.lead.patch = 'supersaw'; st.mix.lead = 0.6;
          const tools = { low: false, roll: false, riser: false, filter: false, gap: false };
          let flt = null, phase = 0, step = 0;
          const count = () => Object.keys(tools).filter(k => tools[k]).length;
          const riser = function (t, len) {
            const ctx = A.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = A.noise(ctx); s.loop = true; f.type = 'bandpass'; f.Q.value = 1.6;
            f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(9000, t + len);
            g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + len); g.gain.setTargetAtTime(0, t + len, 0.01);
            s.connect(f); f.connect(g); g.connect(A.out); s.start(t); s.stop(t + len + 0.1);
          };
          const tl = el.appendChild(h('div.timeline'));
          const blocks = ['Build', 'Build', 'Build', 'Build', 'DROP', 'Drop', 'Drop', 'Drop'].map(function (name, i) {
            const b = tl.appendChild(h('div.tl-block', name, h('small', 'bar ' + (i + 1)), h('i')));
            b.style.setProperty('--e', [25, 40, 60, 85, 100, 100, 100, 100][i] + '%'); return b;
          });
          const seq = S.player(() => st, {
            dest() { flt = A.ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 18000; flt.Q.value = 1.2; flt.connect(A.out); return flt; },
            before(i, t, dur, bar) {
              phase = bar % 8; step = i;
              if (i) return;
              st.drums = phase < 4 ? { kick: tools.low ? E : FULL.kick, snare: tools.roll ? ROLL[phase] : E, hat: FULL.hat, ohat: tools.low ? E : FULL.ohat, clap: tools.roll ? E : FULL.clap } : FULL;
              if (phase === 0) {
                if (tools.riser) riser(t, dur * (tools.gap ? 60 : 64));
                flt.frequency.cancelScheduledValues(t);
                if (tools.filter) { flt.frequency.setValueAtTime(220, t); flt.frequency.exponentialRampToValueAtTime(14000, t + dur * 64); } else flt.frequency.setValueAtTime(18000, t);
              }
              if (phase === 4) { flt.frequency.cancelScheduledValues(t); flt.frequency.setValueAtTime(18000, t); A.drum('crash', { t }); }
            },
            on() {
              if (phase >= 4) return null;
              if (tools.gap && phase === 3 && step >= 12) return OFF;
              return { lead: 0, bass: tools.low ? 0 : 1 };
            },
            ui(i, bar) { if (i) return; const p = bar % 8; blocks.forEach((b, k) => b.classList.toggle('now', k === p)); if (p === 4 && count() >= 3) L.pass(); },
            onstop() { blocks.forEach(b => b.classList.remove('now')); }
          });
          const cols = W.box(el, 'cols');
          [['low', 'Take out the kick and the bass'], ['roll', 'Snare roll that speeds up'], ['riser', 'Rising noise'], ['filter', 'Filter that opens slowly'], ['gap', 'One beat of silence before the drop']].forEach(function (x) {
            W.toggle(cols, { label: x[1], value: false, onChange(v) { tools[x[0]] = v; L.status(count() + ' tool' + (count() === 1 ? '' : 's') + ' on'); } });
          });
          W.play(W.row(el, 'mid'), seq, { label: 'Play build and drop' });
          W.text(el, 'Four bars of build, four bars of drop, round and round. Changes take effect at the start of the next build. Try it once with no tools at all: the “drop” is then just the next bar.');
        }
      }
    ]
  });
})();
