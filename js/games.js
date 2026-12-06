// Listening games. Each is a question generator for W.quiz, used twice: as a mission inside a lesson, and as a
// ten-round game in the Arcade. EW.game({ id, title, icon, color, blurb, cols, prompt, levels: [{ label, make }] })
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const fresh = () => { A.stopAll(); return A.now() + 0.08; };      // silence the previous question, return a start time

  // ---- intervals ----------------------------------------------------------------------------
  const playInterval = function (rootMidi, semi, together) {
    const t = fresh();
    if (!together) { A.note(rootMidi, { t, dur: 0.55 }); A.note(rootMidi + semi, { t: t + 0.6, dur: 0.75 }); }
    A.chord([rootMidi, rootMidi + semi], { t: t + (together ? 0 : 1.5), dur: 1.1 });
  };
  const intervals = (set, together) => function () {
    const rootMidi = T.randInt(53, 65), semi = T.pick(set);
    return {
      prompt: together ? 'Two notes at once. How far apart?' : 'Two notes, low then high. How far apart?',
      play: () => playInterval(rootMidi, semi, together), answer: semi,
      options: set.map(s => ({ label: T.INTERVALS[s].name, sub: T.INTERVALS[s].feel, value: s, hear: () => playInterval(rootMidi, s, together) }))
    };
  };
  EW.game({ id: 'intervals', title: 'Interval ear', icon: '📏', color: 'mint', cols: 3,
    blurb: 'Two notes. How far apart are they? The single most useful skill for writing down the tune in your head.',
    levels: [{ label: 'Three', make: intervals([4, 7, 12]) }, { label: 'Six', make: intervals([2, 3, 4, 5, 7, 12]) }, { label: 'All twelve', make: intervals([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) },
      { label: 'Together', make: intervals([3, 4, 5, 6, 7, 12], true) }] });

  // ---- chord qualities ----------------------------------------------------------------------
  const playChord = function (rootMidi, type) {
    const t = fresh(), notes = T.chord(rootMidi, type);
    A.chord(notes, { t, dur: 1.2 });
    notes.forEach((n, i) => A.note(n, { t: t + 1.4 + i * 0.22, dur: 0.4 }));
  };
  const chords = set => function () {
    const rootMidi = T.randInt(52, 62), type = T.pick(set);
    return { prompt: 'What kind of chord is this?', play: () => playChord(rootMidi, type), answer: type,
      options: set.map(ty => ({ label: T.CHORDS[ty].name, sub: CHORD_FEEL[ty], value: ty, hear: () => playChord(rootMidi, ty) })) };
  };
  const CHORD_FEEL = { maj: 'bright, settled', min: 'dark, settled', dim: 'tight, anxious', aug: 'floating, strange', sus4: 'open, waiting', maj7: 'dreamy', dom7: 'bluesy, wants to move', min7: 'mellow', m7b5: 'uneasy' };
  EW.CHORD_FEEL = CHORD_FEEL;
  EW.game({ id: 'chords', title: 'Chord gym', icon: '🏋️', color: 'sky', cols: 2,
    blurb: 'One chord, played together and then note by note. Name its colour.',
    levels: [{ label: 'Major or minor', make: chords(['maj', 'min']) }, { label: 'Four triads', make: chords(['maj', 'min', 'dim', 'aug']) }, { label: 'Sevenths', make: chords(['maj7', 'dom7', 'min7', 'm7b5']) }] });

  // ---- meters -------------------------------------------------------------------------------
  // acc: 2 = downbeat, 1 = secondary accent, 0 = weak. fast: the pulse is an eighth note.
  EW.METERS = {
    '4/4': { acc: [2, 0, 1, 0], say: 'ONE two THREE four' }, '3/4': { acc: [2, 0, 0], say: 'ONE two three (a waltz)' },
    '6/8': { acc: [2, 0, 0, 1, 0, 0], fast: true, say: 'ONE-and-a TWO-and-a' }, '5/4': { acc: [2, 0, 0, 1, 0], say: 'ONE two three FOUR five' },
    '7/8': { acc: [2, 0, 1, 0, 1, 0, 0], fast: true, say: 'ONE-two ONE-two ONE-two-three' }
  };
  EW.meterHit = function (acc, t, dest) {
    if (acc === 2) { A.drum('kick', { t, dest }); A.drum('tick', { t, vel: 0.9, p: { accent: true }, dest }); }
    else if (acc === 1) A.drum('snare', { t, vel: 0.7, dest });
    else A.drum('hat', { t, vel: 0.7, dest });
  };
  const playMeter = function (id) {
    const m = EW.METERS[id], t = fresh(), dt = m.fast ? 0.21 : 0.4;
    for (let bar = 0; bar < 3; bar++) m.acc.forEach((a, i) => EW.meterHit(a, t + (bar * m.acc.length + i) * dt));
  };
  const meters = set => function () {
    const id = T.pick(set);
    return { prompt: 'Count along. How many beats before the big one returns?', play: () => playMeter(id), answer: id, why: 'Count it: ' + EW.METERS[id].say + '.',
      options: set.map(x => ({ label: x, sub: EW.METERS[x].say, value: x, hear: () => playMeter(x) })) };
  };
  EW.game({ id: 'meter', title: 'Count it', icon: '🔢', color: 'coral', cols: 3, blurb: 'Three bars of drums. Find where “one” is and count the beats in the bar.',
    levels: [{ label: '3 or 4', make: meters(['3/4', '4/4']) }, { label: 'Add 6/8', make: meters(['3/4', '4/4', '6/8']) }, { label: 'Odd ones too', make: meters(['3/4', '4/4', '6/8', '5/4', '7/8']) }] });

  // ---- chord progressions -------------------------------------------------------------------
  // Play a list of chords (from T.prog) with a bass note under each. dt = seconds per chord.
  EW.playProg = function (chordList, o) {
    o = o || {};
    const t = o.t == null ? fresh() : o.t, dt = o.dt || 1.05, voic = T.voiceAll(chordList, 62);
    chordList.forEach(function (ch, i) {
      A.chord(voic[i], { t: t + i * dt, dur: dt * 0.94, patch: o.patch || 'keys', dest: o.dest });
      let r = 36 + ch.rootPc; if (r > 43) r -= 12;
      A.note(r, { t: t + i * dt, dur: dt * 0.9, patch: 'bass', vel: 0.7, dest: o.dest });
    });
    return t + chordList.length * dt;
  };
  const LOOPS = ['I V vi IV', 'I vi IV V', 'vi IV I V', 'I IV V IV', 'ii V I I', 'I iii IV V', 'I bVII IV I', 'IV V vi I'];
  const progs = n => function () {
    const key = T.randInt(0, 11), set = T.shuffle(LOOPS).slice(0, n), ans = T.pick(set);
    const play = x => EW.playProg(T.prog(x, key, 'major'));
    return { prompt: 'Four chords. Which loop is it? (I is home.)', play: () => play(ans), answer: ans,
      options: set.map(x => ({ label: x.replace(/ /g, ' – ').replace(/b/g, '♭'), value: x, hear: () => play(x) })) };
  };
  EW.game({ id: 'progs', title: 'Loop detective', icon: '🕵️', color: 'violet', cols: 2, blurb: 'Four chords in a random key. Which famous loop are they? Listen to the bass: it plays each chord’s root.',
    levels: [{ label: 'Pick from 3', make: progs(3) }, { label: 'Pick from 5', make: progs(5) }] });

  // ---- cadences -----------------------------------------------------------------------------
  const CADENCES = {
    full: { label: 'Full stop', sub: 'V → I: home, the end', prog: 'I IV V I' }, amen: { label: 'Amen', sub: 'IV → I: a soft landing', prog: 'I V IV I' },
    question: { label: 'Question', sub: 'ends on V: left hanging', prog: 'I vi IV V' }, twist: { label: 'Plot twist', sub: 'V → vi: not the home you expected', prog: 'I IV V vi' }
  };
  EW.CADENCES = CADENCES;
  const cadences = () => function () {
    const key = T.randInt(0, 11), ids = Object.keys(CADENCES), ans = T.pick(ids);
    const play = id => EW.playProg(T.prog(CADENCES[id].prog, key, 'major'), { dt: 0.95 });
    return { prompt: 'How does this phrase end?', play: () => play(ans), answer: ans, options: ids.map(id => ({ label: CADENCES[id].label, sub: CADENCES[id].sub, value: id, hear: () => play(id) })) };
  };
  EW.game({ id: 'cadences', title: 'Punctuation', icon: '❓', color: 'violet', cols: 2, blurb: 'Four chords ending a phrase. Full stop, amen, question or plot twist?', levels: [{ label: 'All four', make: cadences() }] });

  // ---- scales and modes ---------------------------------------------------------------------
  const playScale = function (tonic, id) {
    const t = fresh(), run = T.scaleRun(tonic, id, 8);
    A.note(tonic - 12, { t, dur: 3.6, patch: 'pad', vel: 0.5 });
    run.concat([run[4], run[2], run[0]]).forEach((n, i) => A.note(n, { t: t + i * 0.26, dur: i === 10 ? 0.9 : 0.24 }));
  };
  const MODE_FEEL = { major: 'bright, plain', minor: 'dark, sad', dorian: 'minor, but hopeful', mixolydian: 'major, but bluesy', phrygian: 'dark, Spanish', lydian: 'bright, floating' };
  const scales = set => function () {
    const tonic = T.randInt(55, 64), id = T.pick(set);
    return { prompt: 'A scale, up and back. Which one?', play: () => playScale(tonic, id), answer: id,
      options: set.map(x => ({ label: T.SCALES[x].name, sub: MODE_FEEL[x], value: x, hear: () => playScale(tonic, x) })) };
  };
  EW.game({ id: 'scales', title: 'Mood ring', icon: '🌈', color: 'amber', cols: 2, blurb: 'A scale goes up and comes back. Name it by its mood.',
    levels: [{ label: 'Major or minor', make: scales(['major', 'minor']) }, { label: 'Four moods', make: scales(['major', 'minor', 'dorian', 'mixolydian']) }, { label: 'Six moods', make: scales(['major', 'minor', 'dorian', 'mixolydian', 'phrygian', 'lydian']) }] });

  // ---- which band is boosted ----------------------------------------------------------------
  EW.BANDS = [
    { id: 'sub', label: 'Sub', hz: 55, lo: 20, hi: 60, sub: 'felt more than heard' }, { id: 'bass', label: 'Bass', hz: 120, lo: 60, hi: 250, sub: 'weight, boom' },
    { id: 'lowmid', label: 'Low mids', hz: 350, lo: 250, hi: 500, sub: 'warmth, mud, boxiness' }, { id: 'mid', label: 'Mids', hz: 1000, lo: 500, hi: 2000, sub: 'body, honk, nasal' },
    { id: 'presence', label: 'Presence', hz: 3200, lo: 2000, hi: 6000, sub: 'bite, clarity, harshness' }, { id: 'air', label: 'Air', hz: 9000, lo: 6000, hi: 20000, sub: 'sparkle, hiss' }
  ];
  const bandSong = S.demo(); bandSong.bpm = 104; bandSong.chords.style = 'eighths';
  const playBand = function (band) {
    const t = fresh(), ctx = A.ctx, f = ctx.createBiquadFilter(), dur = 60 / bandSong.bpm / 4;
    f.type = 'peaking'; f.frequency.value = band.hz; f.Q.value = 1.1; f.gain.setValueAtTime(0, t); f.gain.setValueAtTime(15, t + 16 * dur);
    const pre = ctx.createGain(); pre.gain.value = 0.55; pre.connect(f); f.connect(A.dry);
    const tracks = S.makeTracks(pre, bandSong);
    for (let i = 0; i < 32; i++) S.playStep(bandSong, i % 16, 0, t + i * dur, dur, tracks);
  };
  const bands = ids => function () {
    const set = EW.BANDS.filter(b => ids.includes(b.id)), ans = T.pick(set);
    return { prompt: 'One bar as it is, then one bar with a band turned up. Which band?', play: () => playBand(ans), answer: ans.id,
      options: set.map(b => ({ label: b.label, sub: b.lo + '–' + (b.hi >= 1000 ? b.hi / 1000 + ' kHz' : b.hi + ' Hz') + ': ' + b.sub, value: b.id, hear: () => playBand(b) })) };
  };
  EW.game({ id: 'bands', title: 'Golden ears', icon: '👂', color: 'mint', cols: 2, blurb: 'A loop plays flat, then with one slice of the spectrum boosted. Mix engineers train exactly like this.',
    levels: [{ label: 'Three bands', make: bands(['bass', 'mid', 'air']) }, { label: 'Five bands', make: bands(['bass', 'lowmid', 'mid', 'presence', 'air']) }] });

  // ---- copy the beat ------------------------------------------------------------------------
  const KICKS = [[0, 8], [0, 8, 10], [0, 6, 8], [0, 3, 8], [0, 7, 10], [0, 10], [0, 4, 8, 12], [0, 3, 6, 10], [0, 8, 11], [0, 6, 10]];
  const SNARES = [[4, 12], [4, 12], [4, 12, 15], [4, 7, 12], [8], [3, 6, 11, 14], [4, 12, 14]];
  EW.game({ id: 'copycat', title: 'Beat copycat', icon: '🥁', color: 'coral', blurb: 'Hear a beat, then rebuild its kick and snare on the grid. Five beats, two points each.',
    levels: [{ label: 'One game' }],
    custom(host, level, report) {
      let round = 0, score = 0, target = null, checked = false;
      const info = W.text(host, ''), rows = [{ label: 'Hat' }, { label: 'Snare' }, { label: 'Kick' }];
      const hats = Array.from({ length: 16 }, (_, i) => (i % 2 ? 0 : 1));
      const grid = W.grid(host, { rows, steps: 16, head: 'count', pattern: [hats, Array(16).fill(0), Array(16).fill(0)], lock: r => r === 0 || checked,
        onSet: r => A.drum(r === 1 ? 'snare' : 'kick') });
      const mk = list => Array.from({ length: 16 }, (_, i) => (list.includes(i) ? 1 : 0));
      const beat = function (pat, t0) {
        const dur = 60 / 96 / 4;
        for (let i = 0; i < 32; i++) { const s = i % 16, t = t0 + i * dur; if (pat[0][s]) A.drum('hat', { t, vel: 0.6 }); if (pat[1][s]) A.drum('snare', { t }); if (pat[2][s]) A.drum('kick', { t }); }
      };
      const next = function () {
        if (round >= 5) { info.innerHTML = '<b>Final score: ' + score + ' / 10.</b> ' + (score >= 8 ? 'Human drum machine!' : 'Play again to beat it.'); report(score); round = 0; score = 0; check.textContent = 'Play again'; return; }
        round++; checked = false; target = [hats, mk(T.pick(SNARES)), mk(T.pick(KICKS))];
        grid.set([hats, Array(16).fill(0), Array(16).fill(0)]); grid.unmarkAll('good'); grid.unmarkAll('bad');
        info.innerHTML = '<b>Beat ' + round + ' of 5.</b> Listen, then place the kick and the snare. The hats are given.'; check.textContent = 'Check';
        beat(target, fresh());
      };
      const bar = W.row(host, 'mid');
      W.btn(bar, W.ICON.play + '<span>Hear the beat</span>', () => { if (target) beat(target, fresh()); else next(); });
      W.btn(bar, W.ICON.play + '<span>Hear mine</span>', () => beat(grid.pattern, fresh()), 'ghost');
      const check = W.btn(bar, 'Start', function () {
        if (!target || checked) { next(); return; }
        checked = true; let pts = 0;
        [1, 2].forEach(function (r) {
          let same = true;
          for (let c = 0; c < 16; c++) { const want = target[r][c], got = grid.pattern[r][c] ? 1 : 0; if (want !== got) same = false; if (want) grid.mark(r, c, got ? 'good' : 'bad'); else if (got) grid.mark(r, c, 'bad'); }
          if (same) pts++;
        });
        score += pts; A.sfx(pts === 2 ? 'good' : pts ? 'tick' : 'bad');
        info.innerHTML = '<b>' + (pts === 2 ? 'Perfect copy.' : pts === 1 ? 'Half right.' : 'Not quite.') + '</b> Outlined cells show where the hits really were. Score: ' + score + ' / ' + round * 2 + '.';
        check.textContent = round >= 5 ? 'See the result' : 'Next beat';
      });
    } });
})();
