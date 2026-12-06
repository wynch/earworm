// The theory engine is plain arithmetic, so it is tested without a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('../js/theory.js');
const T = globalThis.EW.T;

test('a step grid is cut into lines of whole beats when its steps get too narrow', () => {
  assert.equal(T.perLine(16, 4, 800, 3, 24), 16);            // a wide screen: one line
  assert.equal(T.perLine(16, 4, 277, 3, 24), 8);             // a phone: two lines of two beats
  assert.equal(T.perLine(16, 4, 222, 3, 24), 8);             // a small phone still holds two beats a line
  assert.equal(T.perLine(16, 4, 150, 3, 24), 4);             // very narrow: one beat a line
  assert.equal(T.perLine(32, 4, 277, 3, 24), 8);
  assert.equal(T.perLine(12, 1, 277, 3, 24), 6);             // twelve song parts: two even lines, not ten and two
  assert.equal(T.perLine(7, 1, 277, 3, 24), 7);
  assert.equal(T.perLine(8, 2, 120, 3, 24), 4);
  assert.equal(T.perLine(4, 1, 40, 3, 24), 1);               // never fewer than one beat
  for (const steps of [4, 8, 12, 16, 32]) for (const room of [60, 150, 277, 500, 900]) {
    const n = T.perLine(steps, 4, room, 3, 24);
    assert.ok(n >= 4 && n <= Math.max(4, steps) && n % 4 === 0, steps + ' steps in ' + room);
  }
});

test('notes and frequencies', () => {
  assert.equal(T.freq(69), 440);
  assert.equal(Math.round(T.freq(81)), 880);                 // an octave up doubles the frequency
  assert.equal(Math.round(T.fromFreq(261.63)), 60);
  assert.equal(T.nameOct(60), 'C4');
  assert.equal(T.name(61), 'C♯');
  assert.equal(T.name(61, true), 'D♭');
});

test('scales', () => {
  assert.deepEqual(T.scale(0, 'major'), [0, 2, 4, 5, 7, 9, 11]);
  assert.deepEqual(T.scale(9, 'minor'), [9, 11, 0, 2, 4, 5, 7]);   // A minor shares its notes with C major
  assert.equal(T.deg(60, 'major', 7), 72);
  assert.equal(T.deg(60, 'major', -1), 59);
  assert.equal(T.keySig(7), 1);                              // G major: one sharp
  assert.equal(T.keySig(5), -1);                             // F major: one flat
});

test('chords', () => {
  assert.deepEqual(T.chord(60, 'maj'), [60, 64, 67]);
  assert.equal(T.typeOf([0, 3, 7]), 'min');
  assert.equal(T.typeOf([0, 3, 6]), 'dim');
  assert.equal(T.typeOf([0, 4, 7, 10]), 'dom7');
  assert.equal(T.chordName(10, 'maj', true), 'B♭');
});

test('the seven chords of a key', () => {
  assert.deepEqual(T.diatonicAll(0, 'major').map(c => c.roman), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°']);
  assert.deepEqual(T.diatonicAll(0, 'major').map(c => c.name), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°']);
  assert.deepEqual(T.diatonicAll(9, 'minor').map(c => c.type), ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj']);
  assert.equal(T.diatonic(0, 'major', 4, true).type, 'dom7');
});

test('roman numerals', () => {
  assert.equal(T.parseRoman('vi', 0, 'major').name, 'Am');
  assert.equal(T.parseRoman('bVII', 0, 'major').rootPc, 10);
  assert.equal(T.parseRoman('V7/vi', 0, 'major').name, 'E7');
  assert.equal(T.parseRoman('VI', 0, 'minor').rootPc, 8);     // numerals count the degrees of the scale in use
  assert.equal(T.parseRoman('ii7', 9, 'major').name, 'Bm7');  // the first chord of the "Get Lucky" loop in A
  assert.throws(() => T.parseRoman('H', 0, 'major'));
  // every chord the engine can name must be readable back
  for (const id of ['major', 'minor', 'dorian', 'mixolydian', 'phrygian', 'lydian', 'harmonic'])
    for (const seventh of [false, true]) for (const c of T.diatonicAll(2, id, seventh)) assert.equal(T.parseRoman(c.roman, 2, id).rootPc, c.rootPc, id + ' ' + c.roman);
});

test('voice leading moves less than root position', () => {
  const chords = T.prog('I V vi IV', 0, 'major'), smooth = T.voiceAll(chords, 62), blocky = chords.map(c => T.rootPos(c, 55));
  const total = v => v.slice(1).reduce((s, x, i) => s + T.motion(v[i], x), 0);
  assert.ok(total(smooth) < total(blocky));
  for (const [i, v] of smooth.entries()) assert.deepEqual([...new Set(v.map(T.pc))].sort(), [...chords[i].pcs].sort());
  assert.deepEqual(T.inversion(chords[0], 1, 60).map(T.pc), [4, 7, 0]);
});

test('Euclidean rhythms', () => {
  const s = (k, n) => T.euclid(k, n).map(v => (v ? 'x' : '.')).join('');
  assert.equal(s(3, 8), 'x..x..x.');                         // tresillo
  assert.equal(s(5, 8), 'x.xx.xx.');                         // cinquillo
  assert.equal(s(4, 16), 'x...x...x...x...');                // four on the floor
  assert.equal(T.euclid(7, 12).filter(Boolean).length, 7);
  assert.equal(T.euclid(0, 8).filter(Boolean).length, 0);
});
