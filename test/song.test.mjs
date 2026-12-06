// A song is plain data. These tests cover what is done with it away from the sound card: notes, MIDI, links, cleaning.
import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('../js/theory.js');
await import('../js/song.js');
const { T, S } = globalThis.EW;

test('a blank song and the demo are well formed', () => {
  for (const st of [S.blank(), S.demo()]) {
    assert.equal(st.prog.length, 4);
    assert.equal(st.bass.bars.length, 4);
    assert.equal(st.lead.bars.length, 4);
    for (const r of S.DRUM_ROWS) assert.match(st.drums[r], /^[x.]{16}$/);
    assert.deepEqual(S.clean(st), st);                       // cleaning a good song changes nothing
  }
});

test('step 1 of the demo holds a kick, a chord and a bass note', () => {
  const notes = S.stepNotes(S.demo(), 0, 0);
  assert.ok(notes.some(n => n.drum === 'kick'));
  assert.deepEqual(notes.find(n => n.chord).chord, [60, 64, 67]);
  assert.equal(notes.find(n => n.tr === 'bass').midi, 36);
  assert.equal(S.stepNotes(S.demo(), 0, 0, { drums: 0, chords: 0, bass: 0, lead: 0 }).length, 0);
});

test('the bass follows the chords', () => {
  const st = S.blank(); st.bass.bars = S.gen.bass('roots', st);
  const c = S.compile(st);
  assert.deepEqual(st.prog.map((_, b) => T.pc(S.bassNote(c, b, 0))), [0, 7, 9, 5]);       // C G A F
  assert.equal(S.bassNote(c, 0, 100), c.roots[1] - 1);       // the approach note sits a semitone under the next root
});

test('every bass style and groove is valid', () => {
  const st = S.blank();
  for (const id of Object.keys(S.BASS_STYLES)) for (const bar of S.gen.bass(id, st)) for (const e of bar) assert.ok(e[0] >= 0 && e[0] < 16 && e[2] >= 1, id);
  for (const id of Object.keys(S.GROOVES)) for (const r of S.DRUM_ROWS) assert.match(S.groove(id)[r], /^[x.]{16}$/, id);
  for (const scale of Object.keys(S.PROGS)) for (const p of S.PROGS[scale]) assert.equal(T.prog(p, 0, scale).length, p.length);
});

test('generated melodies stay in range and end on the home note', () => {
  for (let i = 0; i < 30; i++) {
    const st = S.blank(), bars = S.gen.lead(st), last = bars[3][bars[3].length - 1];
    assert.equal(bars.length, 4);
    assert.equal(T.mod(last[1], 7), 0);
    for (const bar of bars) for (const e of bar) assert.ok(e[1] >= -3 && e[1] <= 8);
  }
});

test('MIDI export is a format-1 file with five tracks', () => {
  const bytes = S.midi(S.demo()), text = String.fromCharCode(...bytes);
  assert.equal(text.slice(0, 4), 'MThd');
  assert.deepEqual([...bytes.slice(8, 14)], [0, 1, 0, 5, 1, 224]);                         // format 1, 5 tracks, 480 ticks per beat
  assert.equal(text.split('MTrk').length - 1, 5);
  let at = 14;                                              // every track's length field must add up to the file size
  for (let i = 0; i < 5; i++) at += 8 + ((bytes[at + 4] << 24) | (bytes[at + 5] << 16) | (bytes[at + 6] << 8) | bytes[at + 7]);
  assert.equal(at, bytes.length);
});

test('an arrangement changes the length and silences layers', () => {
  const st = S.demo();
  st.arr = [{ name: 'Intro', on: { drums: 0, bass: 0, chords: 1, lead: 0 } }, { name: 'Chorus', on: { drums: 1, bass: 1, chords: 1, lead: 1 } }];
  assert.equal(S.totalBars(st, true), 8);
  assert.equal(S.totalBars(st, false), 4);
  assert.equal(S.sectionAt(st, 5).name, 'Chorus');
  assert.ok(S.midi(st, true).length > S.midi(st, false).length);
});

test('songs survive a trip through a link', () => {
  const st = S.demo(); st.bpm = 116; st.key = 9; st.prog = ['ii7', 'IV', 'vi7', 'V']; st.arr = [{ name: 'Verse', on: { drums: 1, bass: 1, chords: 1, lead: 0 } }];
  const code = S.encode(st);
  assert.match(code, /^[A-Za-z0-9_-]+$/);
  assert.deepEqual(S.decode(code), S.clean(st));
  assert.equal(S.decode('not a song'), null);
});

test('songs from outside are cleaned', () => {
  const bad = S.clean({ bpm: 9999, swing: 'lots', key: -4, scale: 'nope', prog: ['I', '<script>', 'zz', 'V'], drums: { kick: 'xx', snare: '....x.......x...' },
    bass: { patch: 'evil', bars: [[[0, 0, 2], [99, 0, 1], ['a', 'b'], [4, 500, 1]]] }, mix: { drums: 7 }, arr: [{ name: '<b>Drop</b> it!!', on: { drums: 'yes' } }], extra: 'ignored' });
  assert.equal(bad.bpm, 220);
  assert.equal(bad.swing, 0);
  assert.equal(bad.key, 0);
  assert.equal(bad.scale, 'major');
  assert.deepEqual(bad.prog, ['I', 'V']);
  assert.equal(bad.drums.kick, S.blank().drums.kick);
  assert.equal(bad.drums.snare, '....x.......x...');
  assert.deepEqual(bad.bass.bars[0], [[0, 0, 2]]);
  assert.equal(bad.bass.patch, 'bass');
  assert.equal(bad.mix.drums, 1);
  assert.equal(bad.arr[0].name, 'bDropb it');
  assert.deepEqual(bad.arr[0].on, { drums: 1, bass: 0, chords: 0, lead: 0 });
  assert.equal(bad.extra, undefined);
  assert.deepEqual(S.clean(null), S.blank());
  assert.deepEqual(S.clean('text'), S.blank());
});

test('fit makes the parts as long as the chord loop', () => {
  const st = S.demo(); st.prog = ['I', 'IV', 'V', 'I', 'vi', 'IV'];
  S.fit(st);
  assert.equal(st.bass.bars.length, 6);
  assert.deepEqual(st.bass.bars[4], st.bass.bars[0]);
  st.prog = ['I', 'V']; S.fit(st);
  assert.equal(st.lead.bars.length, 2);
});
