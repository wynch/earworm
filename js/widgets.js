// EW.W — the parts lessons are built from: sliders, a piano, step grids, pads, scopes, quizzes.
// Every widget appends itself to `parent` and returns a small object. Widgets that listen on window register
// their own clean-up with W.trash; the app calls W.flush() when a screen closes.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A;
  const W = EW.W = { trash: [] };
  W.flush = function () { const t = W.trash; W.trash = []; t.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); };

  // h('div.card.big', { onclick: fn, title: 'x', html: '<b>..</b>' }, child, 'text', [more])
  function add(el, r) {
    if (r == null || r === false) return;
    if (Array.isArray(r)) r.forEach(x => add(el, x));
    else if (r instanceof Node) el.appendChild(r);
    else if (typeof r === 'object') {
      for (const k in r) {
        const v = r[k];
        if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
      }
    } else el.appendChild(document.createTextNode(String(r)));
  }
  const h = W.h = function (spec) {
    const parts = spec.split('.'), el = document.createElement(parts[0] || 'div');
    if (parts.length > 1) el.className = parts.slice(1).join(' ');
    for (let i = 1; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  };
  const put = (parent, el) => { if (parent) parent.appendChild(el); return el; };
  W.row = (parent, cls) => put(parent, h('div.row' + (cls ? '.' + cls : '')));
  W.box = (parent, cls) => put(parent, h('div' + (cls ? '.' + cls : '')));
  W.text = (parent, html, cls) => put(parent, h('p.note' + (cls ? '.' + cls : ''), { html }));

  const ICON = W.ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="5.5" width="13" height="13" rx="2.5"/></svg>',
    dice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm2.5 4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8.5 14a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z" fill-rule="evenodd"/></svg>',
    ear: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7 1 1 0 0 0 2 0 5 5 0 0 1 10 0c0 1.9-.9 2.9-2 4-1.2 1.2-2.5 2.5-2.5 5a2.5 2.5 0 0 1-4.7 1.2 1 1 0 0 0-1.8.9A4.5 4.5 0 0 0 14.5 18c0-1.7.8-2.5 1.9-3.6C17.6 13.2 19 11.8 19 9a7 7 0 0 0-7-7zm0 4a3 3 0 0 0-3 3 1 1 0 0 0 2 0 1 1 0 0 1 2 0c0 .5-.2.8-.7 1.3a1 1 0 0 0 1.4 1.4c.7-.7 1.3-1.5 1.3-2.7a3 3 0 0 0-3-3z"/></svg>'
  };

  // ---- controls -----------------------------------------------------------------------------
  // o: { label, min, max, step, value, unit, fmt(v), log, onInput(v) }
  W.slider = function (parent, o) {
    const log = !!o.log;
    const toPos = v => (log ? Math.log(v / o.min) / Math.log(o.max / o.min) * 1000 : v);
    const toVal = p => (log ? o.min * Math.pow(o.max / o.min, p / 1000) : p);
    const places = o.step && o.step < 1 ? (String(o.step).split('.')[1] || '').length : 0;
    const fmt = o.fmt || (v => (log && !o.step ? Math.round(v) : v.toFixed(places)) + (o.unit ? ' ' + o.unit : ''));
    const input = h('input', { type: 'range', min: log ? 0 : o.min, max: log ? 1000 : o.max, step: log ? 1 : (o.step || 1), 'aria-label': o.label });
    const val = h('span.sl-val'), el = h('label.slider', h('span.sl-top', h('span.sl-label', o.label), val), input);
    let value = o.value;
    const show = function () {
      val.textContent = fmt(value);
      input.style.setProperty('--pct', ((input.value - input.min) / (input.max - input.min) * 100) + '%');
    };
    input.value = toPos(value);
    input.addEventListener('input', () => { value = log ? toVal(+input.value) : +input.value; show(); if (o.onInput) o.onInput(value); });
    show();
    put(parent, el);
    return { el, input, get value() { return value; }, set(v, fire) { value = v; input.value = toPos(v); show(); if (fire && o.onInput) o.onInput(v); } };
  };
  // Segmented control. o: { label, options: ['a', 'b'] or [{ value, label }], value, onChange(v), chips }
  W.seg = function (parent, o) {
    const opts = o.options.map(x => (typeof x === 'object' ? x : { value: x, label: String(x) }));
    let value = o.value;
    const api = { get value() { return value; }, set(v, fire) { value = v; paint(); if (fire && o.onChange) o.onChange(v); } };
    const btns = opts.map(op => h('button.seg-b', { type: 'button', onclick() { A.init(); api.set(op.value, true); } }, op.label));
    const paint = () => btns.forEach((b, i) => { const on = opts[i].value === value; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    api.el = h('div.seg' + (o.chips ? '.chips' : ''), o.label ? h('span.seg-label', o.label) : null, h('div.seg-row', btns));
    api.btns = btns;
    paint(); put(parent, api.el);
    return api;
  };
  // A native drop-down. o: { label, options: [{ value, label }], value, onChange(v) }
  W.select = function (parent, o) {
    const sel = h('select.sel', { 'aria-label': o.label, onchange() { A.init(); value = isNaN(+sel.value) || sel.value === '' ? sel.value : +sel.value; if (o.onChange) o.onChange(value); } },
      o.options.map(x => h('option', { value: x.value, selected: x.value === o.value }, x.label)));
    let value = o.value;
    const el = h('label.field', o.label, sel);
    put(parent, el);
    return { el, get value() { return value; }, set(v) { value = v; sel.value = v; } };
  };
  W.toggle = function (parent, o) {
    let v = !!o.value;
    const api = { get value() { return v; }, set(x, fire) { v = !!x; b.classList.toggle('on', v); b.setAttribute('aria-checked', v); if (fire && o.onChange) o.onChange(v); } };
    const b = api.el = h('button.toggle', { type: 'button', role: 'switch', onclick() { A.init(); api.set(!v, true); } }, h('span.tg-knob'), h('span.tg-label', o.label));
    api.set(v); put(parent, b);
    return api;
  };
  W.btn = function (parent, label, onClick, cls) {
    return put(parent, h('button.btn' + (cls ? '.' + cls : ''), { type: 'button', onclick(e) { A.init(); onClick(e); } }, typeof label === 'string' ? { html: label } : label));
  };
  // A play / stop button wired to a sequencer from A.seq.
  W.play = function (parent, seq, o) {
    o = o || {};
    const b = h('button.play', { type: 'button', onclick() { A.init(); seq.toggle(); } });
    const paint = on => { b.classList.toggle('on', on); b.innerHTML = (on ? ICON.stop : ICON.play) + '<span>' + (on ? (o.stop || 'Stop') : (o.label || 'Play')) + '</span>'; };
    seq.onchange = on => { paint(on); if (o.onChange) o.onChange(on); };
    paint(false);
    return put(parent, b);
  };
  // A bar that fills. o: { label, max, fmt }
  W.meter = function (parent, o) {
    const fill = h('div.mt-fill'), val = h('span.mt-val'), el = h('div.meter', h('div.mt-top', h('span', o.label), val), h('div.mt-track', fill));
    put(parent, el);
    return { el, set(v, good) {
      fill.style.width = T.clamp(v / (o.max || 1), 0, 1) * 100 + '%'; fill.classList.toggle('good', !!good);
      val.textContent = o.fmt ? o.fmt(v) : Math.round(v / (o.max || 1) * 100) + '%';
    } };
  };
  // A two-dimensional slider. o: { x: { label, min, max, log, value }, y: { ... }, onInput(x, y) }
  W.xy = function (parent, o) {
    const dot = h('div.xy-dot'), el = h('div.xy', h('span.xy-x', o.x.label + ' →'), h('span.xy-y', o.y.label + ' ↑'), dot);
    const conv = (a, f) => (a.log ? a.min * Math.pow(a.max / a.min, f) : a.min + (a.max - a.min) * f);
    const inv = (a, v) => (a.log ? Math.log(v / a.min) / Math.log(a.max / a.min) : (v - a.min) / (a.max - a.min));
    let fx = inv(o.x, o.x.value), fy = inv(o.y, o.y.value);
    const place = () => { dot.style.left = fx * 100 + '%'; dot.style.top = (1 - fy) * 100 + '%'; };
    const move = function (e) {
      const r = el.getBoundingClientRect();
      fx = T.clamp((e.clientX - r.left) / r.width, 0, 1); fy = T.clamp(1 - (e.clientY - r.top) / r.height, 0, 1);
      place(); o.onInput(conv(o.x, fx), conv(o.y, fy));
    };
    el.addEventListener('pointerdown', e => { A.init(); el.setPointerCapture(e.pointerId); el.classList.add('down'); move(e); if (o.onDown) o.onDown(); });
    el.addEventListener('pointermove', e => { if (el.classList.contains('down')) move(e); });
    const up = () => { if (el.classList.contains('down')) { el.classList.remove('down'); if (o.onUp) o.onUp(); } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    place(); put(parent, el);
    return { el, set(x, y) { fx = inv(o.x, x); fy = inv(o.y, y); place(); } };
  };

  // ---- piano --------------------------------------------------------------------------------
  const BLACK = [1, 3, 6, 8, 10];
  const KEYMAP = 'awsedftgyhujkolp;';              // the computer keyboard plays 17 semitones from the first C
  // o: { from, to, patch, labels: 'c' | 'all' | 'none' | fn(midi), sound, keys, onDown(midi), onUp(midi), flats }
  W.keyboard = function (parent, o) {
    o = Object.assign({ from: 48, to: 72, patch: 'keys', labels: 'c', sound: true, keys: true }, o);
    const el = h('div.kb'), keys = {}, held = new Map(), whites = [];
    for (let m = o.from; m <= o.to; m++) if (!BLACK.includes(m % 12)) whites.push(m);
    const ww = 100 / whites.length;
    el.style.setProperty('--whites', whites.length);
    const text = m => (typeof o.labels === 'function' ? o.labels(m) : o.labels === 'all' ? T.name(m, o.flats) : o.labels === 'c' && m % 12 === 0 ? T.nameOct(m) : '');
    whites.forEach((m, i) => { keys[m] = el.appendChild(h('div.key.w', { 'data-m': m, style: { left: i * ww + '%', width: ww + '%' } }, h('span.kl', text(m)))); });
    for (let m = o.from; m <= o.to; m++) if (BLACK.includes(m % 12)) {
      const i = whites.indexOf(m - 1);
      keys[m] = el.appendChild(h('div.key.b', { 'data-m': m, style: { left: ((i + 1) * ww - ww * 0.31) + '%', width: ww * 0.62 + '%' } }, h('span.kl', text(m))));
    }
    const down = function (m, src) {
      up(src);
      if (!keys[m]) return;
      keys[m].classList.add('down');
      held.set(src, { m, voice: o.sound ? A.note(m, { dur: null, patch: typeof o.patch === 'function' ? o.patch() : o.patch, dest: o.dest ? o.dest() : undefined }) : null });
      if (o.onDown) o.onDown(m);
    };
    const up = function (src) {
      const x = held.get(src); if (!x) return;
      held.delete(src); keys[x.m].classList.remove('down');
      if (x.voice) x.voice.stop();
      if (o.onUp) o.onUp(x.m);
    };
    const keyAt = e => { const k = document.elementFromPoint(e.clientX, e.clientY); return k && k.closest && el.contains(k) ? k.closest('.key') : null; };
    el.addEventListener('pointerdown', e => { const k = e.target.closest('.key'); if (!k) return; A.init(); try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } down(+k.dataset.m, e.pointerId); e.preventDefault(); });
    el.addEventListener('pointermove', e => { const x = held.get(e.pointerId); if (!x) return; const k = keyAt(e); if (k && +k.dataset.m !== x.m) down(+k.dataset.m, e.pointerId); });
    el.addEventListener('pointerup', e => up(e.pointerId));
    el.addEventListener('pointercancel', e => up(e.pointerId));
    if (o.keys) {
      let base = o.keyBase; if (base == null) { base = o.from; while (base % 12) base++; if (o.to - base > 24) base += 12; }
      const typing = e => e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
      const kd = e => { if (e.repeat || typing(e)) return; const i = KEYMAP.indexOf(e.key.toLowerCase()); if (i < 0 || !keys[base + i]) return; A.init(); down(base + i, 'k' + i); };
      const ku = e => { const i = KEYMAP.indexOf(e.key.toLowerCase()); if (i >= 0) up('k' + i); };
      window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
      W.trash.push(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); held.forEach((x, s) => up(s)); });
    }
    // On a narrow screen the keys keep a width a finger can hit (see .kb in the style sheet), so the keyboard is wider than its frame.
    // The strip above it is a small picture of the whole keyboard: it shows which part is in view and which keys are lit, and dragging it moves the view.
    const view = h('div.kb-view', el), win = h('i.kb-win'), map = h('div.kb-map', { 'aria-hidden': 'true' }, whites.map(() => h('b')), win), box = h('div.kb-box', map, view);
    const LIT = /\b(on|root|alt|good|bad|hit|down)\b/;
    const scrolls = () => view.scrollWidth > view.clientWidth + 1;
    const frame = function () {
      box.classList.toggle('scrolls', scrolls());
      if (!view.scrollWidth) return;
      win.style.left = view.scrollLeft / view.scrollWidth * 100 + '%'; win.style.width = Math.min(1, view.clientWidth / view.scrollWidth) * 100 + '%';
    };
    const lights = () => whites.forEach((m, i) => map.children[i].classList.toggle('lit', LIT.test(keys[m].className) || !!(keys[m + 1] && BLACK.includes((m + 1) % 12) && LIT.test(keys[m + 1].className))));
    // Bring keys into view: centred when they fit, otherwise just far enough that some of them show.
    const reveal = function (ks, jump) {
      if (!ks.length || !scrolls()) return;
      let a = Infinity, b = -Infinity;
      ks.forEach(k => { a = Math.min(a, k.offsetLeft); b = Math.max(b, k.offsetLeft + k.offsetWidth); });
      const room = view.clientWidth, x = view.scrollLeft;
      if (a >= x && b <= x + room) return;
      if (b - a > room && b > x && a < x + room) return;
      const left = Math.max(0, b - a > room ? a - 8 : (a + b - room) / 2);
      if (jump || !view.scrollTo) view.scrollLeft = left; else view.scrollTo({ left, behavior: 'smooth' });
    };
    const marked = () => Object.keys(keys).map(m => keys[m]).filter(k => LIT.test(k.className));
    let settled = false;
    const settle = function () { frame(); if (!settled && scrolls()) { settled = true; reveal(marked(), true); frame(); } };
    view.addEventListener('scroll', frame, { passive: true });
    const drag = function (e) { const r = map.getBoundingClientRect(); view.scrollLeft = (e.clientX - r.left) / r.width * view.scrollWidth - view.clientWidth / 2; };
    map.addEventListener('pointerdown', e => { try { map.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } map.classList.add('down'); drag(e); e.preventDefault(); });
    map.addEventListener('pointermove', e => { if (map.classList.contains('down')) drag(e); });
    ['pointerup', 'pointercancel'].forEach(t => map.addEventListener(t, () => map.classList.remove('down')));
    const watch = new MutationObserver(lights); watch.observe(el, { attributes: true, attributeFilter: ['class'], subtree: true });
    const sized = window.ResizeObserver ? new ResizeObserver(settle) : null; if (sized) sized.observe(view);
    W.trash.push(() => { watch.disconnect(); if (sized) sized.disconnect(); });
    put(parent, box); settle(); setTimeout(settle, 0);
    const each = (list, fn) => list.forEach(n => { if (n < 12 && o.from >= 12) { for (const m in keys) if (m % 12 === n) fn(keys[m]); } else if (keys[n]) fn(keys[n]); });
    return {
      el, keys,
      // mark(notes, cls): notes are MIDI numbers, or pitch classes (0..11) to mark in every octave
      mark(list, cls) { const got = []; each(list, k => { k.classList.add(cls || 'on'); got.push(k); }); reveal(got); },
      unmark(cls) { for (const m in keys) keys[m].classList.remove(cls || 'on'); },
      only(list, cls) { this.unmark(cls); this.mark(list, cls); },
      flash(m, ms, cls) { const k = keys[m]; if (!k) return; cls = cls || 'hit'; k.classList.add(cls); reveal([k]); setTimeout(() => k.classList.remove(cls), ms || 220); },
      label(m, s) { if (keys[m]) keys[m].firstChild.textContent = s; },
      relabel(fn) { for (const m in keys) keys[m].firstChild.textContent = fn(+m) || ''; }
    };
  };

  // ---- step grid ----------------------------------------------------------------------------
  // Drum machine and piano roll in one. Cells hold 0 (empty) or a number: 1 for a hit, or a note's length in steps when o.roll is set.
  // o: { rows: [{ label, cls }], steps, beat, pattern, roll, mono, len() -> length of new notes, head: 'count' | [labels],
  //      onChange(pattern), onSet(row, col, value) (a cell was just switched on), onLabel(row), lock: fn(row, col) -> true if fixed }
  W.grid = function (parent, o) {
    const S = o.steps, beat = o.beat || 4;
    let pat = o.pattern ? o.pattern.map(r => r.slice()) : o.rows.map(() => Array(S).fill(0));
    const el = h('div.grid' + (o.cls ? '.' + o.cls : '') + (o.roll ? '.roll' : '')), cells = [], heads = [], labs = [];
    const label = r => h('button.g-lab', { type: 'button', tabindex: o.onLabel ? 0 : -1, onclick() { A.init(); if (o.onLabel) o.onLabel(r); } }, o.rows[r].label);
    el.style.setProperty('--steps', S);
    let corner = null;
    if (o.head) {
      corner = el.appendChild(h('div.g-corner'));
      for (let c = 0; c < S; c++) heads[c] = el.appendChild(h('div.g-head' + (c % beat === 0 ? '.b' : ''), o.head === 'count' ? (c % beat === 0 ? String(c / beat + 1) : '') : (o.head[c] == null ? '' : o.head[c])));
    }
    o.rows.forEach(function (row, r) {
      labs[r] = el.appendChild(label(r));
      cells[r] = [];
      for (let c = 0; c < S; c++) cells[r][c] = el.appendChild(h('div.cell' + (c % beat === 0 ? '.b' : '') + (Math.floor(c / beat) % 2 ? '.alt' : '') + (row.cls ? '.' + row.cls : ''), { 'data-r': r, 'data-c': c }));
    });
    const paint = function () {
      for (let r = 0; r < cells.length; r++) {
        let tail = 0;
        for (let c = 0; c < S; c++) {
          const v = pat[r][c], cl = cells[r][c].classList;
          cl.toggle('on', v > 0); cl.toggle('tail', !v && tail > 0); cl.toggle('long', v > 1 && !!o.roll);
          if (v > 0) tail = o.roll ? v - 1 : 0; else if (tail > 0) tail--;
        }
      }
    };
    const setCell = function (r, c, v) {
      if (o.lock && o.lock(r, c)) return false;
      if (v && o.roll) {
        const rows = o.mono ? pat.map((_, i) => i) : [r];
        for (const rr of rows) {
          if (o.mono && rr !== r) pat[rr][c] = 0;
          for (let k = 0; k < c; k++) if (pat[rr][k] > c - k) pat[rr][k] = c - k;      // cut an earlier note that would run into this one
          for (let k = c + 1; k < Math.min(S, c + v); k++) if (pat[rr][k]) { v = k - c; break; }
        }
        v = Math.min(v, S - c);
      }
      pat[r][c] = v; paint();
      if (v && o.onSet) o.onSet(r, c, v);
      if (o.onChange) o.onChange(pat);
      return true;
    };
    let painting = null, last = null;
    const cellAt = e => { const k = document.elementFromPoint(e.clientX, e.clientY); return k && k.classList && k.classList.contains('cell') && el.contains(k) ? k : null; };
    el.addEventListener('pointerdown', function (e) {
      const k = e.target.closest('.cell'); if (!k) return;
      A.init();
      const r = +k.dataset.r, c = +k.dataset.c, v = pat[r][c] ? 0 : (o.roll ? (o.len ? o.len() : 1) : 1);
      setCell(r, c, v); painting = o.roll ? null : { v }; last = k;
    });
    el.addEventListener('pointermove', function (e) {
      if (!painting) return;
      const k = cellAt(e); if (!k || k === last) return;
      const r = +k.dataset.r, c = +k.dataset.c, lc = last ? +last.dataset.c : c;
      const from = last && +last.dataset.r === r && Math.floor(lc / per) === Math.floor(c / per) ? lc : c;
      last = k;
      // a quick swipe reports only a few positions: fill every step it passed over in the row (on the same line)
      for (let x = Math.min(from, c); x <= Math.max(from, c); x++) if (!!pat[r][x] !== !!painting.v) setCell(r, x, painting.v);
    });
    const end = () => { painting = null; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('pointerleave', end);
    // Lines. When the steps would be narrower than a finger can hit, the row is cut into lines like a score: every line shows all the rows
    // for a few beats, with its own labels. Each element is then placed by hand, so the order of the elements never changes.
    const MIN = 24, R = o.rows.length, HEAD = o.head ? 1 : 0;
    let per = S, copies = [];
    const copyLabels = () => copies.forEach(x => { if (x.r >= 0) { x.el.textContent = labs[x.r].textContent; x.el.className = labs[x.r].className; x.el.classList.toggle('sys', !HEAD && x.r === 0); } });
    const place = (node, row, col, first) => { node.style.gridRow = row; node.style.gridColumn = col; node.classList.toggle('sys', !!first); };
    const lay = function () {
      const cs = getComputedStyle(el), room = el.clientWidth - (parseFloat(cs.getPropertyValue('--labw')) || 54), gap = parseFloat(cs.columnGap) || 0;
      if (room <= 0) return;
      const want = T.perLine(S, beat, room, gap, MIN);
      if (want === per) return;
      per = want;
      copies.forEach(x => x.el.remove()); copies = [];
      const lines = Math.ceil(S / per), cut = lines > 1;
      el.classList.toggle('cut', cut); el.style.setProperty('--steps', per);
      const all = [corner].concat(heads, labs, cells.flat()).filter(Boolean);
      if (!cut) { all.forEach(n => { n.style.gridRow = ''; n.style.gridColumn = ''; n.classList.remove('sys'); }); return; }
      const top = k => k * (R + HEAD) + 1;
      for (let k = 0; k < lines; k++) {
        if (corner) place(k ? add(h('div.g-corner'), -1) : corner, top(k), 1, k > 0);
        for (let r = 0; r < R; r++) place(k ? add(label(r), r) : labs[r], top(k) + HEAD + r, 1, k > 0 && !HEAD && r === 0);
      }
      for (let c = 0; c < S; c++) {
        const k = Math.floor(c / per), col = 2 + c % per;
        if (heads[c]) place(heads[c], top(k), col, k > 0);
        for (let r = 0; r < R; r++) place(cells[r][c], top(k) + HEAD + r, col, k > 0 && !HEAD && r === 0);
      }
      copyLabels();
    };
    const add = (node, r) => { copies.push({ el: el.appendChild(node), r }); return node; };
    // a lesson may rewrite a label later: its copies on the other lines follow
    const relabel = new MutationObserver(copyLabels); labs.forEach(x => relabel.observe(x, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] }));
    const sized = window.ResizeObserver ? new ResizeObserver(lay) : null; if (sized) sized.observe(el);
    W.trash.push(() => { relabel.disconnect(); if (sized) sized.disconnect(); });
    let ph = -1;
    paint(); put(parent, el); lay(); setTimeout(lay, 0);
    return {
      el, cells,
      get pattern() { return pat; },
      set(p) { pat = p.map(r => r.slice()); paint(); if (o.onChange) o.onChange(pat); },
      setCell,
      clear() { pat = pat.map(r => r.map(() => 0)); paint(); if (o.onChange) o.onChange(pat); },
      playhead(c) {
        if (ph >= 0) for (let r = 0; r < cells.length; r++) if (cells[r][ph]) cells[r][ph].classList.remove('ph');
        ph = c;
        if (c >= 0) for (let r = 0; r < cells.length; r++) if (cells[r][c]) cells[r][c].classList.add('ph');
      },
      mark(r, c, cls, on) { if (cells[r] && cells[r][c]) cells[r][c].classList.toggle(cls, on !== false); },
      unmarkAll(cls) { cells.forEach(row => row.forEach(k => k.classList.remove(cls))); }
    };
  };

  // ---- pads ---------------------------------------------------------------------------------
  // items: [{ label, sub, color, cls, onDown(i), onUp(i) }]; o: { cols, cls }
  W.pads = function (parent, items, o) {
    o = o || {};
    const el = h('div.pads' + (o.cls ? '.' + o.cls : ''));
    if (o.cols) el.style.setProperty('--cols', o.cols);
    // on a phone: no more columns than the longest word leaves room for (the style sheet reads --mcols under 520 px)
    const longest = Math.max.apply(null, items.map(it => String(it.label).length).concat(0)), cols = o.cols || 4;
    el.style.setProperty('--mcols', Math.min(cols, longest > 8 ? 2 : longest > 5 ? 3 : cols > 5 ? 4 : cols));
    const els = items.map(function (it, i) {
      const b = h('button.pad' + (it.cls ? '.' + it.cls : ''), { type: 'button' }, h('span.pad-main', it.label), it.sub ? h('span.pad-sub', it.sub) : null);
      if (it.color) b.style.setProperty('--c', it.color);
      const up = () => { if (b.classList.contains('down')) { b.classList.remove('down'); if (it.onUp) it.onUp(i); } };
      b.addEventListener('pointerdown', e => { A.init(); b.classList.add('down'); if (it.onDown) it.onDown(i, e); });
      b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { A.init(); if (it.onDown) it.onDown(i, e); } });
      b.addEventListener('keyup', e => { if ((e.key === 'Enter' || e.key === ' ') && it.onUp) it.onUp(i); });
      return el.appendChild(b);
    });
    put(parent, el);
    return {
      el, els,
      flash(i, ms) { const b = els[i]; if (!b) return; b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), ms || 240); },
      active(i) { els.forEach((b, j) => b.classList.toggle('on', Array.isArray(i) ? i.includes(j) : j === i)); },
      tag(i, cls, on) { if (els[i]) els[i].classList.toggle(cls, on !== false); }
    };
  };

  // ---- canvases -----------------------------------------------------------------------------
  // o: { h, animate, draw(ctx, w, h, seconds) }. Animated canvases stop by themselves once removed from the page.
  W.canvas = function (parent, o) {
    const c = h('canvas.cv' + (o.cls ? '.' + o.cls : '')), ctx = c.getContext('2d'), hh = o.h || 160;
    let w = 0, alive = true;
    c.style.height = hh + 'px';
    put(parent, c);
    const size = function () {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth || 300; c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const draw = function (t) { if (!w) size(); ctx.clearRect(0, 0, w, hh); o.draw(ctx, w, hh, t || 0); };
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { size(); draw(performance.now() / 1000); }); ro.observe(c); W.trash.push(() => ro.disconnect()); }
    if (o.animate) {
      const loop = function (ms) { if (!alive || !c.isConnected) return; draw(ms / 1000); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
      W.trash.push(() => { alive = false; });
    } else requestAnimationFrame(() => draw(0));
    return { el: c, ctx, redraw: () => draw(performance.now() / 1000), get w() { return w; }, h: hh };
  };
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  W.css = css;
  // Live picture of a signal. o: { node | analyser, mode: 'wave' | 'spectrum', h, color, window (seconds shown), minHz, maxHz, overlay(ctx, w, h, xOf) }
  W.scope = function (parent, o) {
    let an = o.analyser;
    if (!an) { an = o.node.context.createAnalyser(); an.fftSize = o.fft || 2048; an.smoothingTimeConstant = 0.72; o.node.connect(an); }
    const tb = new Float32Array(an.fftSize), fb = new Uint8Array(an.frequencyBinCount), sr = an.context.sampleRate;
    const lo = o.minHz || 40, hi = o.maxHz || 16000, xOf = (f, w) => Math.log(f / lo) / Math.log(hi / lo) * w;
    const cv = W.canvas(parent, { h: o.h || 120, animate: true, cls: 'scope', draw(ctx, w, hh) {
      const col = o.color || css('--accent') || '#6ee7b7';
      if (o.mode === 'spectrum') {
        an.getByteFrequencyData(fb);
        ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.font = '10px system-ui, sans-serif'; ctx.textAlign = 'center';
        [100, 1000, 10000].forEach(f => { if (f > lo && f < hi) { const x = xOf(f, w); ctx.fillRect(x, 0, 1, hh - 12); ctx.fillText(f >= 1000 ? f / 1000 + ' kHz' : f + ' Hz', x, hh - 2); } });
        ctx.beginPath(); ctx.moveTo(0, hh - 14);
        for (let x = 0; x <= w; x += 2) {
          const f0 = lo * Math.pow(hi / lo, x / w), f1 = lo * Math.pow(hi / lo, (x + 2) / w);
          const b0 = Math.floor(f0 / (sr / 2) * fb.length), b1 = Math.max(b0 + 1, Math.ceil(f1 / (sr / 2) * fb.length));
          let v = 0; for (let b = b0; b < b1 && b < fb.length; b++) if (fb[b] > v) v = fb[b];
          ctx.lineTo(x, (hh - 14) * (1 - v / 255));
        }
        ctx.lineTo(w, hh - 14); ctx.closePath();
        ctx.globalAlpha = 0.28; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.stroke();
      } else {
        an.getFloatTimeDomainData(tb);
        const span = Math.min(tb.length - 2, Math.floor((typeof o.window === 'function' ? o.window() : o.window || 0.012) * sr));
        let s = 0;                                 // start on a rising zero crossing so the picture stands still
        for (let i = 1; i < tb.length - span; i++) if (tb[i - 1] < 0 && tb[i] >= 0) { s = i; break; }
        ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, hh / 2); ctx.lineTo(w, hh / 2); ctx.stroke();
        ctx.beginPath();
        for (let x = 0; x <= w; x++) { const v = tb[s + Math.floor(x / w * span)] || 0, y = hh / 2 - v * (hh / 2 - 4) * (o.zoom || 1); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();
      }
      if (o.overlay) o.overlay(ctx, w, hh, f => xOf(f, w));
    } });
    cv.analyser = an;
    return cv;
  };
  // Rhythm as a necklace: dots round a circle, a polygon through the hits, a hand that turns with the music.
  // o: { size, rings() -> [{ pattern, color }], pos() -> 0..1 through the cycle, or null when stopped }
  W.necklace = function (parent, o) {
    const size = o.size || 240;
    return W.canvas(parent, { h: size, animate: true, cls: 'necklace', draw(ctx, w, hh) {
      const cx = w / 2, cy = hh / 2, rings = o.rings(), pos = o.pos ? o.pos() : null;
      rings.forEach(function (ring, k) {
        const R = hh / 2 - 16 - k * 30, n = ring.pattern.length, col = ring.color || '#ffb547';
        const pt = i => [cx + R * Math.sin(i / n * 2 * Math.PI), cy - R * Math.cos(i / n * 2 * Math.PI)];
        ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
        const hits = []; ring.pattern.forEach((v, i) => { if (v) hits.push(i); });
        if (hits.length > 1) {
          ctx.beginPath(); hits.forEach((i, j) => { const p = pt(i); if (j) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath();
          ctx.globalAlpha = 0.13; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 0.75; ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1;
        }
        const cur = pos == null ? -1 : Math.floor(pos * n) % n;
        for (let i = 0; i < n; i++) {
          const p = pt(i), on = ring.pattern[i], now = i === cur;
          ctx.beginPath(); ctx.arc(p[0], p[1], on ? (now ? 10 : 7) : 3, 0, 7);
          ctx.fillStyle = on ? (now ? '#fff' : col) : (now ? 'rgba(255,255,255,.8)' : 'rgba(255,255,255,.28)'); ctx.fill();
        }
      });
      if (pos != null) {
        const a = pos * 2 * Math.PI, R = hh / 2 - 10;
        ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * Math.sin(a), cy - R * Math.cos(a)); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
    } });
  };
  // Circle of fifths. o: { pc, minor, onPick(pc, minor) }
  W.fifths = function (parent, o) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), wedges = [];
    svg.setAttribute('viewBox', '-110 -110 220 220'); svg.setAttribute('class', 'fifths');
    let pc = o.pc || 0, minor = !!o.minor;
    const arc = function (r0, r1, i) {
      const a0 = (i - 0.5) / 12 * 2 * Math.PI, a1 = (i + 0.5) / 12 * 2 * Math.PI, p = (r, a) => (r * Math.sin(a)).toFixed(2) + ' ' + (-r * Math.cos(a)).toFixed(2);
      return 'M' + p(r0, a0) + 'L' + p(r1, a0) + 'A' + r1 + ' ' + r1 + ' 0 0 1 ' + p(r1, a1) + 'L' + p(r0, a1) + 'A' + r0 + ' ' + r0 + ' 0 0 0 ' + p(r0, a0) + 'Z';
    };
    const mkWedge = function (i, isMinor) {
      const tonic = T.mod(i * 7 + (isMinor ? 9 : 0), 12), g = document.createElementNS(NS, 'g'), path = document.createElementNS(NS, 'path'), tx = document.createElementNS(NS, 'text');
      const r = isMinor ? 56 : 86, a = i / 12 * 2 * Math.PI;
      path.setAttribute('d', isMinor ? arc(40, 72, i) : arc(72, 104, i));
      tx.setAttribute('x', (r * Math.sin(a)).toFixed(1)); tx.setAttribute('y', (-r * Math.cos(a) + 4).toFixed(1)); tx.setAttribute('text-anchor', 'middle');
      tx.textContent = T.name(tonic, T.useFlats(tonic, isMinor ? 'minor' : 'major')) + (isMinor ? 'm' : '');
      g.setAttribute('class', 'wedge' + (isMinor ? ' min' : '')); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      g.appendChild(path); g.appendChild(tx); svg.appendChild(g);
      const pick = () => { A.init(); pc = tonic; minor = isMinor; paint(); if (o.onPick) o.onPick(pc, minor); };
      g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
      wedges.push({ g, tonic, isMinor, i });
    };
    for (let i = 0; i < 12; i++) { mkWedge(i, false); mkWedge(i, true); }
    const mid = document.createElementNS(NS, 'text'); mid.setAttribute('class', 'mid'); mid.setAttribute('text-anchor', 'middle'); mid.setAttribute('y', '5'); svg.appendChild(mid);
    const paint = function () {
      const home = T.mod((minor ? pc + 3 : pc) * 7, 12);                 // position on the circle
      wedges.forEach(function (wd) {
        const d = Math.min(T.mod(wd.i - home, 12), T.mod(home - wd.i, 12));
        wd.g.classList.toggle('sel', wd.tonic === pc && wd.isMinor === minor);
        wd.g.classList.toggle('rel', d === 0 && wd.isMinor !== minor);
        wd.g.classList.toggle('near', d === 1);
      });
      const n = T.keySig(minor ? T.mod(pc + 3, 12) : pc);
      mid.textContent = n === 0 ? 'no ♯ or ♭' : Math.abs(n) + (n > 0 ? ' ♯' : ' ♭');
    };
    paint(); put(parent, svg);
    return { el: svg, set(p, m) { pc = p; minor = !!m; paint(); }, get pc() { return pc; }, get minor() { return minor; } };
  };

  // ---- quiz ---------------------------------------------------------------------------------
  // A listening game. o: { need (right answers to pass), rounds (fixed length; omit for endless), make() -> question,
  //   onPass(), onEnd(score, rounds), cols }.  question: { play(), options: [{ label, sub, value, hear() }], answer, why, prompt }
  W.quiz = function (parent, o) {
    const need = o.need || 5;
    const pips = h('div.q-pips'), prompt = h('div.q-prompt'), fb = h('div.q-fb'), opts = h('div.q-opts'), again = h('button.btn.ghost', { type: 'button' }), next = h('button.btn', { type: 'button' });
    const start = h('button.play.big', { type: 'button', html: ICON.ear + '<span>' + (o.startLabel || 'Start listening') + '</span>' });
    const el = h('div.quiz', h('div.q-top', pips, h('div.q-ctl', again, next)), prompt, start, opts, fb);
    if (o.cols) opts.style.setProperty('--cols', o.cols);
    let q = null, score = 0, n = 0, streak = 0, answered = false, passed = false, timer = 0;
    const drawPips = function () {
      pips.innerHTML = '';
      const total = o.rounds || need;
      for (let i = 0; i < total; i++) pips.appendChild(h('i' + ((o.rounds ? i < n : i < score) ? '.on' : '') + (o.rounds && i < n && !hist[i] ? '.miss' : '')));
      if (o.rounds) pips.appendChild(h('b', ' ' + score + ' / ' + n));
    };
    const hist = [];
    const ask = function () {
      clearTimeout(timer); answered = false; q = o.make(n);
      prompt.textContent = q.prompt || o.prompt || 'What do you hear?';
      fb.textContent = ''; fb.className = 'q-fb'; opts.innerHTML = ''; next.hidden = true; again.hidden = false; start.hidden = true;
      q.options.forEach(function (op) {
        const b = h('button.q-opt', { type: 'button' }, h('span.pad-main', op.label), op.sub ? h('span.pad-sub', op.sub) : null);
        b.addEventListener('click', () => pick(op, b));
        op.el = b; opts.appendChild(b);
      });
      q.play();
    };
    const pick = function (op, b) {
      A.init();
      if (answered) { if (op.hear) op.hear(); return; }          // after answering, the buttons become "hear this one"
      answered = true; n++;
      const ok = op.value === q.answer;
      hist.push(ok);
      q.options.forEach(x => { x.el.classList.toggle('right', x.value === q.answer); if (x === op && !ok) x.el.classList.add('wrong'); x.el.classList.add('done'); });
      if (ok) { score++; streak++; fb.textContent = T.pick(['Yes!', 'Spot on.', 'Good ears.', 'Exactly.', 'Nailed it.']) + (streak >= 3 ? ' ' + streak + ' in a row.' : '') + (q.why ? ' ' + q.why : ''); fb.classList.add('good'); A.sfx('good'); }
      else { streak = 0; const right = q.options.find(x => x.value === q.answer); fb.textContent = 'It was ' + right.label + '.' + (q.why ? ' ' + q.why : '') + (right.hear ? ' Tap the answers to compare.' : ''); fb.classList.add('bad'); A.sfx('bad'); }
      drawPips();
      if (!passed && !o.rounds && score >= need) { passed = true; if (o.onPass) o.onPass(); }
      if (o.rounds && n >= o.rounds) {
        next.hidden = false; next.textContent = 'Play again'; again.hidden = true;
        fb.textContent += ' Final score: ' + score + ' / ' + n + '.';
        if (!passed && score >= need) { passed = true; if (o.onPass) o.onPass(); }
        if (o.onEnd) o.onEnd(score, n);
        n = 0; score = 0; hist.length = 0;
        return;
      }
      next.hidden = false; next.textContent = 'Next';
      if (ok) timer = setTimeout(ask, 1500);
    };
    again.innerHTML = ICON.play + '<span>Hear it again</span>'; again.hidden = true; next.hidden = true;
    again.addEventListener('click', () => { A.init(); if (q) q.play(); });
    next.addEventListener('click', () => { A.init(); drawPips(); ask(); });
    start.addEventListener('click', () => { A.init(); ask(); });
    W.trash.push(() => clearTimeout(timer));
    drawPips(); put(parent, el);
    return { el, get score() { return score; } };
  };

  // ---- feedback -----------------------------------------------------------------------------
  W.toast = function (text) {
    let host = document.querySelector('.toasts'); if (!host) host = document.body.appendChild(h('div.toasts', { 'aria-live': 'polite' }));
    const t = host.appendChild(h('div.toast', text));
    setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  };
  W.confetti = function () {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = document.body.appendChild(h('canvas.confetti')), ctx = c.getContext('2d'), w = c.width = innerWidth, hh = c.height = innerHeight;
    const cols = ['#ff6b5e', '#ffb547', '#6ee7b7', '#58c4f6', '#a78bfa', '#f472b6'];
    const ps = Array.from({ length: 90 }, () => ({ x: w / 2 + T.rand(-60, 60), y: hh * 0.45, vx: T.rand(-7, 7), vy: T.rand(-13, -4), r: T.rand(3, 7), c: T.pick(cols), a: T.rand(0, 6), va: T.rand(-0.3, 0.3) }));
    const t0 = performance.now();
    (function frame(now) {
      const k = (now - t0) / 1700;
      if (k >= 1) { c.remove(); return; }
      ctx.clearRect(0, 0, w, hh);
      ps.forEach(function (p) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.42; p.vx *= 0.99; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.globalAlpha = 1 - k * k; ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
      });
      requestAnimationFrame(frame);
    })(t0);
  };
  // Save a Blob as a file.
  W.download = function (blob, name) {
    const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  };
})();
