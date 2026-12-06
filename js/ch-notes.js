// Chapter 2: Notes and scales. Chapter 3: Intervals.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;

  // Tunes old enough to belong to everyone, as [scale degree (0 = home note), length in beats]; null is a rest.
  EW.TUNES = {
    ode: { name: 'Ode to Joy (Beethoven)', notes: [[2, 1], [2, 1], [3, 1], [4, 1], [4, 1], [3, 1], [2, 1], [1, 1], [0, 1], [0, 1], [1, 1], [2, 1], [2, 1.5], [1, 0.5], [1, 2]] },
    twinkle: { name: 'Twinkle, Twinkle', notes: [[0, 1], [0, 1], [4, 1], [4, 1], [5, 1], [5, 1], [4, 2], [3, 1], [3, 1], [2, 1], [2, 1], [1, 1], [1, 1], [0, 2]] },
    frere: { name: 'Frère Jacques', notes: [[0, 1], [1, 1], [2, 1], [0, 1], [0, 1], [1, 1], [2, 1], [0, 1], [2, 1], [3, 1], [4, 2], [2, 1], [3, 1], [4, 2]] },
    fifth: { name: 'Beethoven’s Fifth', notes: [[null, 0.5], [4, 0.5], [4, 0.5], [4, 0.5], [2, 2.5], [null, 0.5], [3, 0.5], [3, 0.5], [3, 0.5], [1, 2.5]] },
    grace: { name: 'Amazing Grace', notes: [[-3, 1], [0, 2], [2, 0.5], [0, 0.5], [2, 2], [1, 1], [0, 2], [-2, 1], [-3, 2], [-3, 1], [0, 2], [2, 0.5], [0, 0.5], [2, 2], [1, 1], [4, 3]] }
  };
  // Play a tune. pitch(degree) -> MIDI note. Returns the time it ends.
  EW.playTune = function (tune, pitch, beat, o) {
    let t = A.now() + 0.06;
    tune.forEach(function (e) { if (e[0] != null) A.note(pitch(e[0]), Object.assign({ t, dur: e[1] * beat * 0.92 }, o)); t += e[1] * beat; });
    return t;
  };
  const run = function (notes, dt, o) { const t = A.now() + 0.05; notes.forEach((n, i) => A.note(n, Object.assign({ t: t + i * dt, dur: dt * 0.92 }, o))); };
  const names = (pc, id) => T.scale(pc, id).map(p => T.name(p, T.useFlats(pc, id))).join(' ');

  EW.chapter({
    id: 'notes', world: 'compose', title: 'Notes and scales', tagline: 'Twelve notes, many moods', icon: '🎹', color: 'amber',
    lessons: [
      {
        id: 'twelve', title: 'Twelve notes',
        intro: '<p>Western music uses just <b>twelve notes</b>, then repeats them higher and lower. From one note to its nearest neighbour is a <em>semitone</em>; two semitones make a <em>whole tone</em>.</p><p>Seven notes have letter names, A to G: the white keys. The five black keys borrow a neighbour’s name: the key between C and D is <b>C♯</b> (“C sharp”) or <b>D♭</b> (“D flat”), same key, two names. Twelve steps up you meet the same note again, an <em>octave</em> higher, vibrating exactly twice as fast.</p>',
        mission: 'Play all twelve different notes.',
        tip: 'The piano keyboard is the composer’s map, whatever you play. Any instrument, any synth, any software draws notes on this layout.',
        heard: [['Wendy Carlos, “Switched-On Bach” (1968)', 'Bach, played one note at a time on a Moog synthesiser. The same twelve notes; it made the synth famous.']],
        mount(el, L) {
          const NAMES = ['C', 'C♯ / D♭', 'D', 'D♯ / E♭', 'E', 'F', 'F♯ / G♭', 'G', 'G♯ / A♭', 'A', 'A♯ / B♭', 'B'];
          const read = el.appendChild(h('div.big-read', 'Play a key')), chips = h('div.chips-out', NAMES.map(n => h('span.chip', n)));
          W.keyboard(el, { from: 48, to: 72, labels: 'all', onDown(m) {
            read.textContent = T.nameOct(m) + '  ·  ' + T.freq(m).toFixed(1) + ' Hz'; chips.children[m % 12].classList.add('on'); L.collect(m % 12, 12, 'notes');
          } });
          el.appendChild(chips);
          W.text(el, 'The number after the letter is the octave: C4 is “middle C”. On a computer, the keys A S D F G H J K play the white notes and W E T Y U the black ones.');
        }
      },
      {
        id: 'major', title: 'The major scale',
        intro: '<p>A <b>scale</b> is a short list of notes to make music from. The <em>major scale</em> picks seven of the twelve using a fixed pattern of steps:</p><p><b>Whole · Whole · Half · Whole · Whole · Whole · Half</b></p><p>Start on any note, follow the pattern, and you get the sunny do-re-mi sound. The pattern is the scale; the starting note only decides how high it sits.</p>',
        mission: 'Build a major scale, one step at a time.',
        tip: 'Stick to the seven notes of one scale and nothing you write will sound wrong. Break out of it on purpose, later, for spice.',
        heard: [['Beethoven, “Ode to Joy”', 'Five neighbouring notes of a major scale, almost all of it walking by step. Build your scale, then play the tune with it.']],
        mount(el, L) {
          const TARGET = [2, 2, 1, 2, 2, 2, 1];
          let root = 48, steps = [];
          const kb = W.keyboard(el, { from: 48, to: 72, labels: 'all' });
          const slots = el.appendChild(h('div.steps-build')), msg = W.text(el, '');
          const notes = () => { const out = [root]; steps.forEach(s => out.push(out[out.length - 1] + s)); return out; };
          const draw = function () {
            slots.innerHTML = '';
            for (let i = 0; i < 7; i++) slots.appendChild(h('span.slot' + (steps[i] ? (steps[i] === TARGET[i] ? '.ok' : '.no') : ''), steps[i] ? [h('span.wide', steps[i] === 2 ? 'Whole' : 'Half'), h('span.narrow', steps[i] === 2 ? 'W' : 'H')] : '?'));
            kb.unmark('on'); kb.unmark('root'); kb.mark(notes(), 'on'); kb.mark([root], 'root');
          };
          const add = function (s) {
            if (steps.length >= 7) return;
            steps.push(s); const ns = notes(); A.note(ns[ns.length - 1], { dur: 0.4 }); draw();
            if (steps.length < 7) { msg.textContent = (7 - steps.length) + ' steps to go.'; return; }
            if (steps.every((x, i) => x === TARGET[i])) { msg.innerHTML = '<b>That is ' + T.name(root, T.useFlats(root % 12, 'major')) + ' major:</b> ' + names(root % 12, 'major') + '. Now try another starting note, or play the tune.'; setTimeout(() => run(notes(), 0.2), 450); L.pass(); }
            else msg.innerHTML = 'Not quite: the red steps bend the scale out of shape. Play the tune to hear how, then undo and fix them.';
          };
          const row = W.row(el, 'mid');
          W.btn(row, 'Whole step', () => add(2)); W.btn(row, 'Half step', () => add(1));
          W.btn(row, 'Undo', () => { steps.pop(); draw(); msg.textContent = ''; }, 'ghost'); W.btn(row, 'Start over', () => { steps = []; draw(); msg.textContent = ''; }, 'ghost');
          W.seg(el, { label: 'Start on', options: [[48, 'C'], [50, 'D'], [51, 'E♭'], [53, 'F'], [55, 'G'], [57, 'A'], [58, 'B♭']].map(x => ({ value: x[0], label: x[1] })), value: 48, onChange(v) { root = v; steps = []; draw(); msg.textContent = ''; A.note(root, { dur: 0.4 }); } });
          W.btn(el, W.ICON.play + '<span>Play “Ode to Joy” with my notes</span>', function () {
            const ns = notes(); if (ns.length < 5) { msg.textContent = 'The tune needs your first five notes. Keep building.'; return; }
            EW.playTune(EW.TUNES.ode.notes, d => ns[d] + 12, 0.34);
          }, 'ghost');
          draw();
        }
      },
      {
        id: 'minor', title: 'Minor, the darker sibling',
        intro: '<p>Lower the 3rd, 6th and 7th notes of a major scale by a semitone and you get the <b>minor scale</b>: same home note, darker mood.</p><p>Every major scale also has a <em>relative minor</em> that uses <b>exactly the same notes</b> but calls a different one home: the 6th. C major and A minor are the same seven white keys. What changes is where the music comes to rest.</p>',
        mission: 'Tell major from minor by ear, four times.',
        tip: 'Major is not “happy” and minor “sad” by law. Tempo and rhythm matter as much: plenty of floor-fillers are in minor keys.',
        heard: [['Eurythmics, “Sweet Dreams (Are Made of This)”', 'A synth riff in C minor: dark and driving, and nobody ever called it sad.'], ['Beethoven, Symphony No. 5', 'C minor, with fists. Press “Ode to Joy” in minor below to hear what one scale does to a tune.']],
        mount(el, L) {
          let root = 60, mode = 'major';
          const kb = W.keyboard(el, { from: 45, to: 72, labels: 'all' }), info = W.text(el, '');
          const cur = () => (mode === 'relative' ? { tonic: root - 3, id: 'minor' } : { tonic: root, id: mode });
          const show = function () {
            const c = cur(), fl = T.useFlats(T.pc(c.tonic), c.id);
            kb.unmark('on'); kb.unmark('root'); kb.mark(T.scaleRun(c.tonic, c.id, 8), 'on'); kb.mark([c.tonic], 'root');
            info.innerHTML = '<b>' + T.name(c.tonic, fl) + ' ' + c.id + ':</b> ' + names(T.pc(c.tonic), c.id) + (mode === 'relative' ? '. The very same notes as ' + T.name(root, T.useFlats(T.pc(root), 'major')) + ' major, with a new home.' : mode === 'minor' ? '. Three notes are a semitone lower than in major.' : '.');
          };
          W.seg(el, { options: [{ value: 'major', label: 'Major' }, { value: 'minor', label: 'Minor, same home' }, { value: 'relative', label: 'Relative minor, same notes' }], value: mode, onChange(v) { mode = v; show(); run(T.scaleRun(cur().tonic, cur().id, 8), 0.2); } });
          const row = W.row(el, 'mid');
          W.seg(row, { label: 'Home note', options: [[60, 'C'], [62, 'D'], [65, 'F'], [67, 'G']].map(x => ({ value: x[0], label: x[1] })), value: 60, onChange(v) { root = v; show(); } });
          W.btn(row, W.ICON.play + '<span>Scale</span>', () => run(T.scaleRun(cur().tonic, cur().id, 8), 0.2));
          W.btn(row, W.ICON.play + '<span>“Ode to Joy” in this scale</span>', () => { const c = cur(); EW.playTune(EW.TUNES.ode.notes, d => T.deg(c.tonic, c.id, d), 0.34); }, 'ghost');
          show();
          el.appendChild(h('h3', 'Now by ear'));
          W.quiz(el, { need: 4, cols: 2, make: EW.games.scales.levels[0].make, onPass: L.pass });
        }
      },
      {
        id: 'pentatonic', title: 'Five notes that never fight',
        intro: '<p>Take the major scale and drop the two notes that sit a semitone from a neighbour. Five remain: the <b>major pentatonic</b>, a scale with no tension inside it. Its relative, the <b>minor pentatonic</b>, is the backbone of blues, rock riffs and a great many synth hooks.</p><p>Add one extra “blue” note and you have the <em>blues scale</em>. Start the band and play: with these scales it is hard to hit a wrong note.</p>',
        mission: 'Start the band and play 24 notes over it.',
        tip: 'Hooks love the pentatonic because anyone can sing it back. Write the hook with five notes; save the other two for the verse.',
        heard: [['“Amazing Grace”', 'The whole melody uses only the five notes of the major pentatonic.'], ['Deep Purple, “Smoke on the Water”', 'The riff is the minor pentatonic plus the blue note: four notes, known the world over.']],
        mount(el, L) {
          const SETS = {
            minPent: { label: 'Minor pentatonic', key: 9, scale: 'minor', prog: ['i', 'VII', 'VI', 'VII'], tonic: 57 },
            majPent: { label: 'Major pentatonic', key: 0, scale: 'major', prog: ['I', 'vi', 'IV', 'V'], tonic: 60 },
            blues: { label: 'Blues scale', key: 9, scale: 'minor', prog: ['i7', 'i7', 'iv7', 'i7'], tonic: 57 }
          };
          let cur = 'minPent', count = 0;
          const st = S.blank(); st.bpm = 92; st.chords.style = 'pulse'; st.mix.chords = 0.5; st.mute.lead = 1;
          const seq = S.player(() => st), host = W.box(el), held = {};
          const build = function () {
            const c = SETS[cur]; st.key = c.key; st.scale = c.scale; st.prog = c.prog; st.bass.bars = S.gen.bass('eighths', st);
            host.innerHTML = '';
            const ns = T.scaleRun(c.tonic, cur, cur === 'blues' ? 12 : 10);
            W.pads(host, ns.map((n, i) => ({ label: T.name(n, c.key !== 9 ? false : false), sub: i % T.steps(cur).length === 0 ? 'home' : cur === 'blues' && i % 6 === 3 ? 'blue note' : '', cls: i % T.steps(cur).length === 0 ? 'on' : '',
              onDown() { held[i] = A.note(n, { dur: null, patch: 'lead', vel: 0.7 }); if (seq.playing) { count++; L.status(Math.min(count, 24) + ' / 24 notes'); if (count >= 24) L.pass(); } },
              onUp() { if (held[i]) { held[i].stop(); held[i] = null; } } })), { cols: cur === 'blues' ? 6 : 5, cls: 'tall' });
          };
          const row = W.row(el, 'mid');
          W.play(row, seq, { label: 'Start the band', stop: 'Stop the band' });
          W.seg(row, { options: Object.keys(SETS).map(k => ({ value: k, label: SETS[k].label })), value: cur, onChange(v) { cur = v; build(); } });
          build();
          W.text(el, 'Low notes on the top row, high notes below. Outlined pads are the home note: try ending your phrases there.');
        }
      },
      {
        id: 'modes', title: 'Seven moods from one scale',
        intro: '<p>Play the white keys from C to C and you hear the major scale. Play <b>the same keys from D to D</b>: the steps fall in a different order, and the mood changes. Each of the seven starting points gives a <em>mode</em>.</p><p>Here they are on one home note, sorted from brightest to darkest. Each differs from its neighbour by a single note, shown in blue.</p>',
        mission: 'Listen to all seven modes.',
        tip: 'A mode is the quickest way to change colour without changing key. Tired of plain minor? Raise its 6th and you are in Dorian, the sound of disco and funk.',
        heard: [['Daft Punk, “Get Lucky”', 'B Dorian: minor chords, but the bright E major chord in the loop keeps it smiling.'], ['“Scarborough Fair”', 'Dorian again, in an English ballad that is centuries old.'], ['“The Simpsons” theme', 'It leaps straight to Lydian’s raised 4th: instant cartoon.'], ['Flamenco, and a lot of dark techno', 'Phrygian: that lowered 2nd leaning on the home note.']],
        mount(el, L) {
          const MODES = [['lydian', 'Lydian', 'floating, dreamy, science fiction', 'a major scale with a raised 4th', 6, 'I II'], ['major', 'Major', 'bright, plain, settled', 'the reference', -1, 'I IV'],
            ['mixolydian', 'Mixolydian', 'major with swagger: rock, funk, folk', 'a major scale with a lowered 7th', 10, 'I VII'], ['dorian', 'Dorian', 'minor with a lift: disco, funk, house', 'a minor scale with a raised 6th', 9, 'i IV'],
            ['minor', 'Minor', 'sad, serious', 'the other reference', -1, 'i VI'], ['phrygian', 'Phrygian', 'dark, Spanish, menacing', 'a minor scale with a lowered 2nd', 1, 'i II'], ['locrian', 'Locrian', 'unstable, never at rest', 'a minor scale with a lowered 2nd and 5th', 6, 'i° II']];
          let cur = MODES[1];
          const kb = W.keyboard(el, { from: 48, to: 72, labels: 'all', flats: true }), info = W.text(el, '');
          const show = function () {
            kb.unmark('on'); kb.unmark('root'); kb.unmark('alt'); kb.mark(T.scale(0, cur[0]), 'on'); kb.mark([0], 'root'); if (cur[4] >= 0) kb.mark([cur[4]], 'alt');
            info.innerHTML = '<b>C ' + cur[1] + ':</b> ' + T.scale(0, cur[0]).map(p => T.name(p, true)).join(' ') + '<br>' + cur[3].charAt(0).toUpperCase() + cur[3].slice(1) + '. Mood: ' + cur[2] + '.';
          };
          const play = function () {
            A.stopAll();
            const t = A.now() + 0.05, up = T.scaleRun(60, cur[0], 8), all = up.concat(up.slice(0, 7).reverse());
            A.note(36, { t, dur: 7.2, patch: 'pad', vel: 0.55 });
            all.forEach((n, i) => A.note(n, { t: t + i * 0.2, dur: 0.19 }));
            const ch = T.prog(cur[5], 0, cur[0]);
            EW.playProg(ch.concat(ch), { t: t + 3.2, dt: 1 });
            L.collect(cur[0], 7, 'modes heard');
          };
          W.seg(el, { label: 'Brightest → darkest', options: MODES.map(m => ({ value: m[0], label: m[1] })), value: 'major', onChange(v) { cur = MODES.find(m => m[0] === v); show(); play(); } });
          W.btn(el, W.ICON.play + '<span>Play scale and chords</span>', play);
          show();
        }
      },
      {
        id: 'keys', title: 'Keys and the circle of fifths',
        intro: '<p>A <b>key</b> is a home note plus a scale: “D major”, “A minor”. Line the twelve keys up so that each is a fifth above the last and they close into a ring: the <em>circle of fifths</em>.</p><p>Neighbours on the circle share <b>six of their seven notes</b>, so moving next door sounds smooth, and jumping across sounds dramatic. The inner ring holds each major key’s relative minor.</p>',
        mission: 'Answer the three questions by picking keys on the circle.',
        tip: 'To change key without a bump, step to a neighbour on the circle. To shock the listener, leap to the far side.',
        heard: [['DJ sets', 'DJs call it harmonic mixing: two tracks in neighbouring keys blend without clashing. The “Camelot wheel” in DJ software is this circle with numbers on it.']],
        mount(el, L) {
          const TASKS = [['Pick the major key with one flat.', (pc, m) => pc === 5 && !m], ['Now the relative minor of G major: same notes, sadder home.', (pc, m) => pc === 4 && m], ['Last one: the major key with three sharps.', (pc, m) => pc === 9 && !m]];
          let stage = 0;
          const ask = W.text(el, ''), cols = W.box(el, 'cols'), info = h('p.note');
          const paintAsk = () => { ask.innerHTML = stage < 3 ? '<b>Question ' + (stage + 1) + ' of 3.</b> ' + TASKS[stage][0] : '<b>All three found.</b> Keep exploring: every key is one click away.'; };
          let kb = null;
          const pick = function (pc, minor) {
            const id = minor ? 'minor' : 'major', n = T.keySig(minor ? T.mod(pc + 3, 12) : pc);
            kb.unmark('on'); kb.unmark('root'); kb.mark(T.scale(pc, id), 'on'); kb.mark([pc], 'root');
            info.innerHTML = '<b>' + T.keyName(pc, id) + ':</b> ' + names(pc, id) + '<br>' + (n === 0 ? 'No sharps or flats: all white keys.' : Math.abs(n) + (n > 0 ? ' sharp' : ' flat') + (Math.abs(n) > 1 ? 's' : '') + ' in the key signature.');
            A.stopAll();
            const tonic = 60 + pc - (pc > 6 ? 12 : 0), t = A.now() + 0.05;
            T.scaleRun(tonic, id, 8).forEach((x, i) => A.note(x, { t: t + i * 0.16, dur: 0.15 }));
            A.chord(T.chord(tonic, minor ? 'min' : 'maj'), { t: t + 1.4, dur: 1.2 });
            if (stage < 3 && TASKS[stage][1](pc, minor)) { stage++; L.status(stage + ' / 3'); if (stage === 3) L.pass(); else A.sfx('good'); paintAsk(); }
          };
          W.fifths(cols, { pc: 0, onPick: pick });
          const right = W.box(cols);
          kb = W.keyboard(right, { from: 48, to: 72, labels: 'c', keys: false });
          right.appendChild(info);
          kb.mark(T.scale(0, 'major'), 'on'); kb.mark([0], 'root'); info.innerHTML = '<b>C major:</b> ' + names(0, 'major') + '<br>No sharps or flats: all white keys.';
          paintAsk();
        }
      }
    ]
  });

  // ---- Chapter 3 ------------------------------------------------------------------------------
  const MNEMO = { 1: 'the shark in “Jaws”', 2: '“Frère Jacques”, first two notes', 3: '“Greensleeves”, first two notes', 4: '“Oh, When the Saints”, first two notes', 5: '“Here Comes the Bride”',
    6: '“The Simpsons” theme, first two notes', 7: '“Twinkle, Twinkle”, the first leap', 8: '“The Entertainer”, the leap after the run-up', 9: '“My Bonnie Lies over the Ocean”',
    10: '“Somewhere” from West Side Story', 11: 'a-ha, “Take On Me”, the leap in the chorus', 12: '“Somewhere over the Rainbow”' };
  const RATIO = { 12: '2 : 1', 7: '3 : 2', 5: '4 : 3', 4: '5 : 4', 3: '6 : 5', 9: '5 : 3', 8: '8 : 5' };

  EW.chapter({
    id: 'intervals', world: 'compose', title: 'Intervals', tagline: 'The distance between two notes', icon: '📏', color: 'mint',
    lessons: [
      {
        id: 'names', title: 'Measuring the gap',
        intro: '<p>An <b>interval</b> is the distance between two notes, counted in semitones. Each size has a name and, more usefully, a <em>flavour</em>.</p><p>A melody is a chain of intervals, one after another. A chord is a stack of them, all at once. Learn the thirteen flavours and you can write down the tune in your head, or pick the exact colour a moment needs.</p>',
        mission: 'Play a perfect 5th, a major 3rd and a tritone.',
        tip: 'Small intervals (steps) make a melody smooth and singable. One big leap, placed well, makes it memorable.',
        heard: [['a-ha, “Take On Me”', 'The chorus climbs by a major 7th: nearly an octave, deliberately just short.'], ['Most national anthems and film fanfares', 'Open on 4ths and 5ths: the “strong, hollow” intervals.']],
        mount(el, L) {
          const kb = W.keyboard(el, { from: 60, to: 72, labels: 'all', keys: false }), info = W.text(el, 'Press a pad: you hear the two notes one after the other, then together.');
          W.pads(el, T.INTERVALS.slice(1).map(iv => ({ label: iv.name, sub: iv.semi + (iv.semi > 1 ? ' semitones' : ' semitone'), onDown() {
            A.stopAll(); const t = A.now() + 0.03;
            A.note(60, { t, dur: 0.5 }); A.note(60 + iv.semi, { t: t + 0.5, dur: 0.6 }); A.chord([60, 60 + iv.semi], { t: t + 1.2, dur: 1.1 });
            kb.unmark('on'); kb.unmark('root'); kb.mark([60], 'root'); kb.mark([60 + iv.semi], 'on');
            info.innerHTML = '<b>' + iv.name + ' (' + iv.short + '):</b> ' + iv.feel + '. Think of ' + MNEMO[iv.semi] + '.';
            if ([7, 4, 6].includes(iv.semi)) L.collect(iv.semi, 3, 'found');
          } })), { cols: 4 });
        }
      },
      {
        id: 'consonance', title: 'Sweet and sour',
        intro: '<p>Why do some intervals blend and others grind? When two notes vibrate in a <b>simple ratio</b> (2 to 1 for the octave, 3 to 2 for the fifth) their overtones line up, and the ear hears one smooth sound. When the overtones nearly line up but miss, they <em>beat</em> against each other: roughness.</p><p>The curve shows that roughness for every possible gap. The valleys are the intervals every culture found first.</p>',
        mission: 'Switch the sound on and park the slider in the three deepest valleys: the 4th, the 5th and the octave.',
        tip: 'Dissonance is not a mistake, it is tension. A rough interval that resolves into a smooth one is the oldest trick in music, and still the best.',
        heard: [['Power chords in rock and in bass-heavy synth music', 'Root plus fifth, the smoothest pair after the octave. That is why they stay clear under heavy distortion when fuller chords turn to mud.'], ['Horror scores and dubstep drops', 'Minor 2nds and tritones, held and left unresolved.']],
        mount(el, L) {
          const P = 6, base = 220;
          let semi = 6.5, voice = null;
          const diss = function (s) {
            const r = Math.pow(2, s / 12), parts = []; let d = 0;
            for (let i = 1; i <= P; i++) { parts.push([base * i, 1 / i]); parts.push([base * r * i, 1 / i]); }
            for (let a = 0; a < parts.length; a++) for (let b = a + 1; b < parts.length; b++) {
              const f1 = Math.min(parts[a][0], parts[b][0]), f2 = Math.max(parts[a][0], parts[b][0]), x = 0.24 / (0.021 * f1 + 19) * (f2 - f1);
              d += parts[a][1] * parts[b][1] * (Math.exp(-3.5 * x) - Math.exp(-5.75 * x));
            }
            return d;
          };
          const curve = []; for (let i = 0; i <= 480; i++) curve.push(diss(i / 40));
          const lo = Math.min.apply(null, curve), hi = Math.max.apply(null, curve);
          const cv = W.canvas(el, { h: 190, draw(ctx, w, hh) {
            const X = s => 14 + s / 12 * (w - 28), Y = d => hh - 26 - (d - lo) / (hi - lo) * (hh - 44);
            ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'center';
            T.INTERVALS.forEach(iv => { ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(X(iv.semi), 8, 1, hh - 30); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(iv.short, X(iv.semi), hh - 8); });
            ctx.beginPath(); curve.forEach((d, i) => { if (i) ctx.lineTo(X(i / 40), Y(d)); else ctx.moveTo(X(0), Y(d)); });
            ctx.strokeStyle = L.color; ctx.lineWidth = 2.5; ctx.stroke();
            ctx.lineTo(X(12), hh - 26); ctx.lineTo(X(0), hh - 26); ctx.closePath(); ctx.globalAlpha = 0.15; ctx.fillStyle = L.color; ctx.fill(); ctx.globalAlpha = 1;
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(semi), Y(diss(semi)), 7, 0, 7); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.textAlign = 'left'; ctx.fillText('rough ↑', 16, 18);
          } });
          const info = W.text(el, '');
          const update = function () {
            const near = Math.round(semi), off = Math.abs(semi - near);
            info.innerHTML = '<b>' + semi.toFixed(2) + ' semitones</b>' + (off < 0.12 ? ': ' + T.INTERVALS[near].name + (RATIO[near] ? ', a ratio of about ' + RATIO[near] : '') : ': between ' + T.INTERVALS[Math.floor(semi)].short + ' and ' + T.INTERVALS[Math.ceil(semi)].short + ', out of tune with both');
            if (voice) voice.o2.frequency.setTargetAtTime(base * Math.pow(2, semi / 12), A.ctx.currentTime, 0.02);
            cv.redraw();
            if (voice) [[12, 'P8'], [7.02, 'P5'], [4.98, 'P4']].forEach(v => { if (Math.abs(semi - v[0]) < 0.09) L.collect(v[1], 3, 'valleys found'); });
          };
          const stop = function () { if (!voice) return; const t = A.ctx.currentTime; voice.g.gain.setTargetAtTime(0, t, 0.03); voice.o1.stop(t + 0.2); voice.o2.stop(t + 0.2); voice = null; };
          W.slider(el, { label: 'Upper note: distance above the lower one', min: 0, max: 12, step: 0.01, value: semi, fmt: v => v.toFixed(2) + ' semitones', onInput(v) { semi = v; update(); } });
          W.toggle(el, { label: 'Sound (two steady notes)', value: false, onChange(on) {
            if (!on) { stop(); return; }
            const ctx = A.init(), re = new Float32Array(P + 1), im = new Float32Array(P + 1);
            for (let i = 1; i <= P; i++) im[i] = 1 / i;
            const wave = ctx.createPeriodicWave(re, im), g = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
            o1.setPeriodicWave(wave); o2.setPeriodicWave(wave); o1.frequency.value = base; o2.frequency.value = base * Math.pow(2, semi / 12);
            g.gain.value = 0; g.gain.setTargetAtTime(0.16, ctx.currentTime, 0.05); o1.connect(g); o2.connect(g); g.connect(A.dry); o1.start(); o2.start();
            voice = { o1, o2, g }; update();
          } });
          L.onStop(stop); update();
        }
      },
      {
        id: 'ear', title: 'Train your ear',
        intro: '<p>Reading about intervals is like reading about swimming. Here they are with nothing to look at: two notes, and your ears.</p><p>You start with three that are easy to tell apart: the <b>major 3rd</b> (bright), the <b>perfect 5th</b> (hollow, strong) and the <b>octave</b> (the same note, higher). The Arcade has all twelve when you are ready.</p>',
        mission: 'Name five intervals by ear.',
        tip: 'Sing them. An interval you can sing is an interval you own, and singing a line is still the fastest way to check whether it is any good.',
        mount(el, L) { W.quiz(el, { need: 5, cols: 3, make: EW.games.intervals.levels[0].make, onPass: L.pass }); }
      }
    ]
  });
})();
