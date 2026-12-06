// EW.S — a song as plain data, and everything that turns it into sound, a MIDI file, a WAV file or a link.
// The lessons and the Studio both play through S.player, so what you learn and what you write sound the same.
//
// A song: { v, bpm, swing, key (0..11), scale, prog: ['I','V','vi','IV'] (one chord per bar),
//   drums: { kick: 'x...x...x...x...', snare, hat, ohat, clap } (one bar of sixteen steps),
//   chords: { style, patch }, bass: { patch, bars: [[[step, degree, length], ...] per bar] }, lead: { patch, bars: [...] },
//   mix: { drums, bass, chords, lead } (0..1), mute: { ... }, arr: [{ name, on: { drums, bass, chords, lead } }] }
// Bass degrees count scale steps up from the chord's root (0 root, 2 third, 4 fifth, 7 octave); 100 and 101 are the
// notes a semitone below and above the next chord's root. Lead degrees count scale steps from the tonic.
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EW = root.EW, T = EW.T, A = EW.A;
  const S = EW.S = {};

  S.TRACKS = ['drums', 'bass', 'chords', 'lead'];
  S.DRUM_ROWS = ['kick', 'snare', 'hat', 'ohat', 'clap'];
  S.DRUM_LABELS = { kick: 'Kick', snare: 'Snare', hat: 'Hat', ohat: 'Open', clap: 'Clap' };
  const E = '................';
  S.GROOVES = {
    backbeat: { label: 'Backbeat', bpm: 100, swing: 0, note: 'Rock and pop: kick on 1 and 3, snare on 2 and 4, hats counting eighths.',
      kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    four: { label: 'Four on the floor', bpm: 124, swing: 0, note: 'House and disco: a kick on every beat, claps on 2 and 4, an open hat on every off-beat.',
      kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'xx.xxx.xxx.xxx.x', ohat: '..x...x...x...x.' },
    boombap: { label: 'Boom bap', bpm: 90, swing: 0.2, note: 'Hip-hop: a lazy, swung kick that dodges the beat, and a hard snare on 2 and 4.',
      kick: 'x......x..x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    trap: { label: 'Trap', bpm: 140, swing: 0, note: 'Half-time: the clap waits for beat 3, the hats rattle in rolls, the kick is sparse and heavy.',
      kick: 'x.........x..x..', clap: '........x.......', hat: 'x.x.x.xxx.x.x.xx' },
    onedrop: { label: 'One drop', bpm: 76, swing: 0.12, note: 'Reggae: beat 1 is left empty. Kick and snare land together on the backbeat.',
      kick: '....x.......x...', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    dembow: { label: 'Dembow', bpm: 95, swing: 0, note: 'Reggaeton: a steady kick on every beat with the snare playing 3-3-2 around it.',
      kick: 'x...x...x...x...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.' },
    dnb: { label: 'Drum and bass', bpm: 172, swing: 0, note: 'Two-step: kick on 1, snare on 2, then a late kick tripping into the snare on 4.',
      kick: 'x.........x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    funk: { label: 'Funk', bpm: 104, swing: 0.08, note: 'Sixteenth notes everywhere: the kick and snare land between the beats as often as on them.',
      kick: 'x..x......x..x..', snare: '....x..x.x..x...', hat: 'xxxxxxxxxxxxxxxx' },
    electro: { label: 'Electro', bpm: 126, swing: 0, note: 'Drum-machine funk: stiff sixteenth hats and a kick that hops around the snare. Think TR-808, Kraftwerk and “Planet Rock”.',
      kick: 'x..x..x...x.....', snare: '....x.......x...', clap: '....x.......x...', hat: 'xxxxxxxxxxxxxxxx', ohat: '..............x.' },
    breakbeat: { label: 'Breakbeat', bpm: 165, swing: 0, note: 'Jungle and drum and bass: a busy funk-drummer pattern in the mould of the “Amen” break, at nearly double its original speed.',
      kick: 'x.x.......xx....', snare: '....x..x.x..x..x', hat: 'x.x.x.x.x.x.x.x.' },
    bossa: { label: 'Bossa nova', bpm: 68, swing: 0, note: 'Brazil: a heartbeat kick under a five-hit rim pattern that never quite lines up with it.',
      kick: 'x..xx..xx..xx..x', snare: 'x..x..x...x..x..', hat: 'x.x.x.x.x.x.x.x.' }
  };
  S.groove = function (id) {
    const g = S.GROOVES[id], d = {};
    S.DRUM_ROWS.forEach(r => { d[r] = g[r] || E; });
    return d;
  };
  S.CHORD_STYLES = {
    block: { label: 'Held', hits: [[0, 15.5]] },
    pulse: { label: 'Pulse', hits: [[0, 3], [4, 3], [8, 3], [12, 3]] },
    eighths: { label: 'Eighths', hits: [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 1.5]) },
    offbeat: { label: 'Off-beat', hits: [[2, 1.4], [6, 1.4], [10, 1.4], [14, 1.4]] },
    push: { label: 'Push', hits: [[0, 2.6], [3, 2.6], [6, 3.6], [10, 1.8], [12, 3.6]] },
    arp: { label: 'Arpeggio', arp: true }
  };
  S.BASS_ROWS = [{ d: 101, label: '½ above next' }, { d: 7, label: 'Octave' }, { d: 6, label: '7th' }, { d: 5, label: '6th' }, { d: 4, label: '5th' }, { d: 3, label: '4th' }, { d: 2, label: '3rd' }, { d: 1, label: '2nd' }, { d: 0, label: 'Root' }, { d: 100, label: '½ below next' }];
  S.LEAD_DEGS = [8, 7, 6, 5, 4, 3, 2, 1, 0, -1, -2, -3];
  S.PROGS = {
    major: [['I', 'V', 'vi', 'IV'], ['vi', 'IV', 'I', 'V'], ['I', 'vi', 'IV', 'V'], ['IV', 'V', 'vi', 'I'], ['I', 'IV', 'vi', 'V'], ['ii', 'V', 'I', 'vi'], ['I', 'iii', 'IV', 'V'], ['IV', 'V', 'iii', 'vi'], ['I', 'bVII', 'IV', 'I'], ['I', 'V', 'IV', 'iv']],
    minor: [['i', 'VI', 'III', 'VII'], ['i', 'VII', 'VI', 'V'], ['i', 'iv', 'VI', 'V'], ['i', 'VI', 'iv', 'v'], ['i', 'iv', 'VII', 'III'], ['VI', 'VII', 'i', 'i'], ['i', 'v', 'VI', 'iv']],
    dorian: [['i', 'IV', 'i', 'IV'], ['i', 'ii', 'III', 'IV'], ['i', 'IV', 'VII', 'i']],
    mixolydian: [['I', 'VII', 'IV', 'I'], ['I', 'v', 'IV', 'I']],
    lydian: [['I', 'II', 'I', 'II'], ['I', 'II', 'vii', 'I']],
    phrygian: [['i', 'II', 'i', 'II'], ['i', 'II', 'III', 'II']]
  };

  S.blank = function () {
    return { v: 1, bpm: 100, swing: 0, key: 0, scale: 'major', prog: ['I', 'V', 'vi', 'IV'], drums: S.groove('backbeat'),
      chords: { style: 'block', patch: 'keys' }, bass: { patch: 'bass', bars: [[], [], [], []] }, lead: { patch: 'lead', bars: [[], [], [], []] },
      mix: { drums: 0.9, bass: 0.85, chords: 0.6, lead: 0.7 }, mute: {}, arr: [] };
  };
  S.demo = function () {
    const s = S.blank();
    s.bass.bars = S.gen.bass('eighths', s); s.lead.bars = S.gen.lead(s, { seed: 'demo' });
    return s;
  };

  // Make the bass and lead parts as many bars long as the chord progression (repeating what is there).
  S.fit = function (st) {
    const n = st.prog.length;
    ['bass', 'lead'].forEach(function (k) {
      const b = st[k].bars || [], m = b.length || 1, out = [];
      for (let i = 0; i < n; i++) out.push((b[i % m] || []).map(e => e.slice()));
      st[k].bars = out;
    });
    return st;
  };
  S.KEYS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // ---- from data to notes -------------------------------------------------------------------
  let cache = { key: '' };
  S.compile = function (st) {
    const key = [st.key, st.scale, st.prog.join(' ')].join('|');
    if (cache.key === key) return cache;
    let chords;
    try { chords = T.prog(st.prog, st.key, st.scale); } catch (e) { chords = T.prog(['I'], st.key, st.scale); }
    const voic = T.voiceAll(chords, 62), rels = chords.map(ch => T.chordScale(ch, st.key, st.scale));
    const roots = chords.map(ch => { const r = 36 + ch.rootPc; return r > 42 ? r - 12 : r; });
    cache = { key, chords, voic, rels, roots, tonic: st.key <= 5 ? 60 + st.key : 48 + st.key };
    return cache;
  };
  S.bassNote = function (c, b, deg) {
    const n = c.roots.length;
    if (deg >= 100) { let nx = c.roots[(b + 1) % n]; while (nx - c.roots[b] > 6) nx -= 12; while (c.roots[b] - nx > 6) nx += 12; return nx + (deg === 100 ? -1 : 1); }
    return c.roots[b] + T.relStep(c.rels[b], deg);
  };
  S.leadNote = (c, st, deg) => T.deg(c.tonic + 12, T.SCALES[st.scale] ? st.scale : 'major', deg);
  const HAT_VEL = [0.85, 0.45, 0.68, 0.5];
  // Everything that starts on one sixteenth step, as a list of plain notes: { tr, drum | midi | chord, len (steps), vel }
  S.stepNotes = function (st, step, bar, on) {
    const c = S.compile(st), n = c.chords.length, b = T.mod(bar, n), out = [];
    on = on || {};
    const live = k => on[k] !== 0 && on[k] !== false && !(st.mute && st.mute[k]);
    if (live('drums')) for (const r of S.DRUM_ROWS) {
      if ((st.drums[r] || E)[step] === 'x') out.push({ tr: 'drums', drum: r, len: 1, vel: r === 'hat' ? HAT_VEL[step % 4] : r === 'kick' ? 0.95 : r === 'ohat' ? 0.7 : 0.88 });
    }
    if (live('chords')) {
      const sty = S.CHORD_STYLES[st.chords.style] || S.CHORD_STYLES.block, v = c.voic[b];
      if (sty.arp) { if (step % 2 === 0) { const seq = [v[0], v[1], v[2], v[v.length - 1] === v[2] ? v[0] + 12 : v[v.length - 1], v[2], v[1]], k = (step / 2) % seq.length; out.push({ tr: 'chords', midi: seq[k], len: 1.8, vel: k === 0 ? 0.8 : 0.6 }); } }
      else for (const h of sty.hits) if (h[0] === step) out.push({ tr: 'chords', chord: v, len: h[1], vel: step === 0 ? 0.8 : 0.66 });
    }
    if (live('bass')) for (const e of (st.bass.bars[b] || [])) if (e[0] === step) out.push({ tr: 'bass', midi: S.bassNote(c, b, e[1]), len: e[2] || 1, vel: step % 4 === 0 ? 0.9 : 0.75 });
    if (live('lead')) for (const e of (st.lead.bars[b] || [])) if (e[0] === step) out.push({ tr: 'lead', midi: S.leadNote(c, st, e[1]), len: e[2] || 1, vel: step % 4 === 0 ? 0.85 : 0.7 });
    return out;
  };
  // tracks: one gain node per track, all feeding dest
  S.makeTracks = function (dest, st) {
    const ctx = dest.context, tr = {};
    S.TRACKS.forEach(k => { tr[k] = ctx.createGain(); tr[k].gain.value = st && st.mix && st.mix[k] != null ? st.mix[k] : 0.8; tr[k].connect(dest); });
    return tr;
  };
  S.playStep = function (st, step, bar, t, dur, tracks, on) {
    for (const n of S.stepNotes(st, step, bar, on)) {
      const dest = tracks[n.tr];
      if (n.drum) A.drum(n.drum, { t, vel: n.vel, dest });
      else if (n.chord) A.chord(n.chord, { t, dur: n.len * dur * 0.95, vel: n.vel, patch: st.chords.patch, dest });
      else A.note(n.midi, { t, dur: Math.max(0.05, n.len * dur * 0.92), vel: n.vel, patch: st[n.tr].patch || (n.tr === 'chords' ? st.chords.patch : 'keys'), dest });
    }
  };
  // The section playing at a given bar of the arrangement (null when the song has none).
  S.sectionAt = function (st, bar) {
    if (!st.arr || !st.arr.length) return null;
    return st.arr[Math.floor(bar / st.prog.length) % st.arr.length];
  };
  // A sequencer that plays the song returned by get(). o: { dest(), ui(step, bar), song: () => true to follow the arrangement, wire(tracks) }
  S.player = function (get, o) {
    o = o || {};
    let tracks = null;
    const seq = A.seq({
      bpm: get().bpm, steps: 16, div: 4,
      step(i, t, dur, bar, s) {
        const st = get(); s.bpm = st.bpm; s.swing = st.swing || 0;
        if (!tracks || tracks.drums.context !== A.ctx || tracks.dead || tracks.gen !== A.gen) seq.tracks();
        S.TRACKS.forEach(k => { const v = st.mix && st.mix[k] != null ? st.mix[k] : 0.8; if (Math.abs(tracks[k].gain.value - v) > 0.001) tracks[k].gain.setTargetAtTime(v, t, 0.02); });
        const sec = o.song && o.song() ? S.sectionAt(st, bar) : null;
        if (o.before) o.before(i, t, dur, bar, st, tracks);
        S.playStep(st, i, bar, t, dur, tracks, Object.assign({}, sec ? sec.on : null, o.on ? o.on() : null));
      },
      ui: o.ui, onstop: o.onstop
    });
    seq.tracks = function () {
      if (tracks && !tracks.dead && tracks.drums.context === A.ctx && tracks.gen === A.gen) return tracks;
      A.init();
      tracks = S.makeTracks(o.dest ? o.dest() : A.out, get()); tracks.gen = A.gen;
      if (o.wire) o.wire(tracks);
      return tracks;
    };
    seq.rewire = () => { if (tracks) tracks.dead = true; };
    return seq;
  };

  // ---- generators ---------------------------------------------------------------------------
  const G = S.gen = {};
  const bars = (st, fn) => st.prog.map((_, b) => fn(b));
  S.BASS_STYLES = {
    roots: { label: 'Long roots', make: () => [[0, 0, 14]] },
    pulse: { label: 'Quarter notes', make: () => [0, 4, 8, 12].map(s => [s, 0, 3]) },
    eighths: { label: 'Driving eighths', make: () => [0, 2, 4, 6, 8, 10, 12, 14].map(s => [s, 0, 2]) },
    rootfifth: { label: 'Root and fifth', make: () => [[0, 0, 4], [4, 4, 4], [8, 0, 4], [12, 4, 4]] },
    octaves: { label: 'Disco octaves', make: () => [0, 2, 4, 6, 8, 10, 12, 14].map((s, i) => [s, i % 2 ? 7 : 0, 1]) },
    offbeat: { label: 'House off-beat', make: () => [2, 6, 10, 14].map(s => [s, 0, 2]) },
    reggae: { label: 'Reggae', make: () => [[0, 0, 3], [3, 2, 1], [4, 4, 2], [10, 4, 1], [11, 2, 1], [12, 0, 3]] },
    funk: { label: 'Funk', make: () => [[0, 0, 2], [3, 0, 1], [6, 7, 1], [7, 6, 1], [10, 0, 1], [12, 4, 1], [14, 6, 1], [15, 7, 1]] },
    sequencer: { label: 'Sequencer sixteenths', make: () => [0, 0, 7, 0, 0, 7, 0, 7, 0, 0, 7, 0, 4, 7, 4, 7].map((d, s) => [s, d, 1]) },
    acid: { label: 'Acid line', make: () => [[0, 0, 1], [2, 0, 1], [3, 7, 1], [5, 0, 1], [6, 2, 1], [8, 0, 1], [10, 7, 1], [11, 0, 1], [13, 6, 1], [14, 0, 1]] },
    tresillo: { label: '3-3-2', make: () => [[0, 0, 3], [3, 0, 3], [6, 4, 2], [8, 0, 3], [11, 0, 3], [14, 4, 2]] },
    sub: { label: '808 sustain', make: () => [[0, 0, 6], [6, 0, 4], [11, 0, 2], [14, 7, 2]] },
    walking: { label: 'Walking', make: (b, st) => {
      const up = Math.random() < 0.5, mid = up ? [2, 4] : [T.pick([4, 2]), T.pick([2, 1])];
      return [[0, 0, 4], [4, mid[0], 4], [8, mid[1], 4], [12, T.pick([100, 100, 101]), 4]];
    } }
  };
  G.bass = (style, st) => bars(st, b => (S.BASS_STYLES[style] || S.BASS_STYLES.roots).make(b, st).map(e => e.slice()));
  // Bass that plays where the kick plays (and a little more).
  G.bassFromKick = function (st) {
    return bars(st, function () {
      const out = [];
      for (let s = 0; s < 16; s++) if (st.drums.kick[s] === 'x' || (s % 4 === 2 && Math.random() < 0.25)) out.push([s, s > 0 && Math.random() < 0.2 ? T.pick([4, 7]) : 0, 2]);
      for (let i = 0; i < out.length; i++) out[i][2] = Math.max(1, Math.min(3, (i + 1 < out.length ? out[i + 1][0] : 16) - out[i][0]));
      return out;
    });
  };
  G.prog = function (scale) {
    const pool = S.PROGS[scale] || S.PROGS[['minor', 'harmonic', 'minPent', 'blues', 'locrian'].includes(scale) ? 'minor' : 'major'];
    return T.pick(pool).slice();
  };
  G.drums = function () {
    const d = S.groove(T.pick(['backbeat', 'backbeat', 'four', 'boombap', 'dembow', 'funk', 'trap']));
    const flip = (row, s) => { const a = d[row].split(''); a[s] = a[s] === 'x' ? '.' : 'x'; d[row] = a.join(''); };
    for (let k = 0; k < 2; k++) if (Math.random() < 0.6) flip('kick', T.pick([3, 6, 7, 10, 11, 14]));
    if (Math.random() < 0.3) flip('snare', T.pick([7, 9, 15]));
    if (Math.random() < 0.3) flip('ohat', T.pick([2, 6, 10, 14]));
    return d;
  };
  const RHYTHMS = [                              // one-bar melodic rhythms: [step, length]
    [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]], [[0, 3], [3, 3], [6, 2], [8, 3], [11, 3], [14, 2]], [[0, 4], [4, 2], [6, 2], [8, 6]],
    [[2, 2], [4, 2], [6, 2], [8, 4], [12, 2]], [[0, 2], [3, 1], [4, 2], [7, 1], [8, 4], [14, 2]], [[0, 6], [6, 2], [8, 2], [10, 2], [12, 4]],
    [[0, 2], [2, 2], [4, 2], [6, 2], [8, 8]], [[4, 2], [6, 2], [8, 3], [11, 3], [14, 2]]
  ];
  // Melody by rule: a rhythm that repeats, chord notes on the strong beats, small steps in between, and a last note that comes home.
  // o: { steps: 0..1 how stepwise, repeat: 0..1 how often bar 1's rhythm returns, density }
  G.lead = function (st, o) {
    o = o || {};
    const c = S.compile(st), n = c.chords.length, sc = T.SCALES[st.scale] ? st.scale : 'major', len = T.steps(sc).length;
    const stepwise = o.steps == null ? 0.7 : o.steps, repeat = o.repeat == null ? 0.7 : o.repeat;
    const r0 = T.pick(RHYTHMS), r1 = T.pick(RHYTHMS);
    const pcOf = d => T.pc(T.deg(c.tonic, sc, d));
    let cur = T.pick([0, 2, 4]);
    const out = [];
    for (let b = 0; b < n; b++) {
      const rhythm = (b % 2 === 0 || Math.random() < repeat) ? (b === n - 1 && Math.random() < 0.5 ? r1 : r0) : r1, ch = c.chords[b], bar = [];
      rhythm.forEach(function (ev, i) {
        const strong = ev[0] % 4 === 0, lastNote = b === n - 1 && i === rhythm.length - 1;
        let cands = [];
        for (let d = -3; d <= 8; d++) {
          const dist = Math.abs(d - cur), tone = ch.pcs.includes(pcOf(d));
          if (lastNote && T.mod(d, len) !== 0 && b === n - 1) continue;
          let w = dist === 0 ? 0.6 : dist <= 1 ? 3 * stepwise + 0.4 : dist === 2 ? 1.4 : dist <= 4 ? (1 - stepwise) * 1.6 + 0.15 : 0.05;
          if (strong) w *= tone ? 3 : 0.25; else w *= tone ? 1.1 : 0.9;
          if (d > 6 || d < -2) w *= 0.5;
          cands.push([d, w]);
        }
        if (!cands.length) cands = [[0, 1]];
        cur = T.weighted(cands);
        bar.push([ev[0], cur, ev[1]]);
      });
      out.push(bar);
    }
    return out;
  };

  // ---- grid <-> events ----------------------------------------------------------------------
  S.toGrid = function (events, degs) {
    const g = degs.map(() => Array(16).fill(0));
    (events || []).forEach(e => { const r = degs.indexOf(e[1]); if (r >= 0 && e[0] >= 0 && e[0] < 16) g[r][e[0]] = e[2] || 1; });
    return g;
  };
  S.fromGrid = function (g, degs) {
    const out = [];
    for (let c = 0; c < 16; c++) for (let r = 0; r < g.length; r++) if (g[r][c]) out.push([c, degs[r], g[r][c]]);
    return out;
  };
  S.drumGrid = d => S.DRUM_ROWS.map(r => (d[r] || E).split('').map(ch => (ch === 'x' ? 1 : 0)));
  S.drumRows = g => { const d = {}; S.DRUM_ROWS.forEach((r, i) => { d[r] = g[i].map(v => (v ? 'x' : '.')).join(''); }); return d; };

  // ---- files and links ----------------------------------------------------------------------
  S.totalBars = (st, song) => st.prog.length * (song && st.arr && st.arr.length ? st.arr.length : 1);
  S.seconds = (st, song) => S.totalBars(st, song) * 16 * 60 / st.bpm / 4;
  S.renderWav = function (st, song) {
    const total = S.totalBars(st, song), dur = 60 / st.bpm / 4;
    return A.render(total * 16 * dur + 2.5, function (buses) {
      const tracks = S.makeTracks(buses.out, st);
      for (let bar = 0; bar < total; bar++) for (let i = 0; i < 16; i++) {
        const sec = song ? S.sectionAt(st, bar) : null;
        S.playStep(st, i, bar, 0.05 + (bar * 16 + i) * dur + (st.swing && i % 2 ? dur * st.swing : 0), dur, tracks, sec ? sec.on : null);
      }
    }).then(A.wav);
  };
  const GM = { kick: 36, snare: 38, hat: 42, ohat: 46, clap: 39 };
  // A standard MIDI file (format 1): tempo track, then drums, bass, chords and lead.
  S.midi = function (st, song) {
    const PPQ = 480, tick = PPQ / 4, total = S.totalBars(st, song);
    const tr = { drums: [], bass: [], chords: [], lead: [] };
    for (let bar = 0; bar < total; bar++) for (let i = 0; i < 16; i++) {
      const sec = song ? S.sectionAt(st, bar) : null, at = Math.round((bar * 16 + i + (st.swing && i % 2 ? st.swing : 0)) * tick);
      for (const n of S.stepNotes(st, i, bar, sec ? sec.on : null)) {
        const len = Math.max(30, Math.round(n.len * tick * 0.95)), vel = Math.round(T.clamp(n.vel, 0.1, 1) * 110);
        (n.drum ? [GM[n.drum]] : n.chord ? n.chord : [n.midi]).forEach(m => tr[n.tr].push({ at, m, vel, len: n.drum ? 60 : len }));
      }
    }
    const vlq = function (n) { const b = [n & 0x7f]; while ((n >>= 7)) b.unshift((n & 0x7f) | 0x80); return b; };
    const str = s => Array.from(s).map(ch => ch.charCodeAt(0) & 0x7f);
    const u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    const chunk = (id, data) => str(id).concat(u32(data.length), data);
    const usec = Math.round(60e6 / st.bpm);
    const out = chunk('MThd', [0, 1, 0, 5, PPQ >> 8, PPQ & 255]);
    const push = (data) => { for (const b of chunk('MTrk', data)) out.push(b); };
    push([0, 0xff, 0x03, 7].concat(str('Earworm'), [0, 0xff, 0x51, 3, (usec >> 16) & 255, (usec >> 8) & 255, usec & 255, 0, 0xff, 0x58, 4, 4, 2, 24, 8, 0, 0xff, 0x2f, 0]));
    const spec = { drums: [9, 0], bass: [1, 38], chords: [0, 4], lead: [2, 80] };
    S.TRACKS.forEach(function (k) {
      const ch = spec[k][0], ev = [];
      tr[k].forEach(n => { ev.push([n.at, 1, 0x90 | ch, n.m, n.vel]); ev.push([n.at + n.len, 0, 0x80 | ch, n.m, 0]); });
      ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      const name = k.charAt(0).toUpperCase() + k.slice(1);
      let d = [0, 0xff, 0x03, name.length].concat(str(name), [0, 0xc0 | ch, spec[k][1]]), last = 0;
      ev.forEach(e => { d = d.concat(vlq(e[0] - last), [e[2], e[3], e[4]]); last = e[0]; });
      push(d.concat([0, 0xff, 0x2f, 0]));
    });
    return new Uint8Array(out);
  };
  // A song from anywhere (a link, a file) is cleaned before use: only known fields, known values, sane ranges.
  S.clean = function (x) {
    const st = S.blank();
    if (!x || typeof x !== 'object') return st;
    const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? T.clamp(v, a, b) : d);
    st.bpm = Math.round(num(x.bpm, 40, 220, 100)); st.swing = num(x.swing, 0, 0.5, 0); st.key = Math.round(num(x.key, 0, 11, 0));
    if (typeof x.scale === 'string' && T.SCALES[x.scale]) st.scale = x.scale;
    if (Array.isArray(x.prog)) { const p = x.prog.slice(0, 12).filter(r => { try { T.parseRoman(r, 0, st.scale); return typeof r === 'string' && r.length < 12; } catch (e) { return false; } }); if (p.length) st.prog = p; }
    if (x.drums && typeof x.drums === 'object') S.DRUM_ROWS.forEach(r => { if (typeof x.drums[r] === 'string' && /^[x.]{16}$/.test(x.drums[r])) st.drums[r] = x.drums[r]; });
    if (x.chords && S.CHORD_STYLES[x.chords.style]) st.chords.style = x.chords.style;
    if (x.chords && A && A.PATCHES[x.chords.patch]) st.chords.patch = x.chords.patch;
    const evs = function (src, lo, hi, extra) {
      return st.prog.map(function (_, b) {
        const bar = src && Array.isArray(src.bars) && Array.isArray(src.bars[b]) ? src.bars[b] : [];
        return bar.slice(0, 16).filter(e => Array.isArray(e) && e.length >= 2 && e[0] === (e[0] | 0) && e[0] >= 0 && e[0] < 16 && e[1] === (e[1] | 0) && ((e[1] >= lo && e[1] <= hi) || (extra && extra.includes(e[1]))))
          .map(e => [e[0], e[1], Math.round(num(e[2], 1, 16, 1))]);
      });
    };
    st.bass.bars = evs(x.bass, -7, 14, [100, 101]); st.lead.bars = evs(x.lead, -7, 14);
    ['bass', 'lead'].forEach(k => { if (x[k] && A && A.PATCHES[x[k].patch]) st[k].patch = x[k].patch; });
    S.TRACKS.forEach(k => { if (x.mix) st.mix[k] = num(x.mix[k], 0, 1, st.mix[k]); if (x.mute && x.mute[k]) st.mute[k] = 1; });
    if (Array.isArray(x.arr)) st.arr = x.arr.slice(0, 12).map(function (s) {
      const on = {}; S.TRACKS.forEach(k => { on[k] = s && s.on && s.on[k] ? 1 : 0; });
      return { name: String((s && s.name) || 'Part').replace(/[^\w -]/g, '').slice(0, 14) || 'Part', on };
    });
    return st;
  };
  S.encode = st => btoa(JSON.stringify(st)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  S.decode = function (s) {
    try { return S.clean(JSON.parse(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))); } catch (e) { return null; }
  };
})();
