// EW.A — the sound engine. Every sound is synthesised with the Web Audio API: no samples, no files.
// Each voice takes a destination node and builds itself in that node's context, so the same code plays live and renders offline.
(function () {
  'use strict';
  const EW = window.EW = window.EW || {};
  const T = EW.T;
  const A = EW.A = { ctx: null, master: null, volume: 0.8, out: null, dry: null, raw: null, gen: 0 };
  const seqs = new Set(), timers = new Set();
  const clamp = T.clamp;

  // ---- context and master chain -------------------------------------------------------------
  A.init = function () {
    if (A.ctx) { if (A.ctx.state !== 'running') A.ctx.resume(); return A.ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    A.ctx = new AC({ latencyHint: 'interactive' });
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* iOS only: play even with the ring switch off */ }
    A.master = A.makeMaster(A.ctx);
    A.master.output.connect(A.ctx.destination);
    Object.assign(A, A.makeBuses(A.master));
    return A.ctx;
  };
  A.now = () => A.init().currentTime;
  A.makeMaster = function (ctx) {
    const input = ctx.createGain(), revIn = ctx.createGain(), rev = ctx.createConvolver(), revOut = ctx.createGain();
    rev.buffer = A.impulse(ctx, 1.9, 2.4, 0.5); revOut.gain.value = 0.8;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -9; lim.knee.value = 8; lim.ratio.value = 14; lim.attack.value = 0.003; lim.release.value = 0.18;
    const vol = ctx.createGain(); vol.gain.value = A.volume;
    const analyser = ctx.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.78;
    input.connect(lim); revIn.connect(rev); rev.connect(revOut); revOut.connect(lim); lim.connect(vol); vol.connect(analyser);
    return { ctx, input, revIn, lim, vol, analyser, output: analyser };
  };
  // out: a touch of room on everything. dry: no room. raw: skips the safety limiter too (for the mixing lessons).
  A.makeBuses = function (m) {
    const ctx = m.ctx, out = ctx.createGain(), send = ctx.createGain(), dry = ctx.createGain(), raw = ctx.createGain();
    send.gain.value = 0.14;
    out.connect(m.input); out.connect(send); send.connect(m.revIn); dry.connect(m.input); raw.connect(m.vol);
    return { out, dry, raw };
  };
  A.setVolume = function (v) { A.volume = v; if (A.master) A.master.vol.gain.setTargetAtTime(v, A.ctx.currentTime, 0.02); };
  // Silence everything that is sounding or scheduled, and stop every sequencer.
  A.stopAll = function () {
    seqs.forEach(s => s.stop());
    timers.forEach(id => clearTimeout(id)); timers.clear();
    if (!A.ctx) return;
    const old = [A.out, A.dry, A.raw], t = A.ctx.currentTime;
    old.forEach(g => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.012); });
    setTimeout(() => old.forEach(g => { try { g.disconnect(); } catch (e) { /* already gone */ } }), 200);
    Object.assign(A, A.makeBuses(A.master));
    A.gen++;                                      // anything wired to the old buses must be wired again
  };
  // The page went to the background: stop the clocks and let the sound card rest. A.init() wakes it again.
  A.sleep = function () { seqs.forEach(s => s.stop()); if (A.ctx && A.ctx.state === 'running') A.ctx.suspend(); };
  A.stopSeqs = () => seqs.forEach(s => s.stop());
  // Run fn when the audio clock reaches t (for playheads and other things on screen).
  A.at = function (t, fn) {
    const id = setTimeout(() => { timers.delete(id); fn(); }, Math.max(0, (t - A.ctx.currentTime) * 1000));
    timers.add(id); return id;
  };

  // ---- buffers ------------------------------------------------------------------------------
  const noiseCache = new WeakMap();
  A.noise = function (ctx) {
    let b = noiseCache.get(ctx);
    if (!b) { b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; noiseCache.set(ctx, b); }
    return b;
  };
  // A made-up room: noise that dies away. seconds = length, curve = how fast it falls, damp 0..1 = how fast the highs go.
  A.impulse = function (ctx, seconds, curve, damp) {
    const len = Math.max(64, Math.floor(ctx.sampleRate * seconds)), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch); let y = 0;
      for (let i = 0; i < len; i++) {
        const x = i / len, env = Math.pow(1 - x, curve || 2.5);
        const k = 1 - (damp || 0) * Math.min(1, x * 3) * 0.92;      // one-pole low-pass that closes with time
        y += k * ((Math.random() * 2 - 1) - y);
        d[i] = y * env;
      }
    }
    return buf;
  };

  // ---- the synth voice ----------------------------------------------------------------------
  const DEF = { wave: 'sawtooth', unison: 1, spread: 0, sub: 0, noise: 0, filter: 'lowpass', cutoff: 2400, res: 0.8, env: 0, fa: 0.005, fd: 0.2, track: 0.3,
    a: 0.005, d: 0.25, s: 0.5, r: 0.25, gain: 0.5 };
  A.PATCHES = {
    keys: { wave: 'triangle', wave2: 'sawtooth', mix2: 0.22, detune2: 4, cutoff: 1500, env: 2.2, fd: 0.35, a: 0.004, d: 0.9, s: 0.18, r: 0.35, gain: 0.55 },
    pluck: { wave: 'sawtooth', cutoff: 700, res: 2, env: 3.2, fd: 0.14, a: 0.002, d: 0.22, s: 0, r: 0.15, gain: 0.5 },
    pad: { wave: 'sawtooth', unison: 3, spread: 14, cutoff: 1300, res: 0.6, a: 0.3, d: 0.8, s: 0.8, r: 0.9, gain: 0.3 },
    lead: { wave: 'square', wave2: 'sawtooth', mix2: 0.5, detune2: 7, cutoff: 2600, env: 0.8, fd: 0.2, a: 0.008, d: 0.2, s: 0.65, r: 0.16, gain: 0.3,
      lfo: { rate: 5.5, depth: 9, target: 'pitch' } },
    bass: { wave: 'sawtooth', sub: 0.6, cutoff: 380, res: 1.5, env: 2.4, fd: 0.16, track: 0.1, a: 0.004, d: 0.25, s: 0.6, r: 0.1, gain: 0.55 },
    acid: { wave: 'sawtooth', cutoff: 260, res: 13, env: 3.6, fd: 0.13, track: 0.1, a: 0.003, d: 0.18, s: 0.25, r: 0.06, gain: 0.36 },
    reese: { wave: 'sawtooth', unison: 3, spread: 22, sub: 0.4, cutoff: 520, res: 1, track: 0.1, a: 0.01, d: 0.3, s: 0.9, r: 0.12, gain: 0.42 },
    sub: { wave: 'sine', filter: 'none', a: 0.004, d: 0.5, s: 0.7, r: 0.22, gain: 0.8 },
    organ: { wave: 'sine', wave2: 'sine', oct2: 1, mix2: 0.5, sub: 0.5, filter: 'none', a: 0.008, d: 0.05, s: 1, r: 0.06, gain: 0.32 },
    bell: { wave: 'sine', filter: 'none', fm: { ratio: 3.5, index: 3, decay: 0.9 }, a: 0.002, d: 1.6, s: 0, r: 1.2, gain: 0.4 },
    epiano: { wave: 'sine', filter: 'none', fm: { ratio: 1, index: 1.4, decay: 0.35, hold: 0.15 }, a: 0.003, d: 1.2, s: 0.15, r: 0.3, gain: 0.5 },
    sine: { wave: 'sine', filter: 'none', a: 0.01, d: 0.1, s: 0.9, r: 0.15, gain: 0.45 },
    saw: { wave: 'sawtooth', filter: 'none', a: 0.005, d: 0.1, s: 0.9, r: 0.1, gain: 0.28 },
    square: { wave: 'square', filter: 'none', a: 0.005, d: 0.1, s: 0.9, r: 0.1, gain: 0.24 },
    strings: { wave: 'sawtooth', unison: 4, spread: 18, cutoff: 2200, a: 0.18, d: 0.5, s: 0.85, r: 0.5, gain: 0.26 },
    supersaw: { wave: 'sawtooth', unison: 7, spread: 26, cutoff: 5200, a: 0.01, d: 0.3, s: 0.8, r: 0.3, gain: 0.3 }
  };
  A.patch = p => Object.assign({}, DEF, typeof p === 'string' ? A.PATCHES[p] : (p || A.PATCHES.keys));

  // Play one note. n is a MIDI number (or Hz when o.hz is set).
  // o: { t, dur (seconds; null = hold until .stop()), vel 0..1, patch (name or object), dest }
  A.note = function (n, o) {
    o = o || {};
    A.init();
    const p = A.patch(o.patch), dest = o.dest || A.out, ctx = dest.context;
    const t = Math.max(o.t == null ? 0 : o.t, ctx.currentTime), vel = o.vel == null ? 0.8 : o.vel;
    const f = o.hz ? n : T.freq(n), hold = o.dur === null;
    const dur = hold ? 0 : Math.max(0.02, o.dur == null ? 0.3 : o.dur);
    const atk = hold ? p.a : Math.min(p.a, dur), peak = vel * p.gain;
    const amp = ctx.createGain(), mix = ctx.createGain(), srcs = [], carriers = [];
    amp.gain.value = 0;
    const osc = function (type, freq, cents, gain) {
      const os = ctx.createOscillator(), g = ctx.createGain();
      os.type = type; os.frequency.value = freq; os.detune.value = cents; g.gain.value = gain;
      os.connect(g); g.connect(mix); srcs.push(os); carriers.push(os); return os;
    };
    const U = Math.max(1, p.unison | 0);
    for (let i = 0; i < U; i++) osc(p.wave, f, U > 1 ? (i / (U - 1) - 0.5) * 2 * p.spread : 0, 1 / Math.sqrt(U));
    if (p.wave2) osc(p.wave2, f * Math.pow(2, p.oct2 || 0), p.detune2 || 0, p.mix2 == null ? 0.5 : p.mix2);
    if (p.sub) { const s = osc('sine', f / 2, 0, p.sub); carriers.pop(); void s; }
    if (p.noise) {
      const ns = ctx.createBufferSource(), g = ctx.createGain();
      ns.buffer = A.noise(ctx); ns.loop = true; g.gain.value = p.noise; ns.connect(g); g.connect(mix); srcs.push(ns);
    }
    if (p.fm) {                                   // one sine bends the pitch of the others, fast enough to become tone
      const m = ctx.createOscillator(), g = ctx.createGain(), dev = p.fm.index * f * p.fm.ratio;
      m.frequency.value = f * p.fm.ratio;
      g.gain.setValueAtTime(dev, t);
      g.gain.setTargetAtTime(dev * (p.fm.hold == null ? 0.1 : p.fm.hold), t, Math.max(0.01, (p.fm.decay || 0.5) / 3));
      m.connect(g); carriers.forEach(c => g.connect(c.frequency)); srcs.push(m);
    }
    let flt = null, last = mix;
    if (p.filter && p.filter !== 'none') {
      flt = ctx.createBiquadFilter(); flt.type = p.filter; flt.Q.value = p.res;
      const base = clamp(p.cutoff * Math.pow(f / 261.63, p.track), 30, 18000), top = clamp(base * Math.pow(2, p.env), 30, 18000);
      flt.frequency.setValueAtTime(p.env ? base : base, t);
      if (p.env) { flt.frequency.linearRampToValueAtTime(top, t + Math.max(0.001, p.fa)); flt.frequency.setTargetAtTime(base, t + Math.max(0.001, p.fa), Math.max(0.005, p.fd / 3)); }
      mix.connect(flt); last = flt;
    }
    if (p.lfo && p.lfo.depth) {
      const l = ctx.createOscillator(), g = ctx.createGain();
      l.type = p.lfo.wave || 'sine'; l.frequency.value = p.lfo.rate;
      if (p.lfo.target === 'pitch') { g.gain.value = p.lfo.depth; carriers.forEach(c => g.connect(c.detune)); }
      else if (p.lfo.target === 'cutoff' && flt) { g.gain.value = p.lfo.depth; g.connect(flt.detune); }
      else if (p.lfo.target === 'amp') {
        const trem = ctx.createGain(); trem.gain.value = 1 - p.lfo.depth / 2; g.gain.value = p.lfo.depth / 2;
        g.connect(trem.gain); last.connect(trem); last = trem;
      }
      l.connect(g); srcs.push(l);
    }
    last.connect(amp); amp.connect(dest);
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(peak, t + Math.max(0.001, atk));
    amp.gain.setTargetAtTime(peak * p.s, t + Math.max(0.001, atk), Math.max(0.005, p.d / 3));
    srcs.forEach(s => s.start(t));
    let ended = false;
    const release = function (when) {
      if (ended) return; ended = true;
      const rel = Math.max(0.01, p.r);
      amp.gain.setTargetAtTime(0, when, rel / 3.5);
      const end = when + rel * 2.2 + 0.05;
      srcs.forEach(s => { try { s.stop(end); } catch (e) { /* stopped */ } });
      srcs[0].onended = () => { try { amp.disconnect(); } catch (e) { /* gone */ } };
    };
    if (!hold) release(t + dur);
    return {
      amp, filter: flt, t,
      stop(when) {
        if (ended) return;
        when = Math.max(when == null ? ctx.currentTime : when, ctx.currentTime);
        if (when < t + atk) {                     // let go during the attack: freeze the level there, then release
          const v = peak * Math.max(0, (when - t) / atk);
          amp.gain.cancelScheduledValues(when); amp.gain.setValueAtTime(v, when);
        }
        release(when);
      }
    };
  };
  // Several notes at once. o.strum = seconds between successive notes.
  A.chord = function (notes, o) {
    o = o || {};
    const t = o.t == null ? A.now() : o.t, k = 1 / Math.sqrt(Math.max(1, notes.length * 0.6));
    const hs = notes.map((n, i) => A.note(n, Object.assign({}, o, { t: t + (o.strum || 0) * i, vel: (o.vel == null ? 0.8 : o.vel) * k })));
    return { stop: w => hs.forEach(h => h.stop(w)) };
  };
  // A bare oscillator for the acoustics lessons: returns the nodes so the lesson can move them.
  A.tone = function (freq, o) {
    o = o || {}; A.init();
    const dest = o.dest || A.dry, ctx = dest.context, os = ctx.createOscillator(), g = ctx.createGain();
    os.type = o.type || 'sine'; os.frequency.value = freq; g.gain.value = 0;
    g.gain.setTargetAtTime(o.gain == null ? 0.25 : o.gain, ctx.currentTime, 0.02);
    os.connect(g); g.connect(dest); os.start();
    return { osc: os, gain: g, stop() { const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.02); os.stop(t + 0.15); } };
  };

  // ---- drums --------------------------------------------------------------------------------
  function burst(ctx, t, dest, type, freq, q, gain, attack, decay, len) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = A.noise(ctx); s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.setTargetAtTime(0, t + attack, decay / 4);
    s.connect(f); f.connect(g); g.connect(dest);
    s.start(t, Math.random()); s.stop(t + (len || decay * 2 + 0.05));
    return g;
  }
  function ping(ctx, t, dest, type, f0, f1, drop, gain, decay) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + drop);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.002); g.gain.setTargetAtTime(0, t + 0.004, decay / 4);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + decay * 1.8 + 0.05);
    return g;
  }
  A.tanh = function (amount, n) {                 // soft-clip curve for a WaveShaper
    n = n || 1024; const c = new Float32Array(n), k = Math.max(0.001, amount);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
    return c;
  };
  const KIT = {
    kick(ctx, t, v, dest, p) {
      p = p || {};
      const f0 = p.f0 || 165, f1 = p.f1 || 47, drop = p.drop || 0.085, decay = p.decay || 0.34, click = p.click == null ? 0.5 : p.click;
      let d = dest;
      if (p.drive) { const ws = ctx.createWaveShaper(); ws.curve = A.tanh(1 + p.drive * 8); ws.connect(dest); d = ws; }
      ping(ctx, t, d, 'sine', f0, f1, drop, v, decay);
      if (click) burst(ctx, t, d, 'highpass', 2500, 0.7, v * click * 0.35, 0.001, 0.02);
    },
    snare(ctx, t, v, dest, p) {
      p = p || {};
      const tone = p.tone == null ? 0.5 : p.tone, decay = p.decay || 0.17;
      ping(ctx, t, dest, 'triangle', p.f || 210, (p.f || 210) * 0.72, 0.05, v * tone * 0.9, 0.11);
      burst(ctx, t, dest, 'highpass', 1700, 0.6, v * (1 - tone * 0.5) * 0.75, 0.001, decay);
    },
    hat(ctx, t, v, dest, p) { p = p || {}; burst(ctx, t, dest, 'highpass', p.cut || 7800, 0.9, v * 0.42, 0.001, p.decay || 0.04); },
    ohat(ctx, t, v, dest, p) { p = p || {}; burst(ctx, t, dest, 'highpass', p.cut || 7000, 0.9, v * 0.36, 0.001, p.decay || 0.3); },
    clap(ctx, t, v, dest) {
      for (let i = 0; i < 3; i++) burst(ctx, t + i * 0.011, dest, 'bandpass', 1250, 1.3, v * 0.5, 0.001, 0.012, 0.03);
      burst(ctx, t + 0.03, dest, 'bandpass', 1250, 1.1, v * 0.62, 0.001, 0.16);
    },
    rim(ctx, t, v, dest) { ping(ctx, t, dest, 'triangle', 1750, 1750, 0, v * 0.5, 0.03); burst(ctx, t, dest, 'bandpass', 3200, 2, v * 0.3, 0.001, 0.015); },
    clave(ctx, t, v, dest) { ping(ctx, t, dest, 'sine', 2450, 2450, 0, v * 0.55, 0.05); },
    cowbell(ctx, t, v, dest) {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2640; f.Q.value = 1; f.connect(dest);
      ping(ctx, t, f, 'square', 562, 562, 0, v * 0.5, 0.2); ping(ctx, t, f, 'square', 845, 845, 0, v * 0.5, 0.2);
    },
    tom(ctx, t, v, dest, p) { const f = (p && p.f) || 170; ping(ctx, t, dest, 'sine', f, f * 0.6, 0.12, v * 0.85, 0.3); },
    shaker(ctx, t, v, dest) { burst(ctx, t, dest, 'highpass', 5200, 0.8, v * 0.26, 0.012, 0.05); },
    crash(ctx, t, v, dest) { burst(ctx, t, dest, 'highpass', 4200, 0.5, v * 0.4, 0.002, 1.4); },
    tick(ctx, t, v, dest, p) { ping(ctx, t, dest, 'sine', p && p.accent ? 1900 : 1250, 1000, 0.02, v * 0.5, 0.035); }
  };
  A.DRUMS = Object.keys(KIT);
  A.drum = function (name, o) {
    o = o || {}; A.init();
    const dest = o.dest || A.out, ctx = dest.context;
    KIT[name](ctx, Math.max(o.t == null ? 0 : o.t, ctx.currentTime), o.vel == null ? 0.85 : o.vel, dest, o.p);
  };
  A.click = (t, accent, dest) => A.drum('tick', { t, vel: accent ? 1 : 0.7, p: { accent }, dest: dest || A.dry });
  // Little jingles for right and wrong answers.
  A.sfx = function (kind) {
    const t = A.now() + 0.01, d = A.dry;
    if (kind === 'good') [72, 76, 79, 84].forEach((n, i) => A.note(n, { t: t + i * 0.07, dur: 0.12, vel: 0.5, patch: 'bell', dest: d }));
    else if (kind === 'win') [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => A.note(n, { t: t + i * 0.08, dur: 0.3, vel: 0.5, patch: 'bell', dest: d }));
    else if (kind === 'bad') [50, 49].forEach((n, i) => A.note(n, { t: t + i * 0.12, dur: 0.14, vel: 0.4, patch: 'square', dest: d }));
    else A.note(84, { t, dur: 0.05, vel: 0.3, patch: 'sine', dest: d });
  };

  // ---- sequencer ----------------------------------------------------------------------------
  // A clock that calls step(i, t, stepSeconds, bar, seq) a little ahead of time, so notes land exactly on the audio clock.
  // o: { bpm, steps (per bar), div (steps per beat), swing (0..0.5: how late the off-steps fall), step, ui(i, bar), onstop }
  A.seq = function (o) {
    const s = { bpm: o.bpm || 100, steps: o.steps || 16, div: o.div || 4, swing: o.swing || 0, playing: false, i: 0, bar: 0, next: 0, timer: 0, onchange: null };
    const tick = function () {
      const ctx = A.ctx;
      while (s.next < ctx.currentTime + 0.11) {
        const dur = 60 / s.bpm / s.div;
        const t = s.next + (s.swing && s.i % 2 === 1 ? dur * s.swing : 0);
        if (o.step) o.step(s.i, t, dur, s.bar, s);
        if (o.ui) { const i = s.i, bar = s.bar; A.at(t, () => { if (s.playing) o.ui(i, bar); }); }
        s.next += dur; s.i++;
        if (s.i >= s.steps) { s.i = 0; s.bar++; }
      }
    };
    s.start = function () {
      if (s.playing) return;
      A.init(); s.playing = true; s.i = 0; s.bar = 0; s.next = A.ctx.currentTime + 0.06;
      tick(); s.timer = setInterval(tick, 25); seqs.add(s);
      if (s.onchange) s.onchange(true);
    };
    s.stop = function () {
      if (!s.playing) return;
      s.playing = false; clearInterval(s.timer); seqs.delete(s);
      if (o.onstop) o.onstop();
      if (s.onchange) s.onchange(false);
    };
    s.toggle = () => (s.playing ? s.stop() : s.start());
    return s;
  };

  // ---- effects ------------------------------------------------------------------------------
  // Each builder returns { in, out, set(params) }. Connect something to .in and .out to a bus.
  const FX = A.fx = {};
  const ramp = (param, v, ctx) => param.setTargetAtTime(v, ctx.currentTime, 0.02);
  FX.delay = function (ctx, o) {
    const inp = ctx.createGain(), out = ctx.createGain(), d = ctx.createDelay(2), fb = ctx.createGain(), wet = ctx.createGain(), tone = ctx.createBiquadFilter();
    tone.type = 'lowpass'; tone.frequency.value = 4200;
    inp.connect(out); inp.connect(d); d.connect(tone); tone.connect(fb); fb.connect(d); tone.connect(wet); wet.connect(out);
    const fx = { in: inp, out, delay: d, set(p) { if (p.time != null) ramp(d.delayTime, p.time, ctx); if (p.fb != null) ramp(fb.gain, Math.min(0.95, p.fb), ctx); if (p.mix != null) ramp(wet.gain, p.mix, ctx); } };
    fx.set(Object.assign({ time: 0.3, fb: 0.35, mix: 0.4 }, o)); return fx;
  };
  FX.reverb = function (ctx, o) {
    const inp = ctx.createGain(), out = ctx.createGain(), pre = ctx.createDelay(0.5), cv = ctx.createConvolver(), wet = ctx.createGain(), dry = ctx.createGain();
    inp.connect(dry); dry.connect(out); inp.connect(pre); pre.connect(cv); cv.connect(wet); wet.connect(out);
    const cur = { decay: 0, damp: -1 };
    const fx = { in: inp, out, convolver: cv, set(p) {
      if (p.pre != null) ramp(pre.delayTime, p.pre, ctx);
      if (p.mix != null) { ramp(wet.gain, p.mix * 1.6, ctx); ramp(dry.gain, 1 - p.mix * 0.6, ctx); }
      const decay = p.decay == null ? cur.decay : p.decay, damp = p.damp == null ? cur.damp : p.damp;
      if (decay !== cur.decay || damp !== cur.damp) { cur.decay = decay; cur.damp = damp; cv.buffer = A.impulse(ctx, decay, 2.6, damp); }
    } };
    fx.set(Object.assign({ decay: 2, damp: 0.5, pre: 0.01, mix: 0.3 }, o)); return fx;
  };
  FX.curve = function (type, drive, n) {          // transfer curve: what comes out for each input level from -1 to 1
    n = n || 2048; const c = new Float32Array(n), k = 1 + drive * 30;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1) * 2 - 1) * k;
      c[i] = type === 'hard' ? clamp(x, -1, 1) : type === 'fold' ? Math.sin(x * Math.PI / 2) : type === 'bits' ? Math.round(clamp(x / k, -1, 1) * drive) / Math.max(1, drive) : Math.tanh(x);
    }
    return c;
  };
  FX.dist = function (ctx, o) {
    const inp = ctx.createGain(), ws = ctx.createWaveShaper(), tone = ctx.createBiquadFilter(), out = ctx.createGain();
    ws.oversample = '4x'; tone.type = 'lowpass';
    inp.connect(ws); ws.connect(tone); tone.connect(out);
    const cur = { type: 'soft', drive: 0.3 };
    const fx = { in: inp, out, shaper: ws, set(p) {
      Object.assign(cur, p);
      ws.curve = FX.curve(cur.type, cur.drive);
      ramp(out.gain, 1 / (1 + cur.drive * 1.4), ctx);
      if (p.tone != null) ramp(tone.frequency, p.tone, ctx);
    } };
    fx.set(Object.assign({ type: 'soft', drive: 0.3, tone: 9000 }, o)); return fx;
  };
  // A short delay whose length wobbles: chorus (long, gentle), flanger (very short, with feedback), vibrato (wet only).
  FX.chorus = function (ctx, o) {
    const inp = ctx.createGain(), out = ctx.createGain(), d = ctx.createDelay(0.1), lfo = ctx.createOscillator(), depth = ctx.createGain(), fb = ctx.createGain(), wet = ctx.createGain(), dry = ctx.createGain();
    inp.connect(dry); dry.connect(out); inp.connect(d); d.connect(wet); wet.connect(out); d.connect(fb); fb.connect(d);
    lfo.connect(depth); depth.connect(d.delayTime); lfo.start();
    const fx = { in: inp, out, lfo, set(p) {
      if (p.base != null) ramp(d.delayTime, p.base, ctx);
      if (p.depth != null) ramp(depth.gain, p.depth, ctx);
      if (p.rate != null) ramp(lfo.frequency, p.rate, ctx);
      if (p.fb != null) ramp(fb.gain, Math.min(0.92, p.fb), ctx);
      if (p.mix != null) { ramp(wet.gain, p.mix, ctx); ramp(dry.gain, p.mix > 0.99 ? 0 : 1, ctx); }
    }, stop() { try { lfo.stop(); } catch (e) { /* stopped */ } } };
    fx.set(Object.assign({ base: 0.02, depth: 0.004, rate: 0.8, fb: 0, mix: 0.6 }, o)); return fx;
  };
  FX.phaser = function (ctx, o) {
    const inp = ctx.createGain(), out = ctx.createGain(), wet = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain(), fb = ctx.createGain();
    const stages = [0, 1, 2, 3].map(() => { const f = ctx.createBiquadFilter(); f.type = 'allpass'; f.Q.value = 0.6; return f; });
    inp.connect(out); inp.connect(stages[0]); stages.forEach((f, i) => { if (i) stages[i - 1].connect(f); depth.connect(f.detune); });
    stages[3].connect(wet); wet.connect(out); stages[3].connect(fb); fb.connect(stages[0]);
    lfo.connect(depth); lfo.start();
    const fx = { in: inp, out, lfo, set(p) {
      if (p.base != null) stages.forEach((f, i) => ramp(f.frequency, p.base * (1 + i * 0.6), ctx));
      if (p.depth != null) ramp(depth.gain, p.depth, ctx);
      if (p.rate != null) ramp(lfo.frequency, p.rate, ctx);
      if (p.fb != null) ramp(fb.gain, Math.min(0.85, p.fb), ctx);
      if (p.mix != null) ramp(wet.gain, p.mix, ctx);
    }, stop() { try { lfo.stop(); } catch (e) { /* stopped */ } } };
    fx.set(Object.assign({ base: 700, depth: 1800, rate: 0.4, fb: 0.3, mix: 0.9 }, o)); return fx;
  };
  FX.comp = function (ctx, o) {
    const c = ctx.createDynamicsCompressor(), mk = ctx.createGain();
    c.connect(mk);
    const fx = { in: c, out: mk, comp: c, set(p) {
      if (p.threshold != null) c.threshold.value = p.threshold; if (p.ratio != null) c.ratio.value = p.ratio; if (p.knee != null) c.knee.value = p.knee;
      if (p.attack != null) c.attack.value = p.attack; if (p.release != null) c.release.value = p.release; if (p.makeup != null) ramp(mk.gain, Math.pow(10, p.makeup / 20), ctx);
    } };
    fx.set(Object.assign({ threshold: -24, ratio: 4, knee: 6, attack: 0.01, release: 0.15, makeup: 0 }, o)); return fx;
  };

  // ---- metering, rendering, files -----------------------------------------------------------
  A.meter = function (node) {
    const an = node.context.createAnalyser(); an.fftSize = 1024; node.connect(an);
    const buf = new Float32Array(an.fftSize);
    return { analyser: an, read() {
      an.getFloatTimeDomainData(buf); let pk = 0, sq = 0;
      for (let i = 0; i < buf.length; i++) { const a = Math.abs(buf[i]); if (a > pk) pk = a; sq += buf[i] * buf[i]; }
      return { peak: pk, rms: Math.sqrt(sq / buf.length), peakDb: 20 * Math.log10(pk + 1e-6), rmsDb: 20 * Math.log10(Math.sqrt(sq / buf.length) + 1e-6) };
    } };
  };
  A.db = g => 20 * Math.log10(Math.max(1e-6, g));
  A.gain = db => Math.pow(10, db / 20);
  // Render offline: build(buses, ctx) schedules everything from t = 0; resolves to an AudioBuffer.
  A.render = function (seconds, build) {
    const sr = 44100, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OC(2, Math.ceil(seconds * sr), sr), m = A.makeMaster(off);
    m.vol.gain.value = 0.9; m.output.connect(off.destination);
    build(A.makeBuses(m), off);
    return off.startRendering();
  };
  A.wav = function (buf) {                        // AudioBuffer -> 16-bit stereo WAV Blob
    const ch = Math.min(2, buf.numberOfChannels), n = buf.length, v = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true);
    v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true);
    str(36, 'data'); v.setUint32(40, n * ch * 2, true);
    const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const x = clamp(data[c][i], -1, 1); v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true); o += 2; }
    return new Blob([v], { type: 'audio/wav' });
  };
})();
