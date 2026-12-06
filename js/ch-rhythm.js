// Chapter 1: Rhythm.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const HATV = [0.85, 0.45, 0.68, 0.5];
  const tempo = (row, seq, min, max) => W.slider(row, { label: 'Tempo', min: min || 60, max: max || 180, value: seq.bpm, unit: 'BPM', onInput(v) { seq.bpm = v; } });

  EW.chapter({
    id: 'rhythm', world: 'compose', title: 'Rhythm', tagline: 'Time, cut into pieces', icon: '🥁', color: 'coral',
    lessons: [
      {
        id: 'pulse', title: 'Find the pulse',
        intro: '<p>Before any note, there is <b>time</b>. Nearly all music hangs on a steady <em>pulse</em>: the thing your foot taps without asking you. How fast it goes is the <em>tempo</em>, counted in beats per minute (BPM).</p><p>60 BPM is one beat a second: a slow ballad. Around 90 you get head-nod hip-hop, 120 is the pop and house sweet spot, and 174 is drum and bass.</p>',
        mission: 'Tap along with the click: eight taps in a row on the beat.',
        tip: 'Pick the tempo before anything else. The same notes at 80 and at 128 BPM are two different songs.',
        heard: [['Daft Punk, “Da Funk”, “Get Lucky”, “One More Time”', 'About 111, 116 and 123 BPM. Tap along to each: a dozen BPM is the distance between a strut, a stroll and a sprint.'], ['Daft Punk, “Giorgio by Moroder”', 'Giorgio Moroder tells how he locked a synthesiser to a click track in the 1970s. That click is this lesson.']],
        mount(el, L) {
          let lastT = 0, streak = 0;
          const dots = el.appendChild(h('div.beats', [0, 1, 2, 3].map(i => h('div.beat' + (i === 0 ? '.strong' : '')))));
          const light = i => Array.from(dots.children).forEach((d, k) => d.classList.toggle('now', k === i));
          const seq = A.seq({ bpm: 90, steps: 4, div: 1, step(i, t) { A.click(t, i === 0); lastT = t; }, ui: light, onstop: () => light(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq, { label: 'Start the click' }); tempo(row, seq, 50, 180);
          const marker = h('i'), msg = h('p.note', 'Start the click, then tap on the pad or press the space bar.');
          const tap = h('button.tap', { type: 'button' }, 'TAP');
          const hit = function () {
            if (!seq.playing) { msg.textContent = 'Start the click first.'; return; }
            const period = 60 / seq.bpm, now = A.ctx.currentTime - (A.ctx.outputLatency || 0);
            let err = (now - lastT) % period;
            if (err > period / 2) err -= period; if (err < -period / 2) err += period;
            const ms = Math.round(err * 1000), ok = Math.abs(ms) <= 85;
            marker.style.left = T.clamp(50 + ms / 250 * 50, 2, 98) + '%';
            streak = ok ? streak + 1 : 0;
            msg.textContent = (ok ? 'On it' : ms < 0 ? 'Early' : 'Late') + ' (' + (ms > 0 ? '+' : '') + ms + ' ms)';
            L.status(Math.min(streak, 8) + ' / 8 in a row');
            if (streak >= 8) L.pass();
          };
          tap.addEventListener('pointerdown', e => { e.preventDefault(); A.init(); tap.classList.add('hit'); setTimeout(() => tap.classList.remove('hit'), 90); hit(); });
          const key = function (e) {
            if (e.code !== 'Space' || e.repeat) return;
            e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
            A.init(); tap.classList.add('hit'); setTimeout(() => tap.classList.remove('hit'), 90); hit();
          };
          window.addEventListener('keydown', key); W.trash.push(() => window.removeEventListener('keydown', key));
          el.appendChild(tap); el.appendChild(h('div.timing', marker)); el.appendChild(msg);
        }
      },
      {
        id: 'meter', title: 'Count the bar',
        intro: '<p>Beats come in groups called <b>bars</b>, and the first beat of each bar is the strongest. The size of the group is the <em>meter</em>.</p><p><b>4/4</b> (four beats) carries most pop, rock, hip-hop and dance music. <b>3/4</b> is the waltz. <b>6/8</b> has two big beats that each split in three, so it sways. <b>5/4</b> and <b>7/8</b> limp on purpose, and that is their charm.</p>',
        mission: 'Name the meter by ear, three times.',
        tip: 'Stuck in 4/4? Write the same idea in 6/8. A new meter gives new melodies almost for free.',
        heard: [['Almost all of house, techno and disco', 'Four beats to the bar, a kick on each. Count “1 2 3 4” over any Daft Punk track and it will fit.'], ['Radiohead, “15 Step”', 'Electronic drums in 5/4. Count to five and feel the bar turn round early.'], ['Pink Floyd, “Money”', 'The bass riff is seven beats long.']],
        mount(el, L) {
          let cur = '4/4';
          const dots = el.appendChild(h('div.beats')), say = W.text(el, '');
          const build = function () {
            const m = EW.METERS[cur]; dots.innerHTML = '';
            m.acc.forEach(a => dots.appendChild(h('div.beat' + (a === 2 ? '.strong' : ''), { style: a === 1 ? { outline: '2px solid var(--accent)' } : {} })));
            say.innerHTML = 'Count: <b>' + m.say + '</b>'; seq.steps = m.acc.length; seq.div = m.fast ? 2 : 1;
          };
          const light = i => Array.from(dots.children).forEach((d, k) => d.classList.toggle('now', k === i));
          const seq = A.seq({ bpm: 104, steps: 4, div: 1, step(i, t) { EW.meterHit(EW.METERS[cur].acc[i] || 0, t); }, ui: light, onstop: () => light(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.seg(row, { options: Object.keys(EW.METERS), value: cur, onChange(v) { cur = v; const on = seq.playing; seq.stop(); build(); if (on) seq.start(); } });
          build();
          el.appendChild(h('h3', 'Now by ear'));
          W.quiz(el, { need: 3, cols: 3, make: EW.games.meter.levels[1].make, onPass: L.pass });
        }
      },
      {
        id: 'subdivide', title: 'Slice the beat',
        intro: '<p>A beat can be cut into smaller equal pieces. In two, you get <b>eighth notes</b>: “1 & 2 &”. In three, <b>triplets</b>: “1-trip-let”. In four, <b>sixteenth notes</b>: “1 e & a”.</p><p>A bar of 4/4 cut into sixteenths has <em>16 steps</em>. That is the grid inside every drum machine, and the one you will use for the rest of this course.</p>',
        mission: 'Listen to all four ways of slicing the beat.',
        tip: 'Subdivision is energy. Switching the hi-hat from eighths to sixteenths lifts a chorus without touching a single chord.',
        heard: [['Donna Summer, “I Feel Love” (1977)', 'The synth bass, produced by Giorgio Moroder, runs in unbroken sixteenth notes from start to finish. Dance music has run on that grid ever since.'], ['New Order, “Blue Monday”', 'The kick drum goes from one hit per beat to a burst of sixteenths: a change of subdivision as a hook.']],
        mount(el, L) {
          const SUB = { 1: ['Quarters', '1 2 3 4'], 2: ['Eighths', '1 & 2 & 3 & 4 &'], 3: ['Triplets', '1 trip let 2 trip let 3 trip let 4 trip let'], 4: ['Sixteenths', '1 e & a 2 e & a 3 e & a 4 e & a'] };
          let sub = 1;
          const out = el.appendChild(h('div.chips-out'));
          const build = function () { out.innerHTML = ''; SUB[sub][1].split(' ').forEach(w => out.appendChild(h('span.chip', w))); seq.steps = 4 * sub; seq.div = sub; };
          const light = i => Array.from(out.children).forEach((d, k) => d.classList.toggle('on', k === i));
          const seq = A.seq({ bpm: 84, steps: 4, div: 1,
            step(i, t) { if (i % sub === 0) A.drum('kick', { t, vel: i === 0 ? 1 : 0.8 }); A.drum('hat', { t, vel: i % sub === 0 ? 0.85 : 0.5 }); },
            ui(i, bar) { light(i); if (i === 0 && bar >= 1) L.collect(sub, 4, 'heard'); }, onstop: () => light(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq); tempo(row, seq, 50, 140);
          W.seg(el, { label: 'The hi-hat plays', options: [1, 2, 3, 4].map(k => ({ value: k, label: SUB[k][0] })), value: 1, onChange(v) { sub = v; const on = seq.playing; seq.stop(); build(); if (on) seq.start(); } });
          build();
          W.text(el, 'The kick drum keeps the four beats. Stay on each setting for a bar or two to tick it off.');
        }
      },
      {
        id: 'backbeat', title: 'Build the backbeat',
        intro: '<p>A drum kit has three main jobs. The <b>kick</b> is the low thump that anchors the bar. The <b>snare</b> is the crack that answers it. The <b>hi-hat</b> is the clock ticking in between.</p><p>The most used beat of the last seventy years: kick on beats <em>1 and 3</em>, snare on <em>2 and 4</em> (the <b>backbeat</b>), hats on every eighth note.</p>',
        mission: 'Program it: kick on 1 and 3, snare on 2 and 4, a hat on every eighth.',
        tip: 'Once it works, break it. Add a kick just before beat 3, or remove a hat. Small holes and extra hits are where a beat gets its personality.',
        heard: [['Michael Jackson, “Billie Jean”', 'The textbook: kick on 1 and 3, snare on 2 and 4, hats on the eighths, for the whole song.'], ['Daft Punk, “Get Lucky”', 'Listen for the claps on 2 and 4. The kick, though, plays all four beats: the next lesson’s pattern.']],
        mount(el, L) {
          const rows = [{ label: 'Hat', drum: 'hat' }, { label: 'Snare', drum: 'snare' }, { label: 'Kick', drum: 'kick' }];
          const want = [[0, 2, 4, 6, 8, 10, 12, 14], [4, 12], [0, 8]];
          const check = function (p) {
            const has = (r, list) => list.every(c => p[r][c]);
            const k = has(2, want[2]), s = has(1, want[1]) && !p[1][0] && !p[1][8], hh = has(0, want[0]);
            L.status('Kick ' + (k ? '✓' : '…') + '   Snare ' + (s ? '✓' : '…') + '   Hats ' + (hh ? '✓' : '…'));
            if (k && s && hh) L.pass();
          };
          const g = W.grid(el, { rows, steps: 16, head: 'count', onSet: r => A.drum(rows[r].drum), onChange: check });
          const seq = A.seq({ bpm: 100, step(i, t) { rows.forEach((row, r) => { if (g.pattern[r][i]) A.drum(row.drum, { t, vel: r === 0 ? HATV[i % 4] : 0.92 }); }); }, ui: i => g.playhead(i), onstop: () => g.playhead(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq); tempo(row, seq, 60, 160);
          W.toggle(row, { label: 'Show me where', value: false, onChange(on) { want.forEach((list, r) => list.forEach(c => g.mark(r, c, 'ghost', on))); } });
          W.btn(row, 'Clear', () => g.clear(), 'ghost.small');
          L.studioBtn(row, 'Use as my drums', function (s) { s.drums.hat = g.pattern[0].map(v => (v ? 'x' : '.')).join(''); s.drums.snare = g.pattern[1].map(v => (v ? 'x' : '.')).join(''); s.drums.kick = g.pattern[2].map(v => (v ? 'x' : '.')).join(''); });
          W.text(el, 'The numbers on top are the four beats. Each beat is four steps wide. Tap a square to switch it on; drag to paint.');
        }
      },
      {
        id: 'grooves', title: 'Groove gallery',
        intro: '<p>A genre is, to a surprising degree, <b>a drum pattern and a tempo</b>. The kit stays the same; what changes is where the hits fall.</p><p>Load each groove and watch the grid. Notice how reggae leaves beat 1 empty, how house puts a kick on every beat, how trap waits until beat 3 for its clap.</p>',
        mission: 'Listen to four different grooves for at least a bar each.',
        tip: 'Steal the skeleton, change the skin: take the kick and snare placement of a genre you love, then choose your own sounds and tempo.',
        heard: [['Daft Punk, “Around the World”, “One More Time”', 'Four on the floor: a kick on every beat, the engine of disco and house.'], ['Afrika Bambaataa, “Planet Rock” (1982)', 'Electro: a TR-808 drum machine playing a beat modelled on Kraftwerk.'], ['The Winstons, “Amen, Brother” (1969)', 'Six seconds of solo drums, sampled and sped up, became the breakbeat under jungle and drum and bass.']],
        mount(el, L) {
          const ORDER = ['ohat', 'hat', 'clap', 'snare', 'kick'], rows = ORDER.map(r => ({ label: S.DRUM_LABELS[r], drum: r }));
          let cur = 'backbeat';
          const pat = id => { const d = S.groove(id); return ORDER.map(r => d[r].split('').map(ch => (ch === 'x' ? 1 : 0))); };
          const pick = W.seg(el, { chips: true, options: Object.keys(S.GROOVES).map(id => ({ value: id, label: S.GROOVES[id].label })), value: cur, onChange: load });
          const note = W.text(el, '');
          const g = W.grid(el, { rows, steps: 16, head: 'count', pattern: pat(cur), onSet: r => A.drum(rows[r].drum) });
          const seq = A.seq({ bpm: 100, step(i, t) { rows.forEach((row, r) => { if (g.pattern[r][i]) A.drum(row.drum, { t, vel: row.drum === 'hat' ? HATV[i % 4] : row.drum === 'ohat' ? 0.7 : 0.92 }); }); },
            ui(i, bar) { g.playhead(i); if (i === 0 && bar >= 1) L.collect(cur, 4, 'grooves heard'); }, onstop: () => g.playhead(-1) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          const sl = tempo(row, seq, 60, 180);
          const sw = W.slider(row, { label: 'Swing', min: 50, max: 75, value: 50, unit: '%', onInput(v) { seq.swing = (v - 50) / 50; } });
          L.studioBtn(row, 'Use as my drums', function (s) { ORDER.forEach((r, k) => { s.drums[r] = g.pattern[k].map(v => (v ? 'x' : '.')).join(''); }); s.bpm = Math.round(seq.bpm); s.swing = seq.swing; });
          function load(id) {
            cur = id; const gr = S.GROOVES[id];
            g.set(pat(id)); seq.bpm = gr.bpm; seq.swing = gr.swing; sl.set(gr.bpm); sw.set(50 + gr.swing * 50);
            note.innerHTML = '<b>' + gr.label + ', about ' + gr.bpm + ' BPM.</b> ' + gr.note;
            if (seq.playing) { seq.stop(); seq.start(); }
          }
          load(cur); void pick;
        }
      },
      {
        id: 'syncopation', title: 'Syncopation and swing',
        intro: '<p>A hit <b>on</b> the beat feels solid. A hit <b>between</b> beats, with silence where the beat was expected, pulls the body forward. That pull is <em>syncopation</em>, and it is what makes people dance.</p><p><em>Swing</em> is a different trick: every second sixteenth arrives late, turning an even tick-tick into a loping long-short.</p>',
        mission: 'Place at least four hits, none of them on a beat.',
        tip: 'Syncopate one part at a time. A melody that dodges the beat sounds great over drums that state it, and falls apart when everything dodges at once.',
        heard: [['Daft Punk, “Get Lucky”', 'Nile Rodgers’s guitar lives on the sixteenths between the beats, while the kick states every beat underneath. One part dodges, one part holds.'], ['Daft Punk, “Around the World”', 'The bass line keeps landing just before the beat, which is why it seems to roll forward.']],
        mount(el, L) {
          const rows = [{ label: 'Your hits' }, { label: 'Kick' }], stab = [57, 60, 64, 67];
          const meter = W.meter(null, { label: 'How syncopated' });
          const check = function (p) {
            const hits = []; p[0].forEach((v, c) => { if (v) hits.push(c); });
            const sum = hits.reduce((s, c) => s + T.stepWeight(c), 0), onBeat = hits.filter(c => c % 4 === 0).length;
            meter.set(hits.length ? sum / (hits.length * 2) : 0, hits.length >= 4 && !onBeat);
            L.status(hits.length + ' hits, ' + onBeat + ' on a beat');
            if (hits.length >= 4 && !onBeat) L.pass();
          };
          const g = W.grid(el, { rows, steps: 16, head: T.COUNT16, pattern: [[0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]], lock: r => r === 1,
            onSet: () => A.chord(stab, { dur: 0.12, patch: 'pluck' }), onChange: check });
          const seq = A.seq({ bpm: 96, step(i, t, dur) {
            if (g.pattern[1][i]) A.drum('kick', { t });
            A.drum('hat', { t, vel: HATV[i % 4] * 0.6 });
            if (g.pattern[0][i]) A.chord(stab, { t, dur: dur * 1.2, patch: 'pluck', vel: 0.95 });
          }, ui: i => g.playhead(i), onstop: () => g.playhead(-1) });
          el.appendChild(meter.el);
          const row = W.row(el, 'mid');
          W.play(row, seq); tempo(row, seq, 60, 150);
          W.slider(row, { label: 'Swing', min: 50, max: 75, value: 50, unit: '%', onInput(v) { seq.swing = (v - 50) / 50; } });
          W.text(el, 'The kick holds the four beats and cannot be moved. “&” is halfway between two beats; “e” and “a” are the quarter points. Try swing at 60–67% once your pattern plays.');
          check(g.pattern);
        }
      },
      {
        id: 'euclid', title: 'Circles of rhythm',
        intro: '<p>Take a number of steps and a smaller number of hits, and spread the hits <b>as evenly as possible</b>. That one rule produces rhythms from all over the world: 3 hits in 8 steps is the Cuban <em>tresillo</em>, the 3-3-2 pulse under reggaeton, Afrobeats and a great deal of pop.</p><p>These are called <em>Euclidean rhythms</em>. Drawn on a circle, each one is the most regular polygon the grid allows.</p>',
        mission: 'Find the tresillo (3 hits in 8 steps) and the cinquillo (5 in 8), and let each play.',
        tip: 'Out of ideas for a bass or percussion part? Dial in a Euclidean rhythm, then rotate it until it locks with your kick.',
        heard: [['Ed Sheeran, “Shape of You”', 'The marimba plays the tresillo: 3 + 3 + 2.'], ['Reggaeton, Afrobeats, tropical house', 'The same 3-3-2 again, in the snare or the bass. Once you know it you hear it everywhere.']],
        mount(el, L) {
          let n = 8, k = 2, rot = 0;
          const clock = { i: 0, t: 0, dur: 1 }, found = new Set();
          const pat = () => T.euclid(Math.min(k, n), n, rot);
          const neck = W.necklace(el, { size: 250, rings: () => [{ pattern: pat(), color: L.color }],
            pos: () => (seq.playing ? ((clock.i + T.clamp((A.ctx.currentTime - clock.t) / clock.dur, 0, 1)) / n) % 1 : null) });
          const name = W.text(el, '', 'center'), list = el.appendChild(h('div.chips-out'));
          const seq = A.seq({ bpm: 120, steps: n, div: 2,
            step(i, t) { const p = pat(); if (i === 0) A.drum('kick', { t, vel: 0.8 }); A.drum('hat', { t, vel: 0.3 }); if (p[i]) A.drum('clave', { t }); },
            ui(i, bar) {
              clock.i = i; clock.t = A.ctx.currentTime; clock.dur = 60 / seq.bpm / 2;
              const kk = Math.min(k, n), key = kk + ',' + n;
              if (i === 0 && bar >= 1 && T.EUCLID_NAMES[key] && !found.has(key)) { found.add(key); list.appendChild(h('span.chip.on', kk + ' in ' + n)); }
              if (i === 0 && bar >= 1 && (key === '3,8' || key === '5,8')) L.collect(key, 2, 'found');
            } });
          const show = function () {
            const kk = Math.min(k, n), p = pat();
            name.innerHTML = '<b>' + kk + ' hits in ' + n + ' steps</b> &nbsp; <code>' + p.map(v => (v ? 'x' : '.')).join(' ') + '</code><br>' + (T.EUCLID_NAMES[kk + ',' + n] || 'No famous name. Yours to claim.');
            seq.steps = n;
          };
          const row = W.row(el);
          W.slider(row, { label: 'Steps', min: 4, max: 16, value: n, onInput(v) { n = v; show(); } });
          W.slider(row, { label: 'Hits', min: 1, max: 16, value: k, onInput(v) { k = v; show(); } });
          W.slider(row, { label: 'Rotate', min: 0, max: 15, value: 0, onInput(v) { rot = v; show(); } });
          const bar = W.row(el, 'mid');
          W.play(bar, seq); tempo(bar, seq, 70, 200);
          show(); void neck;
          W.text(el, 'Named rhythms you let play for a full turn are collected here. There are more than a dozen to find.');
        }
      },
      {
        id: 'poly', title: 'Two times at once',
        intro: '<p>A <b>polyrhythm</b> is two different even pulses sharing the same stretch of time. In <em>3 against 2</em>, one hand plays three evenly spaced hits while the other plays two. Neither is “the” beat: your ear can flip between them.</p><p>Say “<b>nice cup of tea</b>” for 3:2, or “<b>pass the gold-en but-ter</b>” for 4:3, and you are already playing them.</p>',
        mission: 'Listen to three different polyrhythms for a full turn each.',
        tip: 'You rarely need a full polyrhythm. A melody that groups its notes in threes over a beat in fours gives the same lift, and it is all over pop hooks.',
        heard: [['Trance and techno hooks', 'A synth pattern three sixteenths long looping over a four-beat kick: the accents drift across the bar and line up again every three beats.'], ['Led Zeppelin, “Kashmir”', 'The riff counts in threes while the drums count in fours.']],
        mount(el, L) {
          let a = 3, b = 2, hearA = true, hearB = true;
          const lcm = (x, y) => { let g = x, r = y; while (r) { [g, r] = [r, g % r]; } return x * y / g; };
          const clock = { i: 0, t: 0, dur: 1 };
          let n = lcm(a, b);
          const ring = m => Array.from({ length: n }, (_, i) => (i % (n / m) === 0 ? 1 : 0));
          W.necklace(el, { size: 250, rings: () => [{ pattern: ring(a), color: L.color }, { pattern: ring(b), color: W.css('--sky') }],
            pos: () => (seq.playing ? ((clock.i + T.clamp((A.ctx.currentTime - clock.t) / clock.dur, 0, 1)) / n) % 1 : null) });
          let cycle = 2;
          const seq = A.seq({ bpm: 60, steps: n, div: 1,
            step(i, t) { if (hearA && i % (n / a) === 0) A.drum('clave', { t, vel: i === 0 ? 1 : 0.8 }); if (hearB && i % (n / b) === 0) A.drum('tom', { t, vel: i === 0 ? 1 : 0.8, p: { f: 130 } }); },
            ui(i, bar) { clock.i = i; clock.t = A.ctx.currentTime; clock.dur = 60 / seq.bpm; if (i === 0 && bar >= 1) L.collect(a + ':' + b, 3, 'heard'); } });
          const set = function () { n = lcm(a, b); seq.steps = n; seq.bpm = 60 * n / cycle; if (seq.playing) { seq.stop(); seq.start(); } };
          W.seg(el, { label: 'Outer ring against inner ring', options: ['3:2', '4:3', '5:4', '5:3', '7:4'], value: '3:2', onChange(v) { const p = v.split(':'); a = +p[0]; b = +p[1]; set(); } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.slider(row, { label: 'One turn takes', min: 1, max: 4, step: 0.1, value: cycle, unit: 's', onInput(v) { cycle = v; seq.bpm = 60 * n / cycle; } });
          W.toggle(row, { label: 'Outer (high)', value: true, onChange(v) { hearA = v; } });
          W.toggle(row, { label: 'Inner (low)', value: true, onChange(v) { hearB = v; } });
          set();
        }
      }
    ]
  });
})();
