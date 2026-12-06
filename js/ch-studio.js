// Chapter 11: Effects. Chapter 12: Mixing and digital audio.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const mkBus = EW.bus, hz = EW.fmtHz, secs = EW.fmtSecs;
  const quiet = fn => { try { fn(); } catch (e) { /* already stopped */ } };
  const pct = v => Math.round(v * 100) + '%';
  const E = '................';
  // Draws what a filter node lets through, on top of a spectrum scope.
  const response = function (node, n) {
    const FR = new Float32Array(n), MAG = new Float32Array(n), PH = new Float32Array(n);
    for (let i = 0; i < n; i++) FR[i] = 40 * Math.pow(400, i / (n - 1));
    return function (c, w, hh, xOf) {
      node.getFrequencyResponse(FR, MAG, PH);
      c.beginPath();
      for (let i = 0; i < n; i++) { const y = T.clamp(hh * 0.45 - 20 * Math.log10(Math.max(1e-4, MAG[i])) * 2.2, 2, hh - 14); if (i) c.lineTo(xOf(FR[i]), y); else c.moveTo(xOf(FR[i]), y); }
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
    };
  };

  EW.chapter({
    id: 'fx', world: 'sound', title: 'Effects', tagline: 'Space, echo, grit and shimmer', icon: '✨', color: 'pink',
    lessons: [
      {
        id: 'delay', title: 'Delay: echoes in time',
        intro: '<p>A <b>delay</b> records what goes in and plays it back a moment later. Three controls: <b>time</b> (how long it waits), <b>feedback</b> (how much of the echo is fed back in to echo again), and <b>mix</b> (how loud the echoes are).</p><p>The magic starts when the time is <b>locked to the tempo</b>. An echo one beat late doubles the part. An echo a <em>dotted eighth</em> late (three sixteenths) falls in the gaps and turns a simple riff into a rolling pattern you could never play by hand.</p>',
        mission: 'Start the riff and set a dotted-eighth delay with feedback between 30 and 60%.',
        tip: 'Delay is a composing tool as much as an effect. Write a sparse part, add a tempo-locked echo, and the echo writes the other half for you.',
        heard: [['Donna Summer, “I Feel Love”', 'Giorgio Moroder ran the synth bass through a delay timed to the tempo, and the echoes doubled its notes into that galloping pulse. Press “the Moroder trick”.'], ['U2, “Where the Streets Have No Name”', 'The guitar plays half of what you hear. A dotted-eighth delay plays the rest.'], ['Dub reggae', 'Engineers such as King Tubby played the feedback knob live, letting echoes spin up and cutting them off.']],
        mount(el, L) {
          const BPM = 116, beat = 60 / BPM, bus = mkBus(L, { room: true }), ctx = bus.ctx, fx = A.fx.delay(ctx, { time: beat / 2, fb: 0.35, mix: 0.5 });
          fx.out.connect(bus.in);
          const p = { div: 0.5, fb: 0.35, mix: 0.5 }, col = L.color;
          const RIFF = [[0, 69], [3, 72], [6, 76], [10, 74], [16, 69], [19, 72], [22, 79], [26, 76]];
          const seq = A.seq({ bpm: BPM, steps: 32, step(i, t, dur) {
            RIFF.forEach(n => { if (n[0] === i) A.note(n[1], { t, dur: dur * 1.4, patch: 'pluck', dest: fx.in }); });
            if (i % 4 === 0) A.drum('kick', { t, vel: 0.55, dest: bus.in }); if (i % 4 === 2) A.drum('hat', { t, vel: 0.4, dest: bus.in });
          } });
          const cv = W.canvas(el, { h: 120, draw(c, w, hh) {
            const X = b => 10 + b / 4 * (w - 20);
            for (let b = 0; b <= 4; b++) { c.fillStyle = 'rgba(255,255,255,' + (b % 1 ? 0.08 : 0.2) + ')'; c.fillRect(X(b), 8, 1, hh - 24); }
            c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center';
            for (let b = 0; b < 4; b++) c.fillText('beat ' + (b + 1), X(b + 0.5), hh - 4);
            c.fillStyle = '#fff'; c.fillRect(X(0) - 3, 10, 7, hh - 28);
            let a = p.mix;
            for (let k = 1; k * p.div <= 4 && a > 0.02; k++) { const y = a * (hh - 28); c.fillStyle = col; c.fillRect(X(k * p.div) - 3, 10 + (hh - 28) - y, 7, y); a *= p.fb; }
          } });
          const apply = function () {
            fx.set({ time: beat * p.div, fb: p.fb, mix: p.mix }); cv.redraw();
            if (seq.playing && p.div === 0.75 && p.fb >= 0.3 && p.fb <= 0.6) L.pass();
          };
          W.seg(el, { label: 'Delay time', options: [{ value: 1, label: '1/4 (a beat)' }, { value: 0.75, label: 'Dotted 1/8' }, { value: 0.5, label: '1/8' }, { value: 0.25, label: '1/16' }], value: p.div, onChange(v) { p.div = v; apply(); } });
          const row = W.row(el);
          W.slider(row, { label: 'Feedback', min: 0, max: 0.9, step: 0.01, value: p.fb, fmt: pct, onInput(v) { p.fb = v; apply(); } });
          W.slider(row, { label: 'Mix', min: 0, max: 1, step: 0.01, value: p.mix, fmt: pct, onInput(v) { p.mix = v; apply(); } });
          const row2 = W.row(el, 'mid');
          W.play(row2, seq, { label: 'Play the riff', onChange(on) { if (on) apply(); } });
          W.btn(row2, W.ICON.play + '<span>The Moroder trick</span>', function () {
            seq.stop();
            const d = A.fx.delay(ctx, { time: beat / 4, fb: 0, mix: 0.85 }), t0 = ctx.currentTime + 0.08;
            d.out.connect(bus.in);
            [33, 33, 45, 33, 40, 33, 45, 43].forEach(function (n, i) {
              A.note(n, { t: t0 + i * beat / 2, dur: beat / 5, patch: 'bass', dest: bus.in });
              A.note(n, { t: t0 + (8 + i) * beat / 2, dur: beat / 5, patch: 'bass', dest: d.in });
            });
            for (let b = 0; b < 8; b++) A.drum('kick', { t: t0 + b * beat, vel: 0.6, dest: bus.in });
            W.toast('First 8 notes dry, then the same 8 with one echo a sixteenth later.');
          }, 'ghost');
          W.text(el, 'White bar: the note you play. Coloured bars: its echoes, over one bar of four beats.');
          apply();
        }
      },
      {
        id: 'reverb', title: 'Reverb: the room',
        intro: '<p>Clap in a bathroom, then in a church. The clap is the same; what differs is the thousands of <b>reflections</b> that follow it. <b>Reverb</b> fakes those reflections, and so puts a sound in a space. <b>Size</b> (decay time) says how big the room is. <b>Damping</b> says how soft its walls are: soft walls swallow the highs. <b>Pre-delay</b> is the gap before the first reflection, which keeps the dry sound clear. <b>Mix</b> sets how far away the sound seems.</p>',
        mission: 'Hear the snare in a tiny room, in a cathedral, and with the 1980s gated reverb.',
        tip: 'Reverb pushes things to the back. Keep kick and bass almost dry, give the lead a little, and save the big halls for the few sounds you want far away.',
        heard: [['Phil Collins, “In the Air Tonight”', 'The drum fill everybody air-drums: a huge reverb cut off abruptly by a gate. The 1980s ran on that sound.'], ['Brian Eno, “Music for Airports”', 'Reverb as the instrument: notes that hang for many seconds.'], ['A techno kick drum', 'Usually bone dry. No room at all is also a choice.']],
        mount(el, L) {
          const bus = mkBus(L), ctx = bus.ctx, fx = A.fx.reverb(ctx, { decay: 1.2, damp: 0.5, pre: 0.01, mix: 0.35 });
          fx.out.connect(bus.in);
          const p = { decay: 1.2, damp: 0.5, pre: 0.01, mix: 0.35, gated: false }, sl = {}, col = L.color;
          let timer = 0;
          W.trash.push(() => clearTimeout(timer));
          const cv = W.canvas(el, { h: 110, draw(c, w, hh) {
            const X = t => 8 + t / 6.2 * (w - 16), base = hh - 16;
            c.fillStyle = '#fff'; c.fillRect(X(0), 8, 3, base - 8);
            c.beginPath(); const t0 = p.gated ? 0 : p.pre, len = p.gated ? 0.32 : p.decay;
            c.moveTo(X(t0), base);
            for (let i = 0; i <= 60; i++) { const x = i / 60; c.lineTo(X(t0 + x * len), base - (p.gated ? 0.85 : Math.pow(1 - x, 2.6) * (0.25 + p.mix * 0.75)) * (base - 10)); }
            c.lineTo(X(t0 + len), base); c.closePath(); c.globalAlpha = 0.5; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
            c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center';
            for (let s = 0; s <= 6; s++) c.fillText(s + ' s', X(s), hh - 3);
          } });
          const apply = function () {
            fx.set({ pre: p.gated ? 0 : p.pre, mix: p.gated ? 0.6 : p.mix });
            clearTimeout(timer);
            timer = setTimeout(() => { fx.convolver.buffer = p.gated ? A.impulse(ctx, 0.32, 0.25, 0.05) : A.impulse(ctx, p.decay, 2.6, p.damp); }, 70);
            cv.redraw();
          };
          const hit = function (t) {
            A.drum('snare', { t, dest: fx.in });
            if (p.gated) L.collect('gated', 3, 'spaces heard');
            else if (p.decay <= 0.5) L.collect('small', 3, 'spaces heard');
            else if (p.decay >= 3.5) L.collect('huge', 3, 'spaces heard');
          };
          const seq = A.seq({ bpm: 84, steps: 16, step(i, t) { if (i === 0 || i === 10) A.drum('kick', { t, dest: bus.in }); if (i === 4 || i === 12) hit(t); } });
          const cols = W.box(el, 'cols');
          sl.decay = W.slider(cols, { label: 'Size (decay)', min: 0.15, max: 6, log: true, value: p.decay, fmt: secs, onInput(v) { p.decay = v; apply(); } });
          sl.damp = W.slider(cols, { label: 'Damping', min: 0, max: 0.9, step: 0.01, value: p.damp, fmt: v => (v < 0.3 ? 'hard walls' : v > 0.6 ? 'soft walls' : 'medium'), onInput(v) { p.damp = v; apply(); } });
          sl.pre = W.slider(cols, { label: 'Pre-delay', min: 0, max: 0.12, step: 0.005, value: p.pre, fmt: secs, onInput(v) { p.pre = v; apply(); } });
          sl.mix = W.slider(cols, { label: 'Mix', min: 0, max: 1, step: 0.01, value: p.mix, fmt: pct, onInput(v) { p.mix = v; apply(); } });
          const gate = W.toggle(el, { label: 'Gated reverb (1980s): big, then cut dead', value: false, onChange(v) { p.gated = v; apply(); } });
          const row = W.row(el, 'mid');
          W.btn(row, W.ICON.play + '<span>Hit the snare</span>', () => hit(), 'big');
          W.play(row, seq, { label: 'Loop' });
          const pre = W.row(el, 'mid');
          [['Closet', 0.25, 0.7, 0, 0.3], ['Room', 0.8, 0.5, 0.005, 0.3], ['Hall', 2.4, 0.4, 0.02, 0.4], ['Cathedral', 5.5, 0.3, 0.04, 0.5]].forEach(function (x) {
            W.btn(pre, x[0], function () { Object.assign(p, { decay: x[1], damp: x[2], pre: x[3], mix: x[4], gated: false }); Object.keys(sl).forEach(k => sl[k].set(p[k])); gate.set(false); apply(); setTimeout(() => hit(), 120); }, 'ghost');
          });
          apply();
        }
      },
      {
        id: 'drive', title: 'Distortion: bending the wave',
        intro: '<p>Push a signal harder than a circuit can handle and the tops of the waves get <b>squashed</b>. A changed wave shape means <b>new harmonics</b>, so distortion makes sounds brighter, thicker and more aggressive. <em>Soft clipping</em> rounds the peaks gently, like a valve amplifier: warm. <em>Hard clipping</em> slices them flat: harsh and buzzy. <em>Wave folding</em> bends them back on themselves: metallic.</p><p>A pure sine wave shows it best, since it has no harmonics of its own. Everything you see appear in the spectrum was made by the distortion.</p>',
        mission: 'Play the sine wave and hard-clip it until it is nearly square: drive above 60%.',
        tip: 'A little drive on a bass adds harmonics that small speakers can reproduce, so the bass line stays audible on a phone. It is often a better fix than turning the bass up.',
        heard: [['Justice, “Waters of Nazareth”', 'Bass, drums, everything: clipped until it snarls.'], ['Daft Punk, “Rollin’ & Scratchin’”', 'A riff distorted to the edge of noise for seven minutes.'], ['Every electric guitar solo', 'An amplifier turned up past what it can cleanly deliver.']],
        mount(el, L) {
          const bus = mkBus(L), ctx = bus.ctx, fx = A.fx.dist(ctx, { type: 'soft', drive: 0, tone: 12000 }), osc = ctx.createOscillator(), og = ctx.createGain();
          fx.out.connect(bus.in); osc.frequency.value = 165; og.gain.value = 0; osc.connect(og); og.connect(fx.in); osc.start();
          L.onStop(() => quiet(() => osc.stop()));
          const p = { type: 'soft', drive: 0, tone: 12000, src: 'sine' }, col = L.color;
          let seq = null;
          const cv = W.canvas(el, { h: 140, draw(c, w, hh) {
            const curve = A.fx.curve(p.type, p.drive, 257), f = x => curve[Math.round((T.clamp(x, -1, 1) + 1) / 2 * 256)];
            const s = Math.min(hh - 16, w * 0.3), ox = 8, oy = (hh - s) / 2;
            c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.strokeRect(ox, oy, s, s);
            c.beginPath(); c.moveTo(ox, oy + s); c.lineTo(ox + s, oy); c.stroke();
            c.beginPath(); for (let i = 0; i <= 64; i++) { const x = i / 32 - 1, X = ox + (x + 1) / 2 * s, Y = oy + s / 2 - f(x) * s / 2; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
            c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
            const x0 = ox + s + 20, ww = w - x0 - 8, mid = hh / 2, amp = hh / 2 - 10;
            const wave = function (fn, style, lw) { c.beginPath(); for (let i = 0; i <= 200; i++) { const X = x0 + i / 200 * ww, Y = mid - fn(Math.sin(i / 200 * 4 * Math.PI) * 0.8) * amp; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); } c.strokeStyle = style; c.lineWidth = lw; c.stroke(); };
            wave(x => x, 'rgba(255,255,255,.3)', 1.5); wave(f, col, 2.5);
            c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'left';
            c.fillText('in → out', ox + 4, oy + 12); c.fillText('grey: what goes in · colour: what comes out', x0, 12);
          } });
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 100 });
          const apply = function () {
            fx.set({ type: p.type, drive: p.drive, tone: p.tone }); cv.redraw();
            og.gain.setTargetAtTime(seq && seq.playing && p.src === 'sine' ? 0.8 : 0, ctx.currentTime, 0.03);
            if (seq && seq.playing && p.src === 'sine' && p.type === 'hard' && p.drive >= 0.6) L.pass();
          };
          seq = A.seq({ bpm: 112, steps: 16, step(i, t, dur) {
            if (p.src === 'drums') { if ([0, 7, 10].includes(i)) A.drum('kick', { t, dest: fx.in }); if (i === 4 || i === 12) A.drum('snare', { t, dest: fx.in }); if (i % 2 === 0) A.drum('hat', { t, vel: 0.5, dest: fx.in }); }
            if (p.src === 'bass') [[0, 33], [3, 33], [6, 45], [8, 33], [11, 36], [14, 31]].forEach(n => { if (n[0] === i) A.note(n[1], { t, dur: dur * 2.2, patch: 'bass', dest: fx.in }); });
          } });
          W.seg(el, { label: 'Feed it', options: [{ value: 'sine', label: 'A sine wave' }, { value: 'drums', label: 'Drums' }, { value: 'bass', label: 'A bass line' }], value: p.src, onChange(v) { p.src = v; apply(); } });
          W.seg(el, { label: 'Kind', options: [{ value: 'soft', label: 'Soft clip' }, { value: 'hard', label: 'Hard clip' }, { value: 'fold', label: 'Wave fold' }], value: p.type, onChange(v) { p.type = v; apply(); } });
          const row = W.row(el);
          W.slider(row, { label: 'Drive', min: 0, max: 1, step: 0.01, value: 0, fmt: pct, onInput(v) { p.drive = v; apply(); } });
          W.slider(row, { label: 'Tone', min: 500, max: 12000, log: true, value: 12000, fmt: hz, onInput(v) { p.tone = v; apply(); } });
          W.play(W.row(el, 'mid'), seq, { onChange: apply });
          W.text(el, 'The square on the left is the rule: for every level going in (left to right), the level that comes out (bottom to top). A straight diagonal changes nothing.');
          apply();
        }
      },
      {
        id: 'mod', title: 'Chorus, flanger, phaser',
        intro: '<p>Three effects from one idea: <b>mix a sound with a copy of itself that keeps shifting</b>. A <b>chorus</b> delays the copy by about 20 ms and lets that delay drift, so one instrument sounds like several playing together. A <b>flanger</b> uses a much shorter delay with feedback, and you hear a jet-plane sweep. A <b>phaser</b> shifts the copy with filters instead of a delay: a softer, vowel-like swirl.</p><p>All three are driven by an LFO, so each has a <em>rate</em> and a <em>depth</em>.</p>',
        mission: 'Hold a chord and hear it through chorus, flanger and phaser.',
        tip: 'These effects add width and motion to sounds that hold still: pads, strings, electric pianos, clean guitars. On drums or bass, a little goes a long way.',
        heard: [['Jean-Michel Jarre, “Oxygène (Part IV)”', 'A string machine through a slow phaser pedal: the swirl that hangs over the whole record. Press “Oxygène strings”.'], ['Nirvana, “Come as You Are”', 'The watery guitar riff is a chorus pedal.'], ['The Small Faces, “Itchycoo Park” (1967)', 'One of the first hit records with a flanged whoosh, made back then with two tape machines.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), ctx = bus.ctx, src = ctx.createGain();
          const units = {
            none: null,
            chorus: A.fx.chorus(ctx, { base: 0.02, depth: 0.004, rate: 0.8, fb: 0, mix: 0.6 }),
            flanger: A.fx.chorus(ctx, { base: 0.003, depth: 0.002, rate: 0.25, fb: 0.72, mix: 0.7 }),
            phaser: A.fx.phaser(ctx, { base: 600, depth: 1500, rate: 0.3, fb: 0.4, mix: 0.9 })
          };
          const outs = {};
          Object.keys(units).forEach(function (k) {
            const g = outs[k] = ctx.createGain(); g.gain.value = k === 'none' ? 1 : 0; g.connect(bus.in);
            if (units[k]) { src.connect(units[k].in); units[k].out.connect(g); L.onStop(() => units[k].stop()); } else src.connect(g);
          });
          const p = { fx: 'none', rate: 0.5, depth: 0.5 };
          let held = null;
          const seen = () => { if (p.fx !== 'none') L.collect(p.fx, 3, 'effects heard'); };
          const apply = function () {
            Object.keys(outs).forEach(k => outs[k].gain.setTargetAtTime(k === p.fx ? 1 : 0, ctx.currentTime, 0.03));
            units.chorus.set({ rate: p.rate * 1.6, depth: p.depth * 0.008 });
            units.flanger.set({ rate: p.rate * 0.6, depth: p.depth * 0.0028 });
            units.phaser.set({ rate: p.rate * 0.6, depth: p.depth * 2600 });
            if (held) seen();
          };
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 110 });
          const fseg = W.seg(el, { label: 'Effect', options: [{ value: 'none', label: 'None' }, { value: 'chorus', label: 'Chorus' }, { value: 'flanger', label: 'Flanger' }, { value: 'phaser', label: 'Phaser' }], value: 'none', onChange(v) { p.fx = v; apply(); } });
          const row = W.row(el);
          const rs = W.slider(row, { label: 'Rate', min: 0.05, max: 4, log: true, value: p.rate, fmt: v => v.toFixed(2) + ' Hz', onInput(v) { p.rate = v; apply(); } });
          const ds = W.slider(row, { label: 'Depth', min: 0, max: 1, step: 0.01, value: p.depth, fmt: pct, onInput(v) { p.depth = v; apply(); } });
          const hold = W.toggle(el, { label: 'Hold a chord', value: false, onChange(v) {
            if (held) { held.stop(); held = null; }
            if (v) { held = A.chord([45, 57, 60, 64, 69], { dur: null, patch: 'strings', dest: src }); seen(); }
          } });
          L.onStop(() => { if (held) held.stop(); });
          W.keyboard(el, { from: 48, to: 72, patch: 'strings', dest: () => src, onDown: seen });
          W.btn(W.row(el, 'mid'), W.ICON.play + '<span>Oxygène strings</span>', function () { p.fx = 'phaser'; p.rate = 0.35; p.depth = 0.75; fseg.set('phaser'); rs.set(p.rate); ds.set(p.depth); apply(); hold.set(true, true); }, 'ghost');
          W.text(el, 'Watch the spectrum: notches slide up and down through the sound. Those moving gaps are what you hear as the sweep.');
          apply();
        }
      }
    ]
  });

  // ---- Chapter 12 -----------------------------------------------------------------------------
  EW.chapter({
    id: 'mix', world: 'sound', title: 'Mixing and digital audio', tagline: 'Making the parts fit together', icon: '🎧', color: 'mint',
    lessons: [
      {
        id: 'levels', title: 'Levels, decibels and headroom',
        intro: '<p>Mixing starts with the plainest tool of all: the <b>volume fader</b>. Loudness is measured in <b>decibels</b> (dB), a scale that matches how we hear: <b>+6 dB doubles</b> the signal, <b>−6 dB halves</b> it.</p><p>On a digital meter, <b>0 dB is the ceiling</b>. Nothing can go above it: push past and the tops of the waves are sliced off, which is <em>clipping</em>, an ugly crackle. Every part you add stacks on the others, so a good mix leaves <b>headroom</b>: peaks a few dB under the ceiling.</p>',
        mission: 'Start the band and balance the faders so the master peaks between −9 and −3 dB, with no clipping and no part switched off.',
        tip: 'Mix by pulling things down, not by pushing things up. When something is too quiet, ask first what is too loud.',
        heard: [['The “loudness war”', 'From the 1990s on, records were pushed ever closer to the ceiling. Many remasters have less punch than the originals, because the peaks that made the drums hit were shaved off.'], ['Any streaming service', 'They now turn loud masters down to a common level, so squashing a track no longer makes it louder than the next one.']],
        mount(el, L) {
          const bus = mkBus(L), ctx = bus.ctx, sum = ctx.createGain(), clip = ctx.createWaveShaper(), post = ctx.createGain();
          clip.curve = new Float32Array([-1, 1]); post.gain.value = 0.6; sum.connect(clip); clip.connect(post); post.connect(bus.in);
          const meter = A.meter(sum), st = S.demo(), db = { drums: 0, bass: 0, chords: 0, lead: 0 };
          st.bpm = 104; st.chords.style = 'eighths';
          const setMix = () => S.TRACKS.forEach(k => { st.mix[k] = A.gain(db[k]); });
          const seq = S.player(() => st, { dest: () => sum });
          const led = h('span.led'), read = h('div.big-read', led, h('span', 'Peak: none yet'));
          el.appendChild(read);
          let hold = -90, holdT = 0, clipT = -9, okSince = 0, shown = '';
          W.canvas(el, { h: 54, animate: true, draw(c, w, hh, now) {
            const m = meter.read(), X = d => T.clamp((d + 48) / 54, 0, 1) * w;
            if (m.peakDb > hold || now - holdT > 1.5) { hold = m.peakDb; holdT = now; }
            if (m.peak >= 1) clipT = now;
            const clipping = now - clipT < 1.2;
            c.fillStyle = 'rgba(110,231,183,.22)'; c.fillRect(X(-9), 6, X(-3) - X(-9), hh - 24);
            c.fillStyle = 'rgba(255,107,94,.25)'; c.fillRect(X(0), 6, w - X(0), hh - 24);
            c.fillStyle = m.peak >= 1 ? '#ff6b5e' : '#6ee7b7'; c.fillRect(0, 12, X(m.peakDb), hh - 36);
            c.fillStyle = '#fff'; c.fillRect(X(hold) - 1, 6, 3, hh - 24);
            c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center';
            [-36, -24, -12, -6, 0].forEach(d => c.fillText((d > 0 ? '+' : '') + d + ' dB', X(d), hh - 4));
            led.classList.toggle('on', clipping);
            const txt = hold < -80 ? 'Peak: none yet' : 'Peak: ' + (hold > 0 ? '+' : '') + hold.toFixed(1) + ' dB' + (clipping ? '  ·  CLIPPING' : '');
            if (txt !== shown) { shown = txt; read.lastChild.textContent = txt; }
            const ok = seq.playing && hold >= -9 && hold <= -3 && now - clipT > 2 && S.TRACKS.every(k => db[k] > -30);
            if (!ok) okSince = 0; else if (!okSince) okSince = now; else if (now - okSince > 2.5) L.pass();
          } });
          const box = W.box(el, 'faders');
          [['drums', 'Drums'], ['bass', 'Bass'], ['chords', 'Chords'], ['lead', 'Lead']].forEach(function (x) {
            W.slider(box, { label: x[1], min: -40, max: 6, step: 0.5, value: 0, fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB', onInput(v) { db[x[0]] = v; setMix(); } });
          });
          W.play(W.row(el, 'mid'), seq);
          W.text(el, 'The green zone is the target. The white mark holds the latest peak. With every fader at 0 dB the four parts add up to well over the ceiling: that is why the light is red.');
          setMix();
        }
      },
      {
        id: 'eq', title: 'EQ: a map of the spectrum',
        intro: '<p>An <b>equaliser</b> (EQ) is a volume control for one slice of the spectrum. To use it you need a map. <b>Sub</b> (below 60 Hz) is felt in the chest. <b>Bass</b> (60–250 Hz) is weight. <b>Low mids</b> (250–500 Hz) are warmth, or mud when crowded. <b>Mids</b> (500 Hz–2 kHz) are body, or honk. <b>Presence</b> (2–6 kHz) is bite and clarity, or harshness. <b>Air</b> (above 6 kHz) is sparkle.</p><p>Drag the pad to boost or cut a band while the loop plays. Then train your ears, the way mix engineers do.</p>',
        mission: 'Name the boosted band three times.',
        tip: 'Cut before you boost. If two instruments fight, find the band where they overlap and carve a little out of the less important one. Both become clearer and nothing got louder.',
        heard: [['A voice on the telephone', 'Only about 300 Hz to 3.4 kHz gets through: no bass, no air, and still perfectly understandable. The mids carry the message.'], ['A club sound system', 'Kick and bass own everything under 150 Hz. In a dance mix nearly every other part is filtered out of that zone to keep it clean.']],
        mount(el, L) {
          const bus = mkBus(L), ctx = bus.ctx, eq = ctx.createBiquadFilter();
          eq.type = 'peaking'; eq.frequency.value = 1000; eq.Q.value = 1.1; eq.gain.value = 0; eq.connect(bus.in);
          const st = S.demo(); st.bpm = 104; st.chords.style = 'eighths'; S.TRACKS.forEach(k => { st.mix[k] *= 0.7; });
          const seq = S.player(() => st, { dest: () => eq });
          const read = el.appendChild(h('div.big-read', 'Flat: nothing boosted or cut'));
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 150, overlay: response(eq, 56) });
          const pad = W.xy(el, { x: { label: 'Frequency', min: 40, max: 16000, log: true, value: 1000 }, y: { label: 'Boost / cut', min: -18, max: 18, value: 0 }, onInput(f, g) {
            eq.frequency.setTargetAtTime(f, ctx.currentTime, 0.02); eq.gain.setTargetAtTime(g, ctx.currentTime, 0.02);
            const b = EW.BANDS.find(x => f >= x.lo && f < x.hi) || EW.BANDS[5];
            read.textContent = Math.abs(g) < 1 ? 'Flat: nothing boosted or cut' : (g > 0 ? 'Boosting ' : 'Cutting ') + hz(f) + ' by ' + Math.abs(g).toFixed(0) + ' dB  ·  ' + b.label + ': ' + b.sub;
          } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.btn(row, 'Flat', () => { pad.set(1000, 0); eq.gain.setTargetAtTime(0, ctx.currentTime, 0.02); read.textContent = 'Flat: nothing boosted or cut'; }, 'ghost');
          el.appendChild(h('h3', 'Now by ear'));
          W.quiz(el, { need: 3, cols: 1, make: EW.games.bands.levels[0].make, onPass: L.pass });
        }
      },
      {
        id: 'comp', title: 'Compression: an automatic fader',
        intro: '<p>A <b>compressor</b> is a hand on the fader that turns the volume down whenever the signal gets too loud. Above the <b>threshold</b> it reduces the level by the <b>ratio</b>: at 4:1, a peak 8 dB over comes out only 2 dB over. <b>Attack</b> is how fast it reacts, <b>release</b> how fast it lets go. Since the loud parts are now quieter, you add <b>make-up gain</b>, and the net result is that the quiet parts come up. The sound gets denser and more even.</p>',
        mission: 'Start the drums, squash them by at least 8 dB of gain reduction, then add 4 dB or more of make-up gain.',
        tip: 'A slow attack lets the first crack of each drum through before the compressor clamps down: more punch. A fast attack flattens it: more glue, less snap. That one knob changes the character more than any other.',
        heard: [['Daft Punk, “Homework” and “Discovery”', 'A cheap compressor pushed far too hard is a large part of the pumping, breathing sound of French house.'], ['Pop and radio vocals', 'Compressed so that every syllable sits at the same level and the quietest word stays in front of the band.']],
        mount(el, L) {
          const bus = mkBus(L), ctx = bus.ctx, inp = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain();
          const p = { threshold: -12, ratio: 2, attack: 0.01, release: 0.15, makeup: 0 }, fx = A.fx.comp(ctx, Object.assign({ knee: 3 }, p)), col = L.color;
          inp.gain.value = 0.9; inp.connect(fx.in); fx.out.connect(wet); wet.connect(bus.in); inp.connect(dry); dry.gain.value = 0; dry.connect(bus.in);
          const st = S.blank(); st.mute.chords = 1; st.mute.lead = 1; st.bpm = 100; st.drums = S.groove('funk'); st.bass.bars = S.gen.bass('funk', st);
          const seq = S.player(() => st, { dest: () => inp });
          let gr = 0, best = 0, bestT = 0;
          W.canvas(el, { h: 170, animate: true, draw(c, w, hh, now) {
            const r = fx.comp.reduction, red = Math.abs(typeof r === 'number' ? r : (r && r.value) || 0);
            gr = seq.playing ? red : 0;
            if (gr > best || now - bestT > 1.2) { best = gr; bestT = now; }
            const s = Math.min(hh - 20, w * 0.42), ox = 30, oy = 6, X = d => ox + (d + 60) / 60 * s, Y = d => oy + s - (T.clamp(d, -60, 0) + 60) / 60 * s;
            c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 1; c.strokeRect(ox, oy, s, s);
            c.beginPath(); c.moveTo(X(-60), Y(-60)); c.lineTo(X(0), Y(0)); c.stroke();
            c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(X(p.threshold), oy, 1, s);
            c.beginPath(); c.moveTo(X(-60), Y(-60 + p.makeup)); c.lineTo(X(p.threshold), Y(p.threshold + p.makeup)); c.lineTo(X(0), Y(p.threshold + (0 - p.threshold) / p.ratio + p.makeup));
            c.strokeStyle = col; c.lineWidth = 3; c.stroke();
            c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'center';
            c.fillText('level going in →', ox + s / 2, oy + s + 13);
            const bx = ox + s + 40, bw = 26;
            c.fillStyle = 'rgba(255,255,255,.08)'; c.fillRect(bx, oy, bw, s);
            c.fillStyle = '#ffb547'; c.fillRect(bx, oy, bw, Math.min(1, gr / 24) * s);
            c.fillStyle = '#fff'; c.fillRect(bx, oy + Math.min(1, best / 24) * s - 1, bw, 2);
            c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,.7)';
            c.fillText('gain reduction', bx + bw + 8, oy + 12); c.font = '700 20px system-ui, sans-serif'; c.fillStyle = '#ffb547'; c.fillText('−' + best.toFixed(1) + ' dB', bx + bw + 8, oy + 38);
            if (seq.playing && best >= 8 && p.makeup >= 4) L.pass();
          } });
          const set = (k, v) => { p[k] = v; fx.set(p); };
          const cols = W.box(el, 'cols');
          W.slider(cols, { label: 'Threshold', min: -50, max: 0, step: 0.5, value: p.threshold, unit: 'dB', onInput: v => set('threshold', v) });
          W.slider(cols, { label: 'Ratio', min: 1, max: 20, step: 0.5, value: p.ratio, fmt: v => v.toFixed(1) + ' : 1', onInput: v => set('ratio', v) });
          W.slider(cols, { label: 'Attack', min: 0.001, max: 0.2, log: true, value: p.attack, fmt: secs, onInput: v => set('attack', v) });
          W.slider(cols, { label: 'Release', min: 0.02, max: 1, log: true, value: p.release, fmt: secs, onInput: v => set('release', v) });
          W.slider(cols, { label: 'Make-up gain', min: 0, max: 18, step: 0.5, value: p.makeup, fmt: v => '+' + v.toFixed(1) + ' dB', onInput: v => set('makeup', v) });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.toggle(row, { label: 'Bypass (hear it without)', value: false, onChange(v) { wet.gain.setTargetAtTime(v ? 0 : 1, ctx.currentTime, 0.02); dry.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, 0.02); } });
          W.text(el, 'The coloured line is the rule: below the threshold nothing changes; above it the line flattens. The amber bar shows how hard the compressor is pulling down right now.');
        }
      },
      {
        id: 'sidechain', title: 'Sidechain: making room for the kick',
        intro: '<p>Kick and bass want the same space, and so do kick and big chords. Dance music’s answer is <b>sidechain compression</b>: a compressor on the bass and pads that <em>listens to the kick</em>. Every time the kick hits, everything else ducks out of the way, then swells back.</p><p>Used gently, it is invisible and simply makes the kick clear. Used hard, the whole track <b>pumps</b> in time, and that breathing became a sound of its own.</p>',
        mission: 'Make it pump: depth above 60%, release between 100 and 300 ms, with the band playing.',
        tip: 'Set the release so the volume is back up just before the next kick. Too short and you hear nothing; too long and the track never recovers. Then try muting the kick itself and keeping the pump.',
        heard: [['Daft Punk, “One More Time”', 'The whole sample breathes around the kick. For many people this is the record that made the pump a style.'], ['Eric Prydz, “Call on Me”', 'The effect at full strength: the chords almost disappear on every beat.'], ['Benny Benassi, “Satisfaction”', 'A buzzing bass chopped into rhythm by its own sidechain.']],
        mount(el, L) {
          const KICK = 'x...x...x...x...', bus = mkBus(L, { room: true }), ctx = bus.ctx, col = L.color;
          const st = S.blank(); st.mute.lead = 1; st.bpm = 124; st.scale = 'minor'; st.key = 9; st.prog = ['i', 'VI', 'III', 'VII']; st.drums = S.groove('four');
          st.chords.patch = 'supersaw'; st.mix.chords = 0.8; st.bass.bars = S.gen.bass('roots', st); st.bass.patch = 'reese';
          const p = { depth: 0, release: 0.2, kick: true };
          let duck = null;
          const cv = W.canvas(el, { h: 110, draw(c, w, hh) {
            const beat = 60 / st.bpm, X = t => 8 + t / (beat * 4) * (w - 16), base = hh - 16;
            c.beginPath(); c.moveTo(X(0), base);
            for (let i = 0; i <= 240; i++) { const t = i / 240 * beat * 4, tb = t % beat; c.lineTo(X(t), base - (1 - p.depth * Math.exp(-tb / (p.release / 3))) * (base - 10)); }
            c.lineTo(X(beat * 4), base); c.closePath(); c.globalAlpha = 0.45; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
            c.fillStyle = '#fff'; for (let b = 0; b < 4; b++) c.fillRect(X(b * beat), 8, 3, base - 8);
            c.fillStyle = 'rgba(255,255,255,.5)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText('white: kicks · colour: volume of everything else', 14, hh - 3);
          } });
          const seq = S.player(() => st, {
            dest: () => bus.in,
            wire(tr) { duck = ctx.createGain(); duck.connect(bus.in); ['chords', 'bass', 'lead'].forEach(k => { tr[k].disconnect(); tr[k].connect(duck); }); },
            before(i, t) {
              st.drums.kick = p.kick ? KICK : E;
              if (KICK[i] === 'x' && duck && p.depth > 0) { duck.gain.setTargetAtTime(1 - p.depth, t, 0.004); duck.gain.setTargetAtTime(1, t + 0.025, p.release / 3); }
            },
            ui(i) { if (i === 0 && p.depth >= 0.6 && p.release >= 0.1 && p.release <= 0.3) L.pass(); }
          });
          const row = W.row(el);
          W.slider(row, { label: 'Depth', min: 0, max: 0.95, step: 0.01, value: 0, fmt: pct, onInput(v) { p.depth = v; cv.redraw(); } });
          W.slider(row, { label: 'Release', min: 0.04, max: 0.5, log: true, value: p.release, fmt: secs, onInput(v) { p.release = v; cv.redraw(); } });
          const row2 = W.row(el, 'mid');
          W.play(row2, seq);
          W.toggle(row2, { label: 'Kick audible', value: true, onChange(v) { p.kick = v; } });
          W.text(el, 'Switch the kick off once the pump is set. The ducking stays, driven by a kick nobody hears: a standard trick for pads and breakdowns.');
        }
      },
      {
        id: 'stereo', title: 'The stereo stage',
        intro: '<p>Two speakers let you place each part somewhere between left and right. <b>Panning</b> is the simplest way to stop instruments masking each other: give them different seats.</p><p>Two rules of thumb. <b>Keep the low end in the middle</b>: kick and bass carry the most energy, and both speakers should share the load (clubs are often close to mono anyway). <b>Spread the rest</b>: put parts that occupy similar ranges on opposite sides.</p>',
        mission: 'Put the drums and the bass in the centre, and the keys and the lead on opposite sides.',
        tip: 'Check your mix in mono from time to time. If a part vanishes or the balance falls apart, the width was hiding a problem.',
        heard: [['Early stereo Beatles records', 'Drums hard left, voices hard right: stereo was new and nobody had rules yet. It sounds odd on headphones.'], ['Most dance records', 'Kick, bass and lead voice dead centre; hats, pads and effects out wide.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), ctx = bus.ctx, st = S.demo(), BASE = { drums: 0.9, bass: 0.85, chords: 0.75, lead: 0.75 };
          st.bpm = 108; st.chords.style = 'arp';
          const P = { drums: ['🥁', 'Drums', 0.55, 0.3], bass: ['🎸', 'Bass', -0.6, 0.4], chords: ['🎹', 'Keys', 0.1, 0.7], lead: ['🎤', 'Lead', -0.1, 0.85] };
          let pans = {};
          const box = el.appendChild(h('div.stagebox')), els = {};
          const apply = function () {
            S.TRACKS.forEach(function (k) {
              const x = P[k]; els[k].style.left = (x[2] + 1) / 2 * 100 + '%'; els[k].style.top = 6 + x[3] * 52 + '%';
              st.mix[k] = BASE[k] * (0.3 + 0.7 * x[3]);
              if (pans[k]) pans[k].pan.setTargetAtTime(x[2], ctx.currentTime, 0.03);
            });
            const mid = k => Math.abs(P[k][2]) <= 0.15, a = P.chords[2], b = P.lead[2], wide = Math.abs(a) >= 0.3 && Math.abs(b) >= 0.3 && a * b < 0;
            L.status('Drums ' + (mid('drums') ? 'centred ✓' : 'off-centre') + ' · bass ' + (mid('bass') ? 'centred ✓' : 'off-centre') + ' · keys and lead ' + (wide ? 'on opposite sides ✓' : 'not yet apart'));
            return mid('drums') && mid('bass') && wide;
          };
          S.TRACKS.forEach(function (k) {
            const d = els[k] = box.appendChild(h('div.player', h('span', P[k][0]), h('small', P[k][1])));
            const move = function (e) { const r = box.getBoundingClientRect(); P[k][2] = T.clamp((e.clientX - r.left) / r.width * 2 - 1, -1, 1); P[k][3] = T.clamp(((e.clientY - r.top) / r.height * 100 - 6) / 52 - 0.25, 0, 1); apply(); };
            d.addEventListener('pointerdown', e => { A.init(); quiet(() => d.setPointerCapture(e.pointerId)); d.classList.add('down'); e.preventDefault(); });
            d.addEventListener('pointermove', e => { if (d.classList.contains('down')) move(e); });
            const up = () => { if (d.classList.contains('down')) { d.classList.remove('down'); if (apply()) L.pass(); } };
            d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
          });
          const seq = S.player(() => st, { dest: () => bus.in, wire(tr) {
            pans = {};
            if (!ctx.createStereoPanner) return;
            S.TRACKS.forEach(k => { const pn = ctx.createStereoPanner(); tr[k].disconnect(); tr[k].connect(pn); pn.connect(bus.in); pans[k] = pn; });
            apply();
          } });
          W.play(W.row(el, 'mid'), seq);
          W.text(el, 'Drag the players. Left and right is panning. Towards the bottom is the front of the stage, nearer to you and louder; the top is the back. Headphones help.');
          apply();
        }
      },
      {
        id: 'digital', title: 'Samples and bits',
        intro: '<p>A computer stores sound as a long list of numbers. Two settings decide how faithful that list is. The <b>sample rate</b> is how many times per second the wave is measured: a recording can only hold frequencies up to <em>half</em> its sample rate, so CDs use 44,100 per second to cover the 20 kHz we can hear. The <b>bit depth</b> is how finely each measurement is graded: 16 bits gives 65,536 levels; 4 bits gives 16, and the rounding errors become audible grit.</p><p>Lower both and you get the dull, crunchy sound of early samplers, which producers now add on purpose.</p>',
        mission: 'Play the loop at CD quality, then starve it: once below 8 kHz sample rate, once at 4 bits or fewer.',
        tip: 'Lo-fi is a colour. A touch of sample-rate reduction on hats, or 12-bit grit on drums, is how a sterile loop gets some dirt under its nails.',
        heard: [['E-mu SP-1200 (1987)', 'A drum sampler with 12 bits at about 26 kHz. Its crunch is the sound of golden-age hip-hop and a good deal of early house.'], ['Game consoles of the 1980s', 'A few bits and a handful of channels. Chiptune turned those limits into a genre.'], ['The compact disc', '44.1 kHz and 16 bits: enough for the whole range of human hearing, which is why the format lasted.']],
        mount(el, L) {
          const RATES = [44100, 22050, 11025, 8000, 5512, 4000, 2000], BITS = [16, 12, 8, 6, 4, 3, 2];
          const bus = mkBus(L), ctx = bus.ctx, st = S.demo(), col = L.color;
          st.bpm = 100; st.prog = ['vi', 'IV']; st.bass.bars = S.gen.bass('eighths', st); st.lead.bars = S.gen.lead(st);
          const dur = 60 / st.bpm / 4, len = 32 * dur;
          let clean = null, src = null, t0 = 0, rate = 44100, bits = 16, playing = false;
          const read = el.appendChild(h('div.big-read', 'Preparing the loop…'));
          const crush = function (buf) {
            const out = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate), holdN = Math.max(1, Math.round(buf.sampleRate / rate)), q = Math.pow(2, bits - 1);
            for (let ch = 0; ch < buf.numberOfChannels; ch++) {
              const a = buf.getChannelData(ch), b = out.getChannelData(ch); let v = 0;
              for (let i = 0; i < a.length; i++) { if (i % holdN === 0) v = bits >= 16 ? a[i] : Math.round(a[i] * q) / q; b[i] = v; }
            }
            return out;
          };
          const stop = () => { if (src) { quiet(() => src.stop()); src = null; } };
          const start = function () {
            if (!clean) return;
            const off = src ? (ctx.currentTime - t0) % len : 0;
            stop();
            src = ctx.createBufferSource(); src.buffer = crush(clean); src.loop = true; src.connect(bus.in); src.start(0, off); t0 = ctx.currentTime - off;
          };
          const show = function () {
            read.textContent = clean ? 'Up to ' + hz(rate / 2) + ' survives  ·  ' + Math.pow(2, bits).toLocaleString('en') + ' loudness levels' : 'Preparing the loop…';
            cv.redraw();
            if (!playing) return;
            if (rate === 44100 && bits === 16) L.collect('clean', 3, 'versions heard');
            if (rate < 8000) L.collect('rate', 3, 'versions heard');
            if (bits <= 4) L.collect('bits', 3, 'versions heard');
          };
          const cv = W.canvas(el, { h: 130, draw(c, w, hh) {
            const f = x => 0.62 * Math.sin(x * 4 * Math.PI) + 0.25 * Math.sin(x * 14 * Math.PI + 1), mid = hh / 2, amp = hh / 2 - 10, n = Math.max(3, Math.round(rate / 44100 * 160)), q = Math.pow(2, Math.min(bits, 10) - 1);
            c.beginPath(); for (let i = 0; i <= 300; i++) { const X = i / 300 * w, Y = mid - f(i / 300) * amp; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
            c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.stroke();
            c.beginPath();
            for (let k = 0; k < n; k++) { const v = Math.round(f(k / n) * q) / q, Y = mid - v * amp; if (k) c.lineTo(k / n * w, Y); else c.moveTo(0, Y); c.lineTo((k + 1) / n * w, Y); }
            c.strokeStyle = col; c.lineWidth = 2; c.stroke();
          } });
          const sim = { playing: false, onchange: null, toggle() {
            if (!clean) return;
            playing = !playing; sim.playing = playing;
            if (playing) start(); else stop();
            if (sim.onchange) sim.onchange(playing);
            show();
          } };
          L.onStop(stop);
          const rs = W.seg(el, { label: 'Sample rate', options: RATES.map(r => ({ value: r, label: r >= 10000 ? (r / 1000).toFixed(1) + ' kHz' : (r / 1000).toFixed(r % 1000 ? 1 : 0) + ' kHz' })), value: rate, onChange(v) { rate = v; if (playing) start(); show(); } });
          const bs = W.seg(el, { label: 'Bit depth', options: BITS.map(b => ({ value: b, label: b + ' bit' })), value: bits, onChange(v) { bits = v; if (playing) start(); show(); } });
          const row = W.row(el, 'mid');
          W.play(row, sim, { label: 'Play the loop' });
          const preset = (r, b) => () => { rate = r; bits = b; rs.set(r); bs.set(b); if (playing) start(); show(); };
          W.btn(row, 'CD', preset(44100, 16), 'ghost');
          W.btn(row, 'Old sampler', preset(22050, 12), 'ghost');
          W.btn(row, 'Telephone', preset(8000, 8), 'ghost');
          W.btn(row, 'Toy', preset(4000, 4), 'ghost');
          W.text(el, 'Grey: the original wave. Colour: what is stored. Fewer samples make wider steps and lose the fast wiggles; fewer bits make taller steps and add noise.');
          A.render(len, function (buses) {
            const tr = S.makeTracks(buses.out, st);
            for (let i = 0; i < 32; i++) S.playStep(st, i % 16, Math.floor(i / 16), i * dur, dur, tr);
          }).then(function (buf) { clean = buf; show(); }).catch(function () { read.textContent = 'This browser cannot prepare the loop.'; });
        }
      }
    ]
  });
})();
