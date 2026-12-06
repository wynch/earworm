// The Studio: one screen for writing a four-part track with everything the lessons taught.
// The track is the plain song object described in song.js; it is saved in this browser and can travel as a link.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  const SCALES = ['major', 'minor', 'dorian', 'mixolydian', 'phrygian', 'lydian', 'harmonic'];
  const PATCHES = { bass: ['bass', 'acid', 'reese', 'sub', 'organ', 'pluck'], lead: ['lead', 'pluck', 'bell', 'keys', 'epiano', 'supersaw', 'organ', 'square', 'sine'],
    chords: ['keys', 'epiano', 'pad', 'strings', 'organ', 'pluck', 'supersaw', 'bell'] };
  const PATCH_NAMES = { bass: 'Bass synth', acid: 'Acid', reese: 'Reese', sub: 'Sub (808)', organ: 'Organ', pluck: 'Pluck', lead: 'Lead synth', bell: 'Bell', keys: 'Keys', epiano: 'Electric piano',
    supersaw: 'Supersaw', square: 'Square', sine: 'Sine', pad: 'Pad', strings: 'Strings' };
  const NAMES = { drums: 'Drums', bass: 'Bass', chords: 'Chords', lead: 'Lead' };
  const SECTIONS = [['Intro', ['chords']], ['Verse', ['drums', 'bass', 'chords']], ['Chorus', ['drums', 'bass', 'chords', 'lead']], ['Break', ['chords', 'lead']], ['Outro', ['drums', 'bass']]];
  const EXTRA = { major: ['bVII', 'bVI', 'iv', 'V7/vi'], minor: ['V', 'V7', 'IV', 'bII'], dorian: ['V', 'bVI'], mixolydian: ['V', 'bVI'], lydian: ['IV'], phrygian: ['V'], harmonic: ['v', 'VII'] };
  const LENGTHS = [{ value: 1, label: 'Short' }, { value: 2, label: 'Medium' }, { value: 4, label: 'Long' }];
  const pct = v => Math.round(v * 100) + '%';
  const seven = id => T.steps(id).length === 7;

  EW.studio = function (v, param, closers) {
    const store = EW.store;
    let st = param ? S.decode(param) : null, shared = !!st;
    if (param && !st) W.toast('That link does not hold a track.');
    if (!st) st = store.song;
    let tab = 'drums', bar = 0, sel = 0, songMode = false, len = 2, sevenths = false, saveT = 0, grids = {};
    const n = () => st.prog.length;
    const save = function () { if (shared) return; clearTimeout(saveT); saveT = setTimeout(() => { store.song = st; }, 250); };
    closers.push(() => { clearTimeout(saveT); if (!shared) store.song = st; });

    v.className = 'studio';
    document.documentElement.style.setProperty('--accent', 'var(--mint)');
    v.appendChild(h('h1', 'Studio'));
    v.appendChild(h('p.lead', 'Your own track, built from the same parts as the lessons: a drum beat, a chord loop, a bass line and a lead. It saves itself in this browser as you go.'));
    if (shared) {
      const banner = v.appendChild(h('section.card'));
      banner.appendChild(h('p', h('b', 'This is a shared track. '), 'Play with it freely: nothing is saved unless you keep it.'));
      const row = W.row(banner, 'mid');
      W.btn(row, 'Keep it as my track', function () {
        if (store.data.song && !confirm('This replaces the track you already have in the Studio. Continue?')) return;
        shared = false; store.song = st; banner.remove(); history.replaceState(null, '', '#/studio'); W.toast('Saved as your track.');
      });
      W.btn(row, 'Back to my own track', () => EW.go('#/studio'), 'ghost');
    }

    // ---- transport ----
    const seq = S.player(() => st, { song: () => songMode && st.arr.length > 0,
      ui(i, b) {
        const pb = b % n();
        if (grids.drums) grids.drums.playhead(i);
        if (grids.roll) grids.roll.playhead(pb === bar ? i : -1);
        if (i === 0) { slots.light(pb); if (grids.arr) grids.arr.playhead(songMode && st.arr.length ? Math.floor(b / n()) % st.arr.length : -1); }
      },
      onstop() { slots.light(-1); Object.keys(grids).forEach(k => grids[k].playhead(-1)); } });
    const top = v.appendChild(h('section.card')), tb = top.appendChild(h('div.studio-bar'));
    // On a phone the track is a long page: a round play button stays within reach once the real one has scrolled out of sight.
    const fab = v.appendChild(h('button.fab', { type: 'button', hidden: true, 'aria-label': 'Play or stop the track', onclick() { A.init(); seq.toggle(); } }));
    const paintFab = on => { fab.classList.toggle('on', on); fab.innerHTML = on ? W.ICON.stop : W.ICON.play; };
    const playB = W.play(tb, seq, { onChange: paintFab });
    paintFab(false);
    if (window.IntersectionObserver) {
      const seen = new IntersectionObserver(es => { fab.hidden = es[es.length - 1].isIntersecting; }); seen.observe(playB);
      closers.push(() => seen.disconnect());
    }
    W.slider(tb, { label: 'Tempo', min: 60, max: 180, step: 1, value: st.bpm, unit: 'BPM', onInput(x) { st.bpm = x; save(); } });
    const swingS = W.slider(tb, { label: 'Swing', min: 0, max: 0.5, step: 0.01, value: st.swing, fmt: pct, onInput(x) { st.swing = x; save(); } });
    W.select(tb, { label: 'Key', options: S.KEYS.map(k => ({ value: k, label: T.name(k, [1, 3, 8, 10].includes(k)) })), value: st.key, onChange(x) { st.key = x; refresh(); } });
    W.select(tb, { label: 'Scale', options: (SCALES.includes(st.scale) ? SCALES : SCALES.concat([st.scale])).map(s => ({ value: s, label: T.SCALES[s].name })), value: st.scale, onChange(x) {
      // keep each chord on its step of the scale, and let its colour follow the new scale
      if (seven(x)) st.prog = st.prog.map(function (r) { try { const c = T.parseRoman(r, st.key, st.scale); return T.diatonic(st.key, x, c.deg, /7|9/.test(c.type)).roman; } catch (e) { return T.diatonic(st.key, x, 0).roman; } });
      st.scale = x; refresh();
    } });
    W.toggle(top, { label: 'Play the whole song (the parts on the Song tab) instead of looping the chords', value: false, onChange(x) { songMode = x; if (seq.playing) { seq.stop(); seq.start(); } } });

    // ---- chords ----
    const cc = v.appendChild(h('section.card', h('h2', 'Chords')));
    const slots = EW.progSlots(cc, st, function (i) { sel = i; slots.sel = i; slots.draw(); drawPicker(); });
    slots.sel = 0; slots.draw();
    const picker = cc.appendChild(h('div.picker'));
    function drawPicker() {
      picker.innerHTML = '';
      const sc = seven(st.scale) ? st.scale : 'major', cur = st.prog[sel];
      T.diatonicAll(st.key, sc, sevenths).map(c => c.roman).concat(EXTRA[sc] || []).forEach(function (r) {
        let c; try { c = T.parseRoman(r, st.key, st.scale); } catch (e) { return; }
        picker.appendChild(h('button' + (r === cur ? '.on' : ''), { type: 'button', onclick() {
          A.init(); st.prog[sel] = r;
          if (!seq.playing) EW.chordHit(c, T.voice(c.pcs, null, 62), { dur: 0.8, patch: st.chords.patch });
          refresh();
        } }, c.roman, h('small', c.name)));
      });
    }
    const cr = W.row(cc, 'mid');
    W.btn(cr, '+ bar', function () { if (n() >= 8) { W.toast('Eight bars is the limit.'); return; } st.prog.push(st.prog[n() - 1]); S.fit(st); refresh(); }, 'ghost.small');
    W.btn(cr, '− bar', function () { if (n() <= 1) return; st.prog.pop(); S.fit(st); sel = Math.min(sel, n() - 1); slots.sel = sel; refresh(); }, 'ghost.small');
    W.btn(cr, W.ICON.dice + '<span>Surprise me</span>', function () { st.prog = S.gen.prog(st.scale); S.fit(st); sel = 0; slots.sel = 0; refresh(); }, 'ghost.small');
    W.toggle(cr, { label: 'Seventh chords', value: false, onChange(x) { sevenths = x; drawPicker(); } });
    const cr2 = W.row(cc, 'mid');
    W.select(cr2, { label: 'Rhythm', options: Object.keys(S.CHORD_STYLES).map(k => ({ value: k, label: S.CHORD_STYLES[k].label })), value: st.chords.style, onChange(x) { st.chords.style = x; save(); } });
    W.select(cr2, { label: 'Sound', options: PATCHES.chords.map(p => ({ value: p, label: PATCH_NAMES[p] })), value: st.chords.patch, onChange(x) { st.chords.patch = x; save(); } });
    W.text(cc, 'Tap a box, then tap a chord to put it there. One chord per bar.');

    // ---- the parts ----
    const tc = v.appendChild(h('section.card')), tabs = tc.appendChild(h('div.tabs', { role: 'tablist' })), body = tc.appendChild(h('div.tab-body'));
    const TABS = [['drums', 'Drums'], ['bass', 'Bass'], ['lead', 'Lead'], ['mix', 'Mix'], ['song', 'Song']];
    const tabBtns = TABS.map(x => tabs.appendChild(h('button.tab', { type: 'button', role: 'tab', onclick() { tab = x[0]; renderTab(); } }, x[1])));
    const drumsTab = function () {
      grids.drums = W.grid(body, { rows: S.DRUM_ROWS.map(r => ({ label: S.DRUM_LABELS[r] })), steps: 16, head: 'count', pattern: S.drumGrid(st.drums),
        onChange(p) { st.drums = S.drumRows(p); save(); }, onSet(r) { if (!seq.playing) A.drum(S.DRUM_ROWS[r]); } });
      const row = W.row(body, 'mid'), note = h('p.note', 'Sixteen steps make one bar. Tap or drag to place hits.');
      W.select(row, { label: 'Start from a groove', options: [{ value: '', label: 'Choose…' }].concat(Object.keys(S.GROOVES).map(g => ({ value: g, label: S.GROOVES[g].label }))), value: '', onChange(g) {
        const x = S.GROOVES[g]; if (!x) return;
        st.drums = S.groove(g); st.swing = x.swing; swingS.set(x.swing); grids.drums.set(S.drumGrid(st.drums));
        note.textContent = x.note + ' Its usual tempo is around ' + x.bpm + ' BPM.';
      } });
      W.btn(row, W.ICON.dice + '<span>Surprise me</span>', () => { st.drums = S.gen.drums(); grids.drums.set(S.drumGrid(st.drums)); }, 'ghost.small');
      W.btn(row, 'Clear', () => grids.drums.clear(), 'ghost.small');
      body.appendChild(note);
    };
    const rollTab = function (kind) {
      const isBass = kind === 'bass', degs = isBass ? S.BASS_ROWS.map(r => r.d) : S.LEAD_DEGS, part = st[kind], c = S.compile(st), flats = T.useFlats(st.key, seven(st.scale) ? st.scale : 'major');
      const midi = d => (isBass ? S.bassNote(c, bar, d) : S.leadNote(c, st, d)), tone = d => c.chords[bar].pcs.includes(T.pc(midi(d)));
      if (n() > 1) W.seg(body, { label: 'Bar', options: st.prog.map((r, i) => ({ value: i, label: (i + 1) + ' · ' + c.chords[i].name })), value: bar, onChange(b) { bar = b; renderTab(); } });
      const g = grids.roll = W.grid(body, { rows: degs.map((d, r) => ({ label: isBass ? S.BASS_ROWS[r].label : T.name(midi(d), flats) + (tone(d) ? ' ●' : '') })), steps: 16, roll: true, mono: true, cls: isBass ? 'wide-lab' : '', len: () => len, head: 'count',
        pattern: S.toGrid(part.bars[bar], degs), onChange(p) { part.bars[bar] = S.fromGrid(p, degs); save(); },
        onSet(r) { if (!seq.playing) A.note(midi(degs[r]), { dur: 0.3, patch: part.patch }); } });
      if (!isBass) degs.forEach((d, r) => g.cells[r].forEach(k => k.classList.add(tone(d) ? 'c-tone' : 'c-pass')));
      const row = W.row(body, 'mid');
      W.seg(row, { label: 'New notes', options: LENGTHS, value: len, onChange(x) { len = x; } });
      W.select(row, { label: 'Sound', options: PATCHES[kind].map(p => ({ value: p, label: PATCH_NAMES[p] })), value: part.patch, onChange(x) { part.patch = x; save(); } });
      const row2 = W.row(body, 'mid');
      if (isBass) {
        W.select(row2, { label: 'Fill every bar with a style', options: [{ value: '', label: 'Choose…' }].concat(Object.keys(S.BASS_STYLES).map(k => ({ value: k, label: S.BASS_STYLES[k].label }))), value: '', onChange(x) {
          if (!S.BASS_STYLES[x]) return; st.bass.bars = S.gen.bass(x, st); save(); renderTab();
        } });
        W.btn(row2, 'Follow the kick', () => { st.bass.bars = S.gen.bassFromKick(st); save(); renderTab(); }, 'ghost.small');
      } else W.btn(row2, W.ICON.dice + '<span>Roll a hook</span>', () => { st.lead.bars = S.gen.lead(st); save(); renderTab(); }, 'ghost.small');
      W.btn(row2, 'Copy this bar to all', () => { part.bars = st.prog.map(() => part.bars[bar].map(e => e.slice())); save(); W.toast('Copied to every bar.'); }, 'ghost.small');
      W.btn(row2, 'Clear this bar', () => g.clear(), 'ghost.small');
      W.text(body, isBass ? 'Rows count from the root of the bar’s chord, so a shape you like can be copied under any chord. The two outer rows lead into the next chord.'
        : 'Rows marked ● are the notes of this bar’s chord (they turn green). The others are passing notes (amber).');
    };
    const mixTab = function () {
      const box = W.box(body, 'faders');
      S.TRACKS.forEach(function (k) {
        const col = W.box(box);
        W.slider(col, { label: NAMES[k], min: 0, max: 1, step: 0.01, value: st.mix[k], fmt: pct, onInput(x) { st.mix[k] = x; save(); } });
        W.toggle(col, { label: 'Mute', value: !!st.mute[k], onChange(x) { if (x) st.mute[k] = 1; else delete st.mute[k]; save(); } });
      });
      W.text(body, 'Start with the drums and the bass, then bring the chords up underneath and the lead on top. If everything is loud, nothing is.');
    };
    const songTab = function () {
      const ROWS = ['lead', 'chords', 'bass', 'drums'];
      if (!st.arr.length) W.text(body, 'No song structure yet, so the chord loop simply repeats. Add parts to lay out a whole track: each part plays the loop once with the layers you switch on.');
      else {
        grids.arr = W.grid(body, { rows: ROWS.map(k => ({ label: NAMES[k] })), steps: st.arr.length, beat: 1, head: st.arr.map(s => s.name),
          pattern: ROWS.map(k => st.arr.map(s => (s.on[k] ? 1 : 0))), onChange(p) { ROWS.forEach((k, r) => st.arr.forEach((s, col) => { s.on[k] = p[r][col] ? 1 : 0; })); save(); } });
        const secs = Math.round(S.seconds(st, true));
        W.text(body, st.arr.length + ' parts, ' + S.totalBars(st, true) + ' bars, about ' + Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0') + ' at this tempo. Switch on “Play the whole song” above to hear it in order.');
      }
      const row = W.row(body, 'mid');
      SECTIONS.forEach(x => W.btn(row, '+ ' + x[0], function () {
        if (st.arr.length >= 12) { W.toast('Twelve parts is the limit.'); return; }
        const on = {}; S.TRACKS.forEach(k => { on[k] = x[1].includes(k) ? 1 : 0; });
        st.arr.push({ name: x[0], on }); save(); renderTab();
      }, 'ghost.small'));
      if (st.arr.length) W.btn(row, 'Remove the last part', () => { st.arr.pop(); save(); renderTab(); }, 'ghost.small');
    };
    function renderTab() {
      tabBtns.forEach((b, i) => { const on = TABS[i][0] === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
      body.innerHTML = ''; grids = {}; bar = Math.min(bar, n() - 1);
      ({ drums: drumsTab, bass: () => rollTab('bass'), lead: () => rollTab('lead'), mix: mixTab, song: songTab })[tab]();
    }
    function refresh() { slots.draw(); drawPicker(); renderTab(); save(); }

    // ---- out of the browser ----
    const ec = v.appendChild(h('section.card', h('h2', 'Take it with you'))), er = W.row(ec, 'mid');
    const whole = () => st.arr.length > 0;
    const wavB = W.btn(er, 'Download WAV', function () {
      const old = wavB.innerHTML; wavB.disabled = true; wavB.textContent = 'Rendering…';
      const done = () => { wavB.disabled = false; wavB.innerHTML = old; };
      S.renderWav(st, whole()).then(b => { W.download(b, 'earworm-track.wav'); done(); }, () => { done(); W.toast('This browser could not render the audio.'); });
    });
    W.btn(er, 'Download MIDI', () => W.download(new Blob([S.midi(st, whole())], { type: 'audio/midi' }), 'earworm-track.mid'), 'ghost');
    const link = h('input.share', { type: 'text', readonly: true, hidden: true, 'aria-label': 'Share link', onfocus() { link.select(); } });
    W.btn(er, 'Copy a share link', function () {
      let url;
      try { url = location.href.split('#')[0] + '#/studio/' + S.encode(st); } catch (e) { W.toast('This track could not be turned into a link.'); return; }
      link.value = url; link.hidden = false;
      const ok = () => W.toast('Link copied. The whole track is inside it.'), manual = () => { link.focus(); link.select(); W.toast('Copy the link from the box.'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, manual); else manual();
    }, 'ghost');
    ec.appendChild(link);
    W.text(ec, 'WAV is the sound, ready for any audio app. MIDI is the notes: open it in a DAW to carry on with your own instruments. ' + 'With parts on the Song tab, both hold the whole song; otherwise one pass of the loop.');
    const nr = W.row(ec, 'mid');
    const swap = function (make, ask) { if (!confirm(ask)) return; shared = false; st = make(); store.song = st; EW.go('#/studio'); };
    W.btn(nr, 'New empty track', () => swap(S.blank, 'Start again from an empty track? The current one will be lost.'), 'ghost.small');
    W.btn(nr, 'Load the demo track', () => swap(S.demo, 'Replace the current track with the demo?'), 'ghost.small');

    const onKey = function (e) {
      if (e.code !== 'Space' || e.repeat || e.metaKey || e.ctrlKey || e.altKey || /^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(e.target.tagName)) return;
      e.preventDefault(); A.init(); seq.toggle();
    };
    window.addEventListener('keydown', onKey);
    closers.push(() => window.removeEventListener('keydown', onKey));
    drawPicker(); renderTab();
  };
})();
