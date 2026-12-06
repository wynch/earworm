// Chapter 9: Sound waves. Chapter 10: Synthesis.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const quiet = fn => { try { fn(); } catch (e) { /* already stopped */ } };
  // A place for a lesson to play into, with an analyser on it. It is wired straight to the master chain, so it survives
  // A.stopAll(), and it is unplugged when the lesson closes. o: { fft, room (a touch of reverb), raw (skip the limiter) }
  const mkBus = EW.bus = function (L, o) {
    o = o || {};
    const ctx = A.init(), g = ctx.createGain(), an = ctx.createAnalyser();
    an.fftSize = o.fft || 2048; an.smoothingTimeConstant = 0.75;
    g.connect(an); g.connect(o.raw ? A.master.vol : A.master.input);
    if (o.room) { const s = ctx.createGain(); s.gain.value = 0.14; g.connect(s); s.connect(A.master.revIn); }
    L.onStop(() => quiet(() => g.disconnect()));
    return { in: g, an, ctx };
  };
  const hz = v => (v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 0 : 1) + ' kHz' : Math.round(v) + ' Hz');
  const secs = v => (v < 1 ? Math.round(v * 1000) + ' ms' : v.toFixed(1) + ' s');
  EW.fmtHz = hz; EW.fmtSecs = secs;
  const noteOf = function (f) { const m = T.fromFreq(f), n = Math.round(m), c = Math.round((m - n) * 100); return T.nameOct(n) + (c ? (c > 0 ? ' +' : ' −') + Math.abs(c) + ' cents' : ''); };
  // Vertical bars you drag, like organ drawbars. vals is changed in place.
  const drawbars = function (parent, vals, onChange) {
    const el = parent.appendChild(h('div.bars')), fills = [], cols = [];
    const set = function (i, v) { vals[i] = T.clamp(v, 0, 1); fills[i].style.height = vals[i] * 100 + '%'; cols[i].setAttribute('aria-valuenow', Math.round(vals[i] * 100)); };
    vals.forEach(function (v, i) {
      const f = h('i'), c = h('div', { role: 'slider', tabindex: 0, 'aria-label': 'Harmonic ' + (i + 1), 'aria-valuemin': 0, 'aria-valuemax': 100,
        onkeydown(e) { const d = e.key === 'ArrowUp' ? 0.05 : e.key === 'ArrowDown' ? -0.05 : 0; if (d) { e.preventDefault(); set(i, vals[i] + d); onChange(); } } }, f, h('span', String(i + 1)));
      fills.push(f); cols.push(el.appendChild(c));
    });
    const at = function (e) {
      const k = document.elementFromPoint(e.clientX, e.clientY), c = k && k.closest ? k.closest('.bars > div') : null, i = cols.indexOf(c);
      if (i < 0) return;
      const r = c.getBoundingClientRect(), v = 1 - (e.clientY - r.top) / r.height;
      set(i, v < 0.05 ? 0 : v); onChange();
    };
    let down = false;
    el.addEventListener('pointerdown', e => { A.init(); down = true; quiet(() => el.setPointerCapture(e.pointerId)); at(e); });
    el.addEventListener('pointermove', e => { if (down) at(e); });
    const up = () => { down = false; };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    vals.forEach((v, i) => set(i, v));
    return { el, set(list) { list.forEach((v, i) => set(i, v)); onChange(); } };
  };

  EW.chapter({
    id: 'waves', world: 'sound', title: 'Sound waves', tagline: 'What a sound is made of', icon: '〰️', color: 'sky',
    lessons: [
      {
        id: 'pitch', title: 'Sound is a wobble',
        intro: '<p>A sound is air pressure wobbling back and forth. Two numbers describe the simplest wobble, the <b>sine wave</b>. <b>Frequency</b> is how many wobbles per second, counted in hertz (Hz): we hear it as <em>pitch</em>. <b>Amplitude</b> is how big the wobble is: we hear it as <em>loudness</em>.</p><p>One fact rules everything else: <b>double the frequency and the note rises exactly one octave</b>. The A that orchestras tune to is 440 Hz; the next A up is 880.</p>',
        mission: 'Tune the wave to 440 Hz, then to the A one octave higher.',
        tip: 'Pitch works by multiplying, not adding. From 110 to 220 Hz is an octave; from 4,000 to 4,110 Hz is barely a step. That is why a mixing desk’s frequency knobs are spaced the way they are.',
        heard: [['An orchestra tuning up', 'The oboe plays an A at 440 Hz (or a hair above) and everyone matches it.'], ['The sub-bass of most electronic music', 'Close to a pure sine wave: all weight, no edge.']],
        mount(el, L) {
          const ctx = A.init(), osc = ctx.createOscillator(), amp = ctx.createGain(), gate = ctx.createGain(), an = ctx.createAnalyser();
          let f = 220;
          an.fftSize = 2048; osc.frequency.value = f; amp.gain.value = 0.6; gate.gain.value = 0;
          osc.connect(amp); amp.connect(an); amp.connect(gate); gate.connect(A.master.input); osc.start();
          L.onStop(() => { quiet(() => osc.stop()); quiet(() => gate.disconnect()); });
          const read = el.appendChild(h('div.big-read', ''));
          W.scope(el, { analyser: an, mode: 'wave', window: 0.012, h: 140 });
          const setF = function (v) {
            f = T.clamp(v, 55, 1760); osc.frequency.setTargetAtTime(f, ctx.currentTime, 0.015);
            read.textContent = f.toFixed(f < 200 ? 1 : 0) + ' Hz  ·  ' + noteOf(f);
            if (Math.abs(f - 440) < 4) L.collect('440', 2, 'targets hit');
            if (Math.abs(f - 880) < 8) L.collect('880', 2, 'targets hit');
          };
          const fs = W.slider(el, { label: 'Frequency', min: 55, max: 1760, log: true, value: f, unit: 'Hz', onInput: setF });
          W.slider(el, { label: 'Amplitude', min: 0, max: 1, step: 0.01, value: 0.6, fmt: v => Math.round(v * 100) + '%', onInput(v) { amp.gain.setTargetAtTime(v, ctx.currentTime, 0.02); } });
          const row = W.row(el, 'mid');
          W.toggle(row, { label: 'Sound', value: false, onChange(v) { gate.gain.setTargetAtTime(v ? 0.3 : 0, ctx.currentTime, 0.03); } });
          W.btn(row, '÷ 2', () => { setF(f / 2); fs.set(f); }, 'ghost');
          W.btn(row, '× 2', () => { setF(f * 2); fs.set(f); }, 'ghost');
          W.text(el, 'The picture shows 12 thousandths of a second. Higher notes fit more wobbles into it.');
          setF(f);
        }
      },
      {
        id: 'harmonics', title: 'Tone colour is a stack of sines',
        intro: '<p>A flute and a trumpet can play the same note at the same loudness, and nobody confuses them. The difference is <b>timbre</b>, and here is its secret: almost every musical sound is <b>many sine waves at once</b>. The lowest, the <em>fundamental</em>, gives the pitch. Above it sit <em>harmonics</em> at 2, 3, 4, 5… times its frequency. Their balance is the tone colour.</p><p>Drag the eight bars to mix harmonics and watch the wave change shape.</p>',
        mission: 'Build a square wave: odd harmonics only (1, 3, 5, 7), each one quieter than the last.',
        tip: 'Bright sounds have strong high harmonics, dull ones do not. Every tone control you will ever meet, from a filter to an equaliser, works by changing that balance.',
        heard: [['Hammond organ', 'Its nine drawbars are this lesson: each one sets the level of one pure tone in the stack.'], ['A clarinet', 'Mostly odd harmonics, which is why it sounds hollow, like a square wave.']],
        mount(el, L) {
          const F0 = 220, vals = [1, 0, 0, 0, 0, 0, 0, 0];
          const ctx = A.init(), sum = ctx.createGain(), gate = ctx.createGain(), an = ctx.createAnalyser();
          an.fftSize = 2048; sum.gain.value = 0.5; gate.gain.value = 0;
          const gains = vals.map(function (v, i) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.frequency.value = F0 * (i + 1); g.gain.value = 0; o.connect(g); g.connect(sum); o.start();
            L.onStop(() => quiet(() => o.stop()));
            return g;
          });
          sum.connect(an); sum.connect(gate); gate.connect(A.master.input);
          L.onStop(() => quiet(() => gate.disconnect()));
          W.scope(el, { analyser: an, mode: 'wave', window: 2 / F0, h: 130 });
          const apply = function () {
            vals.forEach((v, i) => gains[i].gain.setTargetAtTime(v * 0.5, ctx.currentTime, 0.02));
            const even = [1, 3, 5, 7].every(i => vals[i] < 0.1), odd = vals[0] >= 0.6 && vals[2] >= 0.18 && vals[2] <= 0.5 && vals[4] >= 0.08 && vals[4] < vals[2] && vals[6] >= 0.04 && vals[6] < vals[4];
            L.status(even ? (odd ? 'That is a square wave ✓' : 'Evens are silent ✓. Now step the odd ones down: about 1, ⅓, ⅕, 1⁄7') : 'Harmonics 2, 4, 6 and 8 must be silent');
            if (even && odd) L.pass();
          };
          const bars = drawbars(el, vals, apply);
          const row = W.row(el, 'mid');
          W.toggle(row, { label: 'Sound', value: false, onChange(v) { gate.gain.setTargetAtTime(v ? 0.35 : 0, ctx.currentTime, 0.03); } });
          W.btn(row, 'Pure sine', () => bars.set([1, 0, 0, 0, 0, 0, 0, 0]), 'ghost');
          W.btn(row, 'Sawtooth', () => bars.set([1, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6, 1 / 7, 1 / 8]), 'ghost');
          W.btn(row, W.ICON.dice + '<span>Random</span>', () => bars.set(vals.map((_, i) => (i ? Math.random() * Math.random() : 1))), 'ghost');
          W.btn(row, W.ICON.play + '<span>A real square wave</span>', () => A.note(57, { patch: 'square', dur: 1.2 }), 'ghost');
          W.text(el, 'Bar 1 is the fundamental at 220 Hz; bar 2 is 440 Hz, bar 3 is 660 Hz, and so on. A sawtooth has every harmonic, each at 1⁄n of the first.');
          apply();
        }
      },
      {
        id: 'beating', title: 'Two waves: beating',
        intro: '<p>Play two notes that are almost, but not quite, the same pitch and you hear neither: you hear one note that <b>pulses</b>. The two waves drift in and out of step, reinforcing each other, then cancelling. The pulse rate equals the <em>difference</em> between the frequencies: 220 Hz against 224 Hz beats four times a second.</p><p>Musicians tune by listening for the beating to slow down and stop. Synth designers do the opposite, and detune on purpose.</p>',
        mission: 'Make the waves beat about four times a second, then tune them until the beating stops.',
        tip: 'A little detuning is life: two oscillators a few cents apart sound thicker and warmer than one. It is the cheapest trick in synthesis, and the next chapter leans on it.',
        heard: [['A guitarist tuning two strings', 'The wobble between them slows as the strings agree, then disappears.'], ['Trance “supersaw” leads', 'Seven sawtooth waves, all slightly out of tune with each other: beating turned into a wall of sound.']],
        mount(el, L) {
          const ctx = A.init(), sum = ctx.createGain(), gate = ctx.createGain(), an = ctx.createAnalyser();
          const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
          let f2 = 220 + T.pick([-9, -7, 7, 9]);
          an.fftSize = 32768; sum.gain.value = 0.45; gate.gain.value = 0; o1.frequency.value = 220; o2.frequency.value = f2;
          o1.connect(sum); o2.connect(sum); sum.connect(an); sum.connect(gate); gate.connect(A.master.input); o1.start(); o2.start();
          L.onStop(() => { quiet(() => o1.stop()); quiet(() => o2.stop()); quiet(() => gate.disconnect()); });
          const buf = new Float32Array(an.fftSize), read = el.appendChild(h('div.big-read', '')), col = L.color;
          W.canvas(el, { h: 130, animate: true, draw(c, w, hh) {
            an.getFloatTimeDomainData(buf);
            const n = Math.min(buf.length, Math.floor(ctx.sampleRate * 0.6)), per = n / w;
            c.fillStyle = col;
            for (let x = 0; x < w; x++) {
              let mx = 0;
              for (let i = Math.floor(x * per), e = Math.floor((x + 1) * per); i < e; i += 4) { const a = Math.abs(buf[i]); if (a > mx) mx = a; }
              const y = mx * (hh / 2 - 6);
              c.fillRect(x, hh / 2 - y, 1, y * 2 + 1);
            }
          } });
          const show = function () {
            const d = Math.abs(f2 - 220);
            read.textContent = d < 0.25 ? 'In tune: no beating' : d.toFixed(1) + ' beats per second';
            if (d >= 3.5 && d <= 4.5) L.collect('four', 2, 'steps done');
            if (d < 0.25) L.collect('zero', 2, 'steps done');
          };
          W.slider(el, { label: 'Second wave', min: 208, max: 232, step: 0.1, value: f2, unit: 'Hz', onInput(v) { f2 = v; o2.frequency.setTargetAtTime(v, ctx.currentTime, 0.02); show(); } });
          W.toggle(W.row(el, 'mid'), { label: 'Sound', value: false, onChange(v) { gate.gain.setTargetAtTime(v ? 0.3 : 0, ctx.currentTime, 0.03); } });
          W.text(el, 'The first wave stays at 220 Hz. The picture shows the loudness of the two together over half a second or so.');
          show();
        }
      },
      {
        id: 'adsr', title: 'The shape of a note',
        intro: '<p>A sound also has a life in time. A piano note starts at once and fades; a violin can swell in slowly and hold. Synths describe this with four numbers, the <b>ADSR envelope</b>. <b>Attack</b>: how long the note takes to reach full volume. <b>Decay</b>: how long it takes to fall to the <b>Sustain</b> level, where it stays while you hold the key. <b>Release</b>: how long it rings after you let go.</p><p>The same waveform becomes a pluck, an organ or a pad purely through its envelope.</p>',
        mission: 'Shape a pluck (instant attack, no sustain, short decay) and a pad (slow attack, long release), and play each.',
        tip: 'Fast music wants short envelopes. A pad with a two-second release turns quick chord changes into fog; shorten it and the harmony clears.',
        heard: [['Vangelis, “Blade Runner” main titles', 'Brass-like synth chords that swell in slowly: long attack, long release.'], ['House and techno stabs', 'The opposite: instant attack, no sustain, so the chord is all rhythm.']],
        mount(el, L) {
          const env = { a: 0.01, d: 0.3, s: 0.5, r: 0.3 };
          const patch = () => Object.assign({ wave: 'sawtooth', filter: 'lowpass', cutoff: 2600, res: 0.7, gain: 0.3 }, env);
          const col = L.color;
          const cv = W.canvas(el, { h: 130, draw(c, w, hh) {
            const hold = 0.5, total = env.a + env.d + hold + env.r, x = t => 8 + t / total * (w - 16), y = v => hh - 16 - v * (hh - 30);
            const pts = [[0, 0], [env.a, 1], [env.a + env.d, env.s], [env.a + env.d + hold, env.s], [total, 0]];
            c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(x(p[0]), y(p[1])) : c.moveTo(x(p[0]), y(p[1]))));
            c.strokeStyle = col; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke();
            c.lineTo(x(total), y(0)); c.closePath(); c.globalAlpha = 0.18; c.fillStyle = col; c.fill(); c.globalAlpha = 1;
            c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '700 11px system-ui, sans-serif'; c.textAlign = 'center';
            [['A', env.a / 2], ['D', env.a + env.d / 2], ['S', env.a + env.d + hold / 2], ['R', total - env.r / 2]].forEach(l => c.fillText(l[0], x(l[1]), hh - 3));
          } });
          const sl = {};
          const cols = W.box(el, 'cols');
          sl.a = W.slider(cols, { label: 'Attack', min: 0.002, max: 2, log: true, value: env.a, fmt: secs, onInput(v) { env.a = v; cv.redraw(); } });
          sl.d = W.slider(cols, { label: 'Decay', min: 0.02, max: 2, log: true, value: env.d, fmt: secs, onInput(v) { env.d = v; cv.redraw(); } });
          sl.s = W.slider(cols, { label: 'Sustain', min: 0, max: 1, step: 0.01, value: env.s, fmt: v => Math.round(v * 100) + '%', onInput(v) { env.s = v; cv.redraw(); } });
          sl.r = W.slider(cols, { label: 'Release', min: 0.02, max: 3, log: true, value: env.r, fmt: secs, onInput(v) { env.r = v; cv.redraw(); } });
          const load = function (e) { Object.assign(env, e); Object.keys(sl).forEach(k => sl[k].set(env[k])); cv.redraw(); };
          W.keyboard(el, { from: 48, to: 72, patch, onDown() {
            if (env.a <= 0.02 && env.s <= 0.05 && env.d <= 0.4) L.collect('pluck', 2, 'shapes played');
            if (env.a >= 0.3 && env.r >= 0.5 && env.s >= 0.4) L.collect('pad', 2, 'shapes played');
          } });
          const row = W.row(el, 'mid');
          W.btn(row, 'Organ', () => load({ a: 0.005, d: 0.05, s: 1, r: 0.05 }), 'ghost');
          W.btn(row, 'Piano-like', () => load({ a: 0.004, d: 1.3, s: 0, r: 0.3 }), 'ghost');
          W.text(el, 'Hold a key down to hear the sustain; let go to hear the release.');
        }
      }
    ]
  });

  // ---- Chapter 10 -----------------------------------------------------------------------------
  const VOWELS = [['ee', 270, 2290], ['eh', 530, 1840], ['ah', 730, 1090], ['oh', 570, 840], ['oo', 300, 870]];
  const MATCH = {
    wave: { label: 'Wave', opts: [['sawtooth', 'Saw'], ['square', 'Square']] },
    tone: { label: 'Filter', opts: [[350, 'Dark'], [1300, 'Medium'], [6000, 'Bright']] },
    res: { label: 'Resonance', opts: [[0.7, 'Smooth'], [12, 'Sharp']] },
    shape: { label: 'Envelope', opts: [['pluck', 'Pluck'], ['held', 'Held'], ['slow', 'Slow']] }
  };
  const SHAPES = { pluck: { a: 0.003, d: 0.18, s: 0, r: 0.12 }, held: { a: 0.005, d: 0.1, s: 0.9, r: 0.08 }, slow: { a: 0.3, d: 0.3, s: 0.85, r: 0.4 } };

  EW.chapter({
    id: 'synth', world: 'sound', title: 'Synthesis', tagline: 'Building sounds from nothing', icon: '🎚️', color: 'violet',
    lessons: [
      {
        id: 'osc', title: 'Oscillators: the raw material',
        intro: '<p>A synthesiser starts with an <b>oscillator</b>: a circuit (or a few lines of code) that repeats a simple wave shape. Four shapes cover most needs. <b>Sine</b>: pure, no harmonics. <b>Triangle</b>: soft and hollow. <b>Square</b>: hollow and buzzy, odd harmonics. <b>Sawtooth</b>: bright and rich, every harmonic.</p><p>One oscillator sounds thin. Stack several copies and <b>detune</b> them slightly and the sound grows wide and alive. Add a <em>sub-oscillator</em> an octave down for weight.</p>',
        mission: 'Build a supersaw: sawtooth wave, at least five voices, detuned by 10 to 40 cents. Then play it.',
        tip: 'Detune is a seasoning. A few cents gives warmth; twenty gives a huge trance lead; fifty sounds seasick. Low notes need less of it than high ones.',
        heard: [['Trance leads of the late 1990s', 'Roland’s JP-8000 put seven detuned sawtooth waves under one key and called it the “supersaw”.'], ['The Reese bass', 'The same trick played low and slow: two or three saws rubbing against each other.'], ['Wendy Carlos, “Switched-On Bach” (1968)', 'A Moog modular, one note at a time, built from these basic waves.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), p = { wave: 'sawtooth', unison: 1, spread: 0, sub: 0 };
          const patch = () => ({ wave: p.wave, unison: p.unison, spread: p.spread, sub: p.sub, filter: 'none', a: 0.01, d: 0.2, s: 0.9, r: 0.2, gain: 0.26 });
          const cols = W.box(el, 'cols');
          W.scope(cols, { analyser: bus.an, mode: 'wave', window: 0.016, h: 110 });
          W.scope(cols, { analyser: bus.an, mode: 'spectrum', h: 110 });
          W.seg(el, { label: 'Wave shape', options: [['sine', 'Sine'], ['triangle', 'Triangle'], ['square', 'Square'], ['sawtooth', 'Sawtooth']].map(x => ({ value: x[0], label: x[1] })), value: p.wave, onChange(v) { p.wave = v; } });
          const row = W.row(el);
          W.slider(row, { label: 'Voices', min: 1, max: 7, step: 1, value: 1, onInput(v) { p.unison = v; } });
          W.slider(row, { label: 'Detune', min: 0, max: 50, step: 1, value: 0, unit: 'cents', onInput(v) { p.spread = v; } });
          W.toggle(row, { label: 'Sub-oscillator', value: false, onChange(v) { p.sub = v ? 0.6 : 0; } });
          W.keyboard(el, { from: 36, to: 72, patch, dest: () => bus.in, onDown() { if (p.wave === 'sawtooth' && p.unison >= 5 && p.spread >= 10 && p.spread <= 40) L.pass(); } });
          W.text(el, 'Left: the wave. Right: its harmonics, low to high. Hold a key and switch shapes to see why a sine looks lonely in the right-hand picture.');
        }
      },
      {
        id: 'filter', title: 'Filters: carving the tone',
        intro: '<p>Start with a bright wave, then take harmonics away: that is <b>subtractive synthesis</b>, and the tool is the <b>filter</b>. A <em>low-pass</em> filter lets the lows through and cuts everything above its <b>cutoff</b> frequency: turn it down and the sound goes from fizzy to muffled. <b>Resonance</b> boosts a narrow band right at the cutoff, so you hear the filter “sing” as it moves.</p><p>Drag across the pad while the band plays. Left and right is cutoff, up is resonance.</p>',
        mission: 'Start the band, then sweep the cutoff from below 300 Hz to above 5 kHz.',
        tip: 'Automate the cutoff over eight or sixteen bars and you have a build-up for free. A slow filter opening is one of the oldest ways to raise energy without adding a single note.',
        heard: [['Stardust, “Music Sounds Better with You”', 'A whole disco loop pushed through a low-pass filter that opens and closes: the signature of French touch.'], ['Daft Punk, “Da Funk”', 'The acid bass line that enters later repeats the same few notes. Its filter does the talking.'], ['Phuture, “Acid Tracks”', 'High resonance on a TB-303: the filter itself becomes the melody.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), ctx = bus.ctx, flt = ctx.createBiquadFilter();
          flt.type = 'lowpass'; flt.frequency.value = 900; flt.Q.value = 4; flt.connect(bus.in);
          const st = S.blank(); st.mute.lead = 1; st.bpm = 122; st.scale = 'minor'; st.key = 9; st.prog = ['i7', 'IV', 'VI', 'v7']; st.drums = S.groove('four');
          st.chords.style = 'push'; st.chords.patch = 'supersaw'; st.mix.chords = 0.7; st.bass.bars = S.gen.bass('octaves', st);
          const FR = new Float32Array(56), MAG = new Float32Array(56), PH = new Float32Array(56);
          for (let i = 0; i < 56; i++) FR[i] = 40 * Math.pow(400, i / 55);
          let low = false;
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 150, overlay(c, w, hh, xOf) {
            flt.getFrequencyResponse(FR, MAG, PH);
            c.beginPath();
            for (let i = 0; i < 56; i++) { const y = T.clamp(hh * 0.45 - 20 * Math.log10(Math.max(1e-4, MAG[i])) * 2.2, 2, hh - 14); if (i) c.lineTo(xOf(FR[i]), y); else c.moveTo(xOf(FR[i]), y); }
            c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 2; c.stroke();
          } });
          const seq = S.player(() => st, { dest: () => flt });
          const read = el.appendChild(h('div.big-read', 'Cutoff 900 Hz'));
          W.xy(el, { x: { label: 'Cutoff', min: 60, max: 16000, log: true, value: 900 }, y: { label: 'Resonance', min: 0.5, max: 20, log: true, value: 4 }, onInput(x, y) {
            flt.frequency.setTargetAtTime(x, ctx.currentTime, 0.02); flt.Q.setTargetAtTime(y, ctx.currentTime, 0.02);
            read.textContent = 'Cutoff ' + hz(x);
            if (!seq.playing) return;
            if (x < 300) low = true;
            if (low && x > 5000) L.pass();
          } });
          const row = W.row(el, 'mid');
          W.play(row, seq);
          W.seg(row, { label: 'Type', options: [['lowpass', 'Low-pass'], ['highpass', 'High-pass'], ['bandpass', 'Band-pass']].map(x => ({ value: x[0], label: x[1] })), value: 'lowpass', onChange(v) { flt.type = v; } });
          W.text(el, 'The white line is what the filter lets through. A high-pass does the reverse (it thins the sound out); a band-pass keeps only a slice, like a telephone.');
        }
      },
      {
        id: 'lfo', title: 'LFOs: a hand on the knob',
        intro: '<p>An <b>LFO</b> (low-frequency oscillator) is an oscillator too slow to hear as a note. It is not there to make sound: it <b>turns a knob for you</b>, back and forth, for ever. Point it at pitch and you get <em>vibrato</em>. Point it at volume: <em>tremolo</em>. Point it at a filter’s cutoff and lock its speed to the tempo: the <em>wobble bass</em>.</p>',
        mission: 'Make a wobble bass: start the beat, aim the LFO at the filter, eighth notes or faster, depth above half.',
        tip: 'Sync the LFO to the tempo for rhythm (wobbles, pumping); leave it free and slow for gentle drift. Changing the LFO rate in the middle of a phrase is half of what a dubstep bass line is.',
        heard: [['Skrillex, “Scary Monsters and Nice Sprites”', 'Bass sounds whose filters are driven by tempo-synced LFOs that keep changing speed.'], ['The Smiths, “How Soon Is Now?”', 'Tremolo: an LFO on the guitar’s volume, made into the whole identity of a song.'], ['Any expressive synth lead', 'The player pushes a wheel and an LFO adds vibrato to the held note.']],
        mount(el, L) {
          const BPM = 140, bus = mkBus(L), ctx = bus.ctx;
          const flt = ctx.createBiquadFilter(), trem = ctx.createGain(), vca = ctx.createGain(), lfo = ctx.createOscillator();
          flt.type = 'lowpass'; flt.frequency.value = 620; flt.Q.value = 7; vca.gain.value = 0;
          const oscs = [[-9, 'sawtooth', 1, 0.3], [9, 'sawtooth', 1, 0.3], [0, 'sine', 0.5, 0.5]].map(function (x) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = x[1]; o.detune.value = x[0]; o.frequency.value = 82.4 * x[2]; g.gain.value = x[3]; o.connect(g); g.connect(flt); o.start();
            return { o, mul: x[2] };
          });
          flt.connect(trem); trem.connect(vca); vca.connect(bus.in);
          const gP = ctx.createGain(), gA = ctx.createGain(), gF = ctx.createGain();
          lfo.connect(gP); lfo.connect(gA); lfo.connect(gF); oscs.forEach(x => gP.connect(x.o.detune)); gA.connect(trem.gain); gF.connect(flt.detune); lfo.start();
          L.onStop(() => { oscs.forEach(x => quiet(() => x.o.stop())); quiet(() => lfo.stop()); });
          const p = { target: 'pitch', mult: 2, depth: 0.5, wave: 'sine' };
          let seq = null;
          const apply = function () {
            const t = ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, 0.02);
            set(gP, p.target === 'pitch' ? p.depth * 100 : 0); set(gA, p.target === 'amp' ? p.depth * 0.5 : 0); set(gF, p.target === 'filter' ? p.depth * 2600 : 0);
            trem.gain.setTargetAtTime(p.target === 'amp' ? 1 - p.depth * 0.5 : 1, t, 0.02);
            lfo.type = p.wave; lfo.frequency.setTargetAtTime(BPM / 60 * p.mult, t, 0.02);
            if (seq && seq.playing && p.target === 'filter' && p.mult >= 2 && p.depth >= 0.5) L.pass();
          };
          seq = A.seq({ bpm: BPM, steps: 16,
            step(i, t, dur, bar) {
              if (i === 0) { const f = T.freq([40, 40, 43, 38][bar % 4]); oscs.forEach(x => x.o.frequency.setValueAtTime(f * x.mul, t)); }
              if (i === 0 || i === 10) A.drum('kick', { t }); if (i === 8) A.drum('snare', { t }); if (i % 2 === 0) A.drum('hat', { t, vel: i % 4 ? 0.4 : 0.7 });
            } });
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 120, maxHz: 8000 });
          W.seg(el, { label: 'The LFO moves', options: [{ value: 'pitch', label: 'Pitch (vibrato)' }, { value: 'amp', label: 'Volume (tremolo)' }, { value: 'filter', label: 'Filter (wobble)' }], value: p.target, onChange(v) { p.target = v; apply(); } });
          W.seg(el, { label: 'Speed, locked to the beat', options: [{ value: 0.5, label: '1/2' }, { value: 1, label: '1/4' }, { value: 2, label: '1/8' }, { value: 3, label: '1/8 triplet' }, { value: 4, label: '1/16' }], value: p.mult, onChange(v) { p.mult = v; apply(); } });
          const row = W.row(el);
          W.slider(row, { label: 'Depth', min: 0, max: 1, step: 0.01, value: p.depth, fmt: v => Math.round(v * 100) + '%', onInput(v) { p.depth = v; apply(); } });
          W.seg(row, { label: 'LFO shape', options: [{ value: 'sine', label: 'Smooth' }, { value: 'square', label: 'On/off' }, { value: 'sawtooth', label: 'Ramp' }], value: p.wave, onChange(v) { p.wave = v; apply(); } });
          W.play(W.row(el, 'mid'), seq, { label: 'Start the beat', onChange(on) { vca.gain.setTargetAtTime(on ? 0.34 : 0, ctx.currentTime, 0.03); if (on) apply(); } });
          apply();
        }
      },
      {
        id: 'fm', title: 'FM: one wave shaking another',
        intro: '<p>Vibrato is an LFO wobbling the pitch a few times a second. Now speed that wobble up to hundreds of times a second: it stops sounding like vibrato and becomes <b>new harmonics</b>. That is <b>FM synthesis</b> (frequency modulation): one sine wave, the <em>modulator</em>, shakes the pitch of another, the <em>carrier</em>.</p><p>Two knobs do nearly everything. The <b>ratio</b> between the two frequencies sets the character: whole numbers sound musical, odd fractions sound like metal and bells. The <b>amount</b> sets the brightness.</p>',
        mission: 'Make a bell: pick a ratio that is not a whole number, push the amount above 2, and play three different notes.',
        tip: 'In FM, brightness that fades over the note sounds natural: struck and plucked things start bright and mellow out. That is what the “fade” control does here.',
        heard: [['The Yamaha DX7 (1983)', 'FM in a keyboard anyone could buy. Its glassy electric piano is on a great many 1980s ballads.'], ['a-ha, “Take On Me”', 'The punchy bass is a DX7 preset.'], ['Bells, chimes and metallic hits', 'Still FM’s home ground: no filter can build those clangs.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), fm = { ratio: 1, index: 1.4, decay: 0.35 };
          const patch = () => ({ wave: 'sine', filter: 'none', fm: { ratio: fm.ratio, index: fm.index, decay: fm.decay, hold: 0.1 }, a: 0.003, d: 1.4, s: 0.1, r: 0.7, gain: 0.4 });
          const cols = W.box(el, 'cols');
          W.scope(cols, { analyser: bus.an, mode: 'wave', window: 0.016, h: 110 });
          W.scope(cols, { analyser: bus.an, mode: 'spectrum', h: 110 });
          const rs = W.seg(el, { label: 'Ratio (modulator ÷ carrier)', options: [0.5, 1, 2, 3, 1.41, 3.5, 7.1].map(v => ({ value: v, label: String(v) })), value: fm.ratio, onChange(v) { fm.ratio = v; } });
          const row = W.row(el);
          const is = W.slider(row, { label: 'Amount', min: 0, max: 10, step: 0.1, value: fm.index, onInput(v) { fm.index = v; } });
          const ds = W.slider(row, { label: 'Fade', min: 0.05, max: 2, log: true, value: fm.decay, fmt: secs, onInput(v) { fm.decay = v; } });
          W.keyboard(el, { from: 48, to: 84, patch, dest: () => bus.in, onDown(m) { if (fm.ratio % 1 !== 0 && fm.ratio !== 0.5 && fm.index >= 2) L.collect(m, 3, 'bell notes'); } });
          const load = function (r, i, d) { fm.ratio = r; fm.index = i; fm.decay = d; rs.set(r); is.set(i); ds.set(d); A.note(60, { patch: patch(), dur: 0.8, dest: bus.in }); };
          const pre = W.row(el, 'mid');
          W.btn(pre, 'Electric piano', () => load(1, 1.4, 0.35), 'ghost');
          W.btn(pre, 'Rubber bass', () => load(0.5, 4, 0.12), 'ghost');
          W.btn(pre, 'Brassy', () => load(1, 3.5, 1.6), 'ghost');
          W.text(el, 'Set the amount to zero and you are back to a sine wave. Watch the right-hand picture as you raise it: new peaks appear either side of the note.');
        }
      },
      {
        id: 'drums', title: 'Drums are synths too',
        intro: '<p>The classic drum machines contained no recordings of drums. Roland’s <b>TR-808</b> (1980) built its kick from <b>a sine wave whose pitch drops fast</b> and then rings on. The <b>TR-909</b> (1983) used the same idea, shorter and harder, with a <em>click</em> on the front. Those two recipes account for a remarkable share of the kick drums in electronic music.</p><p>Design your own: where the pitch starts, where it lands, how fast it falls, and how long the tail lasts.</p>',
        mission: 'Design and hit an 808-style kick (long tail, no click) and a 909-style kick (short tail, strong click).',
        tip: 'Tune your kick. Its landing pitch is a note, and when that note is the key of the track (or its fifth), kick and bass stop fighting.',
        heard: [['Afrika Bambaataa, “Planet Rock”', 'The TR-808 announcing itself to the world in 1982.'], ['Daft Punk, “Revolution 909”', 'Named after the machine that is playing it.'], ['Trap and modern hip-hop', 'The 808 kick’s tail, stretched and tuned until it became the bass line.']],
        mount(el, L) {
          const k = { f0: 165, f1: 47, drop: 0.085, decay: 0.34, click: 0.5, drive: 0 }, sl = {}, col = L.color;
          const cv = W.canvas(el, { h: 130, draw(c, w, hh) {
            const total = Math.max(0.5, k.decay * 1.3), X = t => 6 + t / total * (w - 12);
            c.beginPath(); c.moveTo(X(0), hh - 4);
            for (let i = 0; i <= 80; i++) { const t = i / 80 * total; c.lineTo(X(t), hh - 4 - Math.exp(-t / (k.decay / 4)) * (hh - 12)); }
            c.lineTo(X(total), hh - 4); c.closePath(); c.fillStyle = 'rgba(255,255,255,.1)'; c.fill();
            c.beginPath();
            for (let i = 0; i <= 80; i++) {
              const t = i / 80 * total, f = t < k.drop ? k.f0 * Math.pow(k.f1 / k.f0, t / k.drop) : k.f1, y = hh - 8 - Math.log(f / 25) / Math.log(600 / 25) * (hh - 20);
              if (i) c.lineTo(X(t), y); else c.moveTo(X(t), y);
            }
            c.strokeStyle = col; c.lineWidth = 3; c.stroke();
            c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '11px system-ui, sans-serif'; c.textAlign = 'left';
            c.fillText('line: pitch · shade: loudness · width: ' + secs(total), 10, 14);
          } });
          const hit = function (t) {
            A.drum('kick', { t, p: k, vel: 0.95, dest: A.dry });
            if (k.decay >= 0.8 && k.click <= 0.1) L.collect('808', 2, 'kicks made');
            if (k.decay <= 0.4 && k.click >= 0.5) L.collect('909', 2, 'kicks made');
          };
          const seq = A.seq({ bpm: 124, steps: 16, step(i, t) { if (i % 4 === 0) hit(t); if (i % 4 === 2) A.drum('ohat', { t, vel: 0.5 }); if (i === 4 || i === 12) A.drum('clap', { t, vel: 0.6 }); } });
          const cols = W.box(el, 'cols'), mk = (key, o) => { sl[key] = W.slider(cols, Object.assign({ value: k[key], onInput(v) { k[key] = v; cv.redraw(); } }, o)); };
          mk('f0', { label: 'Pitch starts at', min: 60, max: 600, log: true, fmt: hz });
          mk('f1', { label: 'Pitch lands on', min: 30, max: 90, step: 1, fmt: v => hz(v) + ' (' + T.nameOct(Math.round(T.fromFreq(v))) + ')' });
          mk('drop', { label: 'Fall time', min: 0.01, max: 0.4, log: true, fmt: secs });
          mk('decay', { label: 'Tail', min: 0.08, max: 1.6, log: true, fmt: secs });
          mk('click', { label: 'Click', min: 0, max: 1, step: 0.01, fmt: v => Math.round(v * 100) + '%' });
          mk('drive', { label: 'Drive', min: 0, max: 1, step: 0.01, fmt: v => Math.round(v * 100) + '%' });
          const load = function (o) { Object.assign(k, o); Object.keys(sl).forEach(x => sl[x].set(k[x])); cv.redraw(); hit(); };
          const row = W.row(el, 'mid');
          W.btn(row, W.ICON.play + '<span>Hit</span>', () => hit(), 'big');
          W.play(row, seq, { label: 'Four on the floor' });
          W.btn(row, 'Laser zap', () => load({ f0: 600, f1: 40, drop: 0.3, decay: 0.5, click: 0, drive: 0 }), 'ghost');
          W.btn(row, 'Hard and distorted', () => load({ f0: 260, f1: 52, drop: 0.06, decay: 0.55, click: 0.7, drive: 1 }), 'ghost');
        }
      },
      {
        id: 'talk', title: 'Make it talk',
        intro: '<p>Your voice is a subtractive synth. The vocal cords make a buzzy, harmonic-rich wave; your mouth is the filter. Each vowel is a pair of <b>resonant peaks</b>, called <em>formants</em>, whose positions change as you move your tongue and lips. “ee” has one very low peak and one very high; “ah” has the two close together in the middle.</p><p>Put two band-pass filters on a sawtooth, move them, and the synth speaks. Hold the pad and go looking for the vowels.</p>',
        mission: 'Find four of the five vowels on the pad.',
        tip: 'Sweep a band-pass or a resonant filter over any sustained sound and the ear hears a mouth: “wah”, “yoy”, “wow”. Most “talking” bass sounds are that and nothing more.',
        heard: [['Daft Punk, “Around the World”', 'The voice is a synth played through a talk box: a tube carries the sound into the player’s mouth, and the mouth shapes it into words.'], ['Kraftwerk, “The Robots”', 'A vocoder: the formants of a spoken voice are measured and printed on to a synthesiser.'], ['Zapp, “More Bounce to the Ounce”', 'Roger Troutman’s talk box, the model for much of what came after.']],
        mount(el, L) {
          const bus = mkBus(L, { room: true }), ctx = bus.ctx, pre = ctx.createGain(), vca = ctx.createGain();
          pre.gain.value = 0.5; vca.gain.value = 0; vca.connect(bus.in);
          const srcs = [0, 8].map(function (c) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 110; o.detune.value = c; o.connect(pre); o.start(); return o; });
          const bands = [[730, 9, 1], [1090, 11, 0.8], [2700, 10, 0.3]].map(function (x) {
            const f = ctx.createBiquadFilter(), g = ctx.createGain();
            f.type = 'bandpass'; f.frequency.value = x[0]; f.Q.value = x[1]; g.gain.value = x[2]; pre.connect(f); f.connect(g); g.connect(vca);
            return f;
          });
          L.onStop(() => srcs.forEach(o => quiet(() => o.stop())));
          const read = el.appendChild(h('div.big-read', 'Hold the pad'));
          W.scope(el, { analyser: bus.an, mode: 'spectrum', h: 100, maxHz: 5000 });
          const X = { label: 'Second formant', min: 600, max: 3200, log: true, value: 1090 }, Y = { label: 'First formant', min: 190, max: 950, log: true, value: 730 };
          const tags = [];
          const move = function (f2, f1) {
            const t = ctx.currentTime;
            bands[0].frequency.setTargetAtTime(f1, t, 0.02); bands[1].frequency.setTargetAtTime(f2, t, 0.02);
            let best = -1, bd = 0.17;
            VOWELS.forEach(function (v, i) { const d = Math.hypot(Math.log(f1 / v[1]), Math.log(f2 / v[2])); if (d < bd) { bd = d; best = i; } });
            tags.forEach((tg, i) => tg.classList.toggle('on', i === best));
            read.textContent = best < 0 ? 'somewhere between vowels' : '“' + VOWELS[best][0] + '”';
            if (best >= 0) { tags[best].classList.add('seen'); L.collect(VOWELS[best][0], 4, 'vowels found'); }
          };
          const pad = W.xy(el, { x: X, y: Y, onInput: move, onDown() { vca.gain.setTargetAtTime(0.55, ctx.currentTime, 0.03); }, onUp() { vca.gain.setTargetAtTime(0, ctx.currentTime, 0.05); } });
          const frac = (a, v) => Math.log(v / a.min) / Math.log(a.max / a.min);
          VOWELS.forEach(function (v) { tags.push(pad.el.appendChild(h('span.xy-tag', { style: { left: frac(X, v[2]) * 100 + '%', top: (1 - frac(Y, v[1])) * 100 + '%' } }, v[0]))); });
          const row = W.row(el, 'mid');
          W.seg(row, { label: 'Voice', options: [{ value: 82.4, label: 'Low' }, { value: 110, label: 'Middle' }, { value: 164.8, label: 'High' }], value: 110, onChange(v) { srcs.forEach(o => o.frequency.setTargetAtTime(v, ctx.currentTime, 0.03)); } });
          W.btn(row, W.ICON.play + '<span>Sing ah, ee, oh, oo</span>', function () {
            const t = ctx.currentTime + 0.05;
            vca.gain.cancelScheduledValues(t); vca.gain.setTargetAtTime(0.55, t, 0.03); vca.gain.setTargetAtTime(0, t + 2.6, 0.06);
            [VOWELS[2], VOWELS[0], VOWELS[3], VOWELS[4]].forEach(function (v, i) { bands[0].frequency.setTargetAtTime(v[1], t + i * 0.65, 0.05); bands[1].frequency.setTargetAtTime(v[2], t + i * 0.65, 0.05); });
          }, 'ghost');
          W.text(el, 'The faint labels mark where each vowel lives for an average speaker. They light up as you pass over them.');
        }
      },
      {
        id: 'match', title: 'Match the patch',
        intro: '<p>You now know the whole classic signal chain: <b>oscillator → filter → envelope</b>. The fastest way to make it second nature is to copy sounds by ear, which is exactly how synth programmers learn.</p><p>A target sound plays. Set the four controls until your patch sounds the same, then check.</p>',
        mission: 'Match three target sounds.',
        tip: 'Listen in the same order every time. How does it start and end (envelope)? How bright is it (filter)? Does anything whistle (resonance)? What is the raw buzz like (wave)?',
        mount(el, L) {
          const keys = Object.keys(MATCH), mine = {};
          let target = null, round = 0, timer = 0;
          W.trash.push(() => clearTimeout(timer));
          const patchOf = c => Object.assign({ wave: c.wave, filter: 'lowpass', cutoff: c.tone, res: c.res, env: 0, gain: 0.3 }, SHAPES[c.shape]);
          const play = function (c) { A.stopAll(); const t = A.now() + 0.05; [57, 60, 64, 69].forEach((n, i) => A.note(n, { t: t + i * 0.5, dur: 0.42, patch: patchOf(c) })); };
          const fresh = function () {
            do { target = {}; keys.forEach(k => { target[k] = T.pick(MATCH[k].opts)[0]; }); } while (keys.every(k => target[k] === mine[k]));
            fb.innerHTML = ''; info.innerHTML = '<b>Sound ' + (round + 1) + ' of 3.</b> Listen to the target, then shape yours to match.';
            play(target);
          };
          const info = W.text(el, 'Press “Hear the target” to begin.');
          const row = W.row(el, 'mid');
          W.btn(row, W.ICON.ear + '<span>Hear the target</span>', () => { if (!target) fresh(); else play(target); });
          W.btn(row, W.ICON.play + '<span>Hear mine</span>', () => play(mine), 'ghost');
          keys.forEach(function (k) { mine[k] = MATCH[k].opts[0][0]; W.seg(el, { label: MATCH[k].label, options: MATCH[k].opts.map(o => ({ value: o[0], label: o[1] })), value: mine[k], onChange(v) { mine[k] = v; play(mine); } }); });
          const fb = h('div.chips-out');
          W.btn(W.row(el, 'mid'), 'Check', function () {
            if (!target) { fresh(); return; }
            fb.innerHTML = '';
            const ok = keys.map(k => mine[k] === target[k]);
            keys.forEach((k, i) => fb.appendChild(h('span.chip' + (ok[i] ? '.on' : ''), MATCH[k].label + (ok[i] ? ' ✓' : ' ✗'))));
            if (ok.every(Boolean)) {
              round++; A.sfx('good'); L.collect('r' + round, 3, 'matched');
              if (round < 3) timer = setTimeout(fresh, 1300); else { info.innerHTML = '<b>All three matched.</b> You have just done a sound designer’s daily exercise.'; target = null; round = 0; }
            } else A.sfx('bad');
          });
          el.appendChild(fb);
        }
      }
    ]
  });
})();
