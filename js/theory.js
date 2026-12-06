// EW.T — music theory as plain arithmetic. No DOM, no audio: this file also runs in Node for the tests.
// Pitches are MIDI numbers (60 = middle C, 69 = A 440 Hz). A pitch class (pc) is a MIDI number mod 12.
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EW = root.EW = root.EW || {};
  const T = EW.T = {};

  const SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
  const mod = (n, m) => ((n % m) + m) % m;
  T.mod = mod;
  T.clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  T.pc = m => mod(Math.round(m), 12);
  T.name = (m, flats) => (flats ? FLAT : SHARP)[T.pc(m)];
  T.nameOct = (m, flats) => T.name(m, flats) + (Math.floor(m / 12) - 1);
  T.freq = m => 440 * Math.pow(2, (m - 69) / 12);
  T.fromFreq = f => 69 + 12 * Math.log2(f / 440);

  // ---- scales -------------------------------------------------------------------------------
  // parent: where the scale's tonic sits inside its parent major scale (used for spelling and key signatures)
  T.SCALES = {
    major: { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11], parent: 0 },
    minor: { name: 'Minor', steps: [0, 2, 3, 5, 7, 8, 10], parent: 9 },
    dorian: { name: 'Dorian', steps: [0, 2, 3, 5, 7, 9, 10], parent: 2 },
    phrygian: { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10], parent: 4 },
    lydian: { name: 'Lydian', steps: [0, 2, 4, 6, 7, 9, 11], parent: 5 },
    mixolydian: { name: 'Mixolydian', steps: [0, 2, 4, 5, 7, 9, 10], parent: 7 },
    locrian: { name: 'Locrian', steps: [0, 1, 3, 5, 6, 8, 10], parent: 11 },
    harmonic: { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11], parent: 9 },
    majPent: { name: 'Major pentatonic', steps: [0, 2, 4, 7, 9], parent: 0 },
    minPent: { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10], parent: 9 },
    blues: { name: 'Blues', steps: [0, 3, 5, 6, 7, 10], parent: 9 }
  };
  T.steps = id => T.SCALES[id].steps;
  T.scale = (tonicPc, id) => T.steps(id).map(s => mod(tonicPc + s, 12));
  // The d-th note of a scale (0 = tonic). d may be negative or run past the octave.
  T.deg = function (tonicMidi, id, d) {
    const st = T.steps(id), n = st.length;
    return tonicMidi + 12 * Math.floor(d / n) + st[mod(d, n)];
  };
  T.scaleRun = (tonicMidi, id, count) => Array.from({ length: count }, (_, i) => T.deg(tonicMidi, id, i));
  T.parentMajor = (tonicPc, id) => mod(tonicPc - T.SCALES[id].parent, 12);
  // Sharps (positive) or flats (negative) in the key signature of a major key.
  T.keySig = majorPc => { const n = mod(majorPc * 7, 12); return n <= 6 ? n : n - 12; };
  T.useFlats = (tonicPc, id) => T.keySig(T.parentMajor(tonicPc, id || 'major')) < 0;
  T.keyName = (tonicPc, id) => T.name(tonicPc, T.useFlats(tonicPc, id)) + ' ' + T.SCALES[id].name.toLowerCase();

  // ---- intervals ----------------------------------------------------------------------------
  T.INTERVALS = [
    { semi: 0, short: 'P1', name: 'Unison', feel: 'the same note' },
    { semi: 1, short: 'm2', name: 'Minor 2nd', feel: 'tense, biting' },
    { semi: 2, short: 'M2', name: 'Major 2nd', feel: 'a step, neutral' },
    { semi: 3, short: 'm3', name: 'Minor 3rd', feel: 'sad, soft' },
    { semi: 4, short: 'M3', name: 'Major 3rd', feel: 'bright, happy' },
    { semi: 5, short: 'P4', name: 'Perfect 4th', feel: 'open, a call' },
    { semi: 6, short: 'TT', name: 'Tritone', feel: 'restless, spooky' },
    { semi: 7, short: 'P5', name: 'Perfect 5th', feel: 'strong, hollow' },
    { semi: 8, short: 'm6', name: 'Minor 6th', feel: 'bittersweet' },
    { semi: 9, short: 'M6', name: 'Major 6th', feel: 'warm, hopeful' },
    { semi: 10, short: 'm7', name: 'Minor 7th', feel: 'bluesy, unresolved' },
    { semi: 11, short: 'M7', name: 'Major 7th', feel: 'dreamy, sharp' },
    { semi: 12, short: 'P8', name: 'Octave', feel: 'the same note, higher' }
  ];

  // ---- chords -------------------------------------------------------------------------------
  T.CHORDS = {
    maj: { name: 'major', sym: '', iv: [0, 4, 7] },
    min: { name: 'minor', sym: 'm', iv: [0, 3, 7] },
    dim: { name: 'diminished', sym: '°', iv: [0, 3, 6] },
    aug: { name: 'augmented', sym: '+', iv: [0, 4, 8] },
    sus2: { name: 'suspended 2nd', sym: 'sus2', iv: [0, 2, 7] },
    sus4: { name: 'suspended 4th', sym: 'sus4', iv: [0, 5, 7] },
    five: { name: 'power chord', sym: '5', iv: [0, 7] },
    maj7: { name: 'major 7th', sym: 'maj7', iv: [0, 4, 7, 11] },
    dom7: { name: 'dominant 7th', sym: '7', iv: [0, 4, 7, 10] },
    min7: { name: 'minor 7th', sym: 'm7', iv: [0, 3, 7, 10] },
    m7b5: { name: 'half-diminished', sym: 'ø7', iv: [0, 3, 6, 10] },
    dim7: { name: 'diminished 7th', sym: '°7', iv: [0, 3, 6, 9] },
    six: { name: 'major 6th', sym: '6', iv: [0, 4, 7, 9] },
    min6: { name: 'minor 6th', sym: 'm6', iv: [0, 3, 7, 9] },
    add9: { name: 'add 9', sym: 'add9', iv: [0, 4, 7, 14] },
    madd9: { name: 'minor add 9', sym: 'm(add9)', iv: [0, 3, 7, 14] },
    maj9: { name: 'major 9th', sym: 'maj9', iv: [0, 4, 7, 11, 14] },
    min9: { name: 'minor 9th', sym: 'm9', iv: [0, 3, 7, 10, 14] },
    dom9: { name: 'dominant 9th', sym: '9', iv: [0, 4, 7, 10, 14] }
  };
  T.chord = (rootMidi, type) => T.CHORDS[type].iv.map(i => rootMidi + i);
  T.chordPcs = (rootPc, type) => T.CHORDS[type].iv.map(i => mod(rootPc + i, 12));
  T.chordName = (rootPc, type, flats) => T.name(rootPc, flats) + T.CHORDS[type].sym;
  T.typeOf = function (intervals) {            // intervals above the root, e.g. [0,4,7]
    const key = intervals.map(i => mod(i, 12)).join(',');
    for (const id in T.CHORDS) if (T.CHORDS[id].iv.map(i => mod(i, 12)).join(',') === key) return id;
    return null;
  };

  const NUM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const ROMAN_SUFFIX = { maj: '', min: '', dim: '°', aug: '+', maj7: 'maj7', dom7: '7', min7: '7', m7b5: 'ø7', dim7: '°7' };
  T.roman = function (deg, type) {
    const minorish = ['min', 'dim', 'min7', 'm7b5', 'dim7', 'min6', 'min9', 'madd9'].includes(type);
    const sfx = type in ROMAN_SUFFIX ? ROMAN_SUFFIX[type] : T.CHORDS[type].sym.replace(/^m(?!aj)/, '');
    return (minorish ? NUM[deg].toLowerCase() : NUM[deg]) + sfx;
  };
  function mk(rootPc, type, roman, flats, deg) {
    return { rootPc: mod(rootPc, 12), type, roman, deg, pcs: T.chordPcs(rootPc, type), name: T.chordName(rootPc, type, flats) };
  }
  // The chord built on degree deg (0..6) of a seven-note scale by stacking thirds.
  T.diatonic = function (tonicPc, id, deg, seventh) {
    const st = T.steps(id), at = d => st[mod(d, 7)] + 12 * Math.floor(d / 7);
    const base = at(deg), iv = [0, at(deg + 2) - base, at(deg + 4) - base];
    if (seventh) iv.push(at(deg + 6) - base);
    const type = T.typeOf(iv) || (iv[1] === 3 ? 'min' : 'maj');
    return mk(tonicPc + base, type, T.roman(deg, type), T.useFlats(tonicPc, id), deg);
  };
  T.diatonicAll = (tonicPc, id, seventh) => [0, 1, 2, 3, 4, 5, 6].map(d => T.diatonic(tonicPc, id, d, seventh));

  const SUFFIX = {
    '': ['maj', 'min'], '°': ['dim', 'dim'], 'dim': ['dim', 'dim'], '+': ['aug', 'aug'], 'aug': ['aug', 'aug'],
    '7': ['dom7', 'min7'], 'maj7': ['maj7', 'maj7'], 'ø7': ['m7b5', 'm7b5'], 'ø': ['m7b5', 'm7b5'], '°7': ['dim7', 'dim7'], 'dim7': ['dim7', 'dim7'],
    'sus2': ['sus2', 'sus2'], 'sus4': ['sus4', 'sus4'], '5': ['five', 'five'], '6': ['six', 'min6'],
    'add9': ['add9', 'madd9'], '9': ['dom9', 'min9'], 'maj9': ['maj9', 'maj9']
  };
  const RN = '(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)';
  const RE = new RegExp('^([b♭#♯]?)' + RN + '(.*?)(?:/([b♭#♯]?)' + RN + ')?$');
  // Roman numeral -> chord. Numerals count the degrees of the given scale ('VI' in a minor key is the chord on its 6th note).
  // Accepts 'I', 'vi', 'bVII', 'V7', 'ii7', 'Imaj7', 'vii°', 'iiø7', 'IVsus4', and secondary dominants such as 'V7/vi'.
  T.parseRoman = function (str, tonicPc, id) {
    tonicPc = tonicPc || 0; id = id || 'major';
    const m = RE.exec(String(str).trim());
    if (!m) throw new Error('Not a roman numeral: ' + str);
    const st = T.steps(id).length === 7 ? T.steps(id) : T.steps('major');
    const acc = a => (a === 'b' || a === '♭') ? -1 : (a === '#' || a === '♯') ? 1 : 0;
    const deg = NUM.indexOf(m[2].toUpperCase()), upper = m[2] === m[2].toUpperCase();
    const pair = SUFFIX[m[3]];
    if (!pair) throw new Error('Unknown chord suffix: ' + m[3]);
    let rootPc;
    if (m[5]) {                                   // X/Y: degree X of the major key whose tonic is the root of Y
      const target = tonicPc + st[NUM.indexOf(m[5].toUpperCase())] + acc(m[4]);
      rootPc = target + T.steps('major')[deg] + acc(m[1]);
    } else rootPc = tonicPc + st[deg] + acc(m[1]);
    const type = pair[upper ? 0 : 1];
    const pretty = String(str).trim().replace(/b(?=[IViv])/g, '♭').replace(/#/g, '♯');
    return mk(rootPc, type, pretty, T.useFlats(tonicPc, id) || /[b♭]/.test(m[1]), deg);
  };
  T.prog = (list, tonicPc, id) => (Array.isArray(list) ? list : String(list).trim().split(/\s+/)).map(r => T.parseRoman(r, tonicPc, id));

  // What a chord does in its key: T = home, S = away, D = tension.
  T.FUNCTION = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];

  // ---- voicing ------------------------------------------------------------------------------
  // Close-position voicings of a set of pitch classes whose lowest note is near `center`: one per inversion and octave.
  function candidates(pcs, center) {
    const out = [], n = pcs.length;
    for (let inv = 0; inv < n; inv++) {
      const rot = pcs.slice(inv).concat(pcs.slice(0, inv));
      for (let oct = -1; oct <= 1; oct++) {
        let base = Math.floor(center / 12) * 12 + oct * 12 + rot[0];
        const v = [base];
        for (let i = 1; i < n; i++) { let x = Math.floor(v[i - 1] / 12) * 12 + rot[i]; if (x <= v[i - 1]) x += 12; v.push(x); }
        out.push(v);
      }
    }
    return out;
  }
  const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
  // Total distance the voices travel from chord a to chord b (each note of b goes to its nearest note of a).
  T.motion = function (a, b) {
    if (a.length === b.length) { const x = a.slice().sort((p, q) => p - q), y = b.slice().sort((p, q) => p - q); return x.reduce((s, v, i) => s + Math.abs(v - y[i]), 0); }
    return b.reduce((s, v) => s + Math.min.apply(null, a.map(u => Math.abs(u - v))), 0);
  };
  // The voicing of `pcs` that moves least from `prev` (or sits nearest `center` when there is no previous chord).
  T.voice = function (pcs, prev, center) {
    center = center || 60;
    const c = candidates(pcs.map(p => mod(p, 12)), prev ? mean(prev) : center);
    let best = c[0], cost = Infinity;
    for (const v of c) {
      const k = prev ? T.motion(prev, v) + Math.abs(mean(v) - center) * 0.15 : Math.abs(mean(v) - center);
      if (k < cost) { cost = k; best = v; }
    }
    return best;
  };
  T.voiceAll = function (chords, center) { let prev = null; return chords.map(ch => (prev = T.voice(ch.pcs, prev, center))); };
  // Root position starting at the first root at or above `low`.
  T.rootPos = function (ch, low) { let r = Math.floor(low / 12) * 12 + ch.rootPc; if (r < low) r += 12; return T.chord(r, ch.type); };
  // Root position, 1st or 2nd inversion (inv = 0, 1, 2...) with the bottom note at or above `low`.
  T.inversion = function (ch, inv, low) {
    const v = T.rootPos(ch, low - 12);
    for (let i = 0; i < inv; i++) v.push(v.shift() + 12);
    while (v[0] < low) for (let i = 0; i < v.length; i++) v[i] += 12;
    while (v[0] >= low + 12) for (let i = 0; i < v.length; i++) v[i] -= 12;
    return v;
  };
  // A seven-note scale to play over a chord: the key's scale, bent where needed to hold the chord's notes, starting on the chord's root.
  T.chordScale = function (ch, tonicPc, id) {
    const st = T.steps(id).length === 7 ? id : (id === 'majPent' ? 'major' : 'minor');
    const sc = T.scale(tonicPc, st);
    for (const pc of ch.pcs) if (!sc.includes(pc)) {
      let i = sc.indexOf(mod(pc + 1, 12)); if (i < 0 || ch.pcs.includes(sc[i])) i = sc.indexOf(mod(pc - 1, 12));
      if (i >= 0 && !ch.pcs.includes(sc[i])) sc[i] = pc;
    }
    if (!sc.includes(ch.rootPc)) return T.CHORDS[ch.type].iv[1] === 3 ? T.steps('minor').slice() : T.steps('major').slice();
    const rel = sc.map(pc => mod(pc - ch.rootPc, 12)).sort((a, b) => a - b);
    return rel;                                   // semitones above the chord root, ascending, rel[0] === 0
  };
  T.relStep = (rel, d) => 12 * Math.floor(d / rel.length) + rel[mod(d, rel.length)];

  // ---- rhythm -------------------------------------------------------------------------------
  // Euclidean rhythm E(k, n): k hits spread as evenly as possible over n steps (Bjorklund's algorithm).
  T.euclid = function (k, n, rot) {
    k = Math.max(0, Math.min(n, k | 0)); n = n | 0;
    let out;
    if (k === 0) out = Array(n).fill(0);
    else if (k === n) out = Array(n).fill(1);
    else {
      let a = Array.from({ length: k }, () => [1]), b = Array.from({ length: n - k }, () => [0]);
      while (b.length > 1) {
        const m = Math.min(a.length, b.length), na = [];
        for (let i = 0; i < m; i++) na.push(a[i].concat(b[i]));
        const rest = a.length > m ? a.slice(m) : b.slice(m);
        a = na; b = rest;
      }
      out = [].concat.apply([], a.concat(b));
    }
    rot = mod(rot || 0, n || 1);
    return out.slice(rot).concat(out.slice(0, rot));
  };
  T.EUCLID_NAMES = {
    '2,4': 'The plainest rock pulse', '3,4': 'Cumbia (Colombia)', '4,4': 'Four on the floor', '2,5': 'Five-beat lilt, as in “Take Five”',
    '4,7': 'Râčenica, a Bulgarian folk dance', '3,8': 'Tresillo (Cuba), the 3-3-2 behind half of pop', '5,8': 'Cinquillo (Cuba)',
    '4,8': 'Straight beats', '4,16': 'Four on the floor', '8,16': 'Straight eighths', '7,12': 'West African bell pattern (Ewe drumming, shifted)',
    '5,16': 'Bossa nova (shifted)', '4,12': 'Four beats of triplets', '3,12': 'A slow waltz pulse', '6,12': 'Straight six'
  };
  // 0 = on a beat, 1 = the "and", 2 = the "e" or "a" (16-step bar, 4 steps per beat)
  T.stepWeight = (i, div) => { div = div || 4; const r = mod(i, div); return r === 0 ? 0 : (div % 2 === 0 && r === div / 2) ? 1 : 2; };
  T.COUNT16 = ['1', 'e', '&', 'a', '2', 'e', '&', 'a', '3', 'e', '&', 'a', '4', 'e', '&', 'a'];

  // ---- small helpers ------------------------------------------------------------------------
  T.rand = (a, b) => a + Math.random() * (b - a);
  // How many steps of a step grid go on one line when a line is `room` wide and a step must be at least `min` wide (W.grid).
  // All of them if they fit; otherwise whole beats, as many as fit, shared evenly between the lines.
  T.perLine = function (steps, beat, room, gap, min) {
    const fits = n => (room - gap * n) / n >= min;
    if (fits(steps)) return steps;
    let most = beat;
    for (let n = beat; n < steps; n += beat) if (fits(n)) most = n;
    return Math.min(steps, Math.ceil(steps / Math.ceil(steps / most) / beat) * beat);
  };
  T.randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  T.pick = arr => arr[Math.floor(Math.random() * arr.length)];
  T.weighted = function (pairs) {               // [[value, weight], ...]
    let s = 0; for (const p of pairs) s += p[1];
    let r = Math.random() * s;
    for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; }
    return pairs[pairs.length - 1][0];
  };
  T.shuffle = function (arr) { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
})();
