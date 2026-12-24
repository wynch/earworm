// The shell: saved progress, the router, the map, the lesson screen, the arcade and the about page.
// Chapters register themselves with EW.chapter(def); games with EW.game(def). See AGENTS.md for both contracts.
(function () {
  'use strict';
  const EW = window.EW, T = EW.T, A = EW.A, W = EW.W, S = EW.S, h = W.h;
  EW.chapters = []; EW.games = {};
  EW.chapter = def => { EW.chapters.push(def); };
  EW.game = def => { EW.games[def.id] = def; };

  // ---- saved state --------------------------------------------------------------------------
  const KEY = 'earworm.v1';
  const store = EW.store = {
    data: { done: {}, best: {}, song: null, vol: 0.8, seen: 0 },
    load() {
      try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d && typeof d === 'object') Object.assign(store.data, d); } catch (e) { /* private mode or a broken value: start fresh */ }
      if (!store.data.done || typeof store.data.done !== 'object') store.data.done = {};
      if (!store.data.best || typeof store.data.best !== 'object') store.data.best = {};
      store.data.song = store.data.song ? S.clean(store.data.song) : null;
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(store.data)); } catch (e) { /* storage full or blocked */ } },
    isDone: id => !!store.data.done[id],
    setDone(id) { if (!store.data.done[id]) { store.data.done[id] = 1; store.save(); return true; } return false; },
    get song() { if (!store.data.song) store.data.song = S.demo(); return store.data.song; },
    set song(s) { store.data.song = s; store.save(); },
    xp() { let n = 0; EW.chapters.forEach(c => c.lessons.forEach(l => { if (store.isDone(c.id + '/' + l.id)) n += 10; })); return n; }
  };
  const RANKS = [[0, 'Listener'], [60, 'Hummer'], [150, 'Beatmaker'], [260, 'Songwriter'], [380, 'Arranger'], [500, 'Producer'], [600, 'Composer']];
  const rank = xp => { let r = RANKS[0][1]; RANKS.forEach(p => { if (xp >= p[0]) r = p[1]; }); return r; };
  const total = () => EW.chapters.reduce((n, c) => n + c.lessons.length, 0);
  const doneIn = c => c.lessons.filter(l => store.isDone(c.id + '/' + l.id)).length;
  const nextLesson = function () {
    for (const c of EW.chapters) for (const l of c.lessons) if (!store.isDone(c.id + '/' + l.id)) return [c, l];
    return [EW.chapters[0], EW.chapters[0].lessons[0]];
  };
  const WORM = '<svg class="worm" viewBox="0 0 64 40" aria-hidden="true"><path d="M6 30c6 0 6-18 13-18s7 18 14 18 7-18 14-18" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"/><circle cx="50" cy="11" r="7.5" fill="currentColor"/><circle cx="52" cy="9.5" r="2.2" fill="#0c0e1a"/></svg>';
  EW.WORM = WORM;

  // ---- router -------------------------------------------------------------------------------
  const view = () => document.getElementById('view');
  let closers = [];
  let up = null;      // the update watcher (js/update.js); null where there is no service worker
  const close = function () {
    closers.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); closers = [];
    W.flush(); A.stopAll();
  };
  EW.go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
  function route() {
    close();
    const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent), v = view();
    v.innerHTML = ''; v.className = '';
    document.documentElement.style.setProperty('--accent', 'var(--amber)');
    const tab = parts[0] === 'studio' ? 'studio' : parts[0] === 'arcade' ? 'arcade' : parts[0] === 'about' ? 'about' : 'learn';
    document.querySelectorAll('.nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
    if (parts[0] === 'l') lesson(v, parts[1], parts[2]);
    else if (parts[0] === 'studio') EW.studio(v, parts[1], closers);
    else if (parts[0] === 'arcade') arcade(v, parts[1], parts[2]);
    else if (parts[0] === 'about') about(v);
    else home(v);
    window.scrollTo(0, 0);
    paintXp();
  }
  function paintXp() {
    const xp = store.xp(), el = document.getElementById('xp');
    if (el) { el.textContent = xp + ' XP'; el.title = rank(xp); }
  }

  // ---- the map ------------------------------------------------------------------------------
  function home(v) {
    v.className = 'home';
    const xp = store.xp(), nl = nextLesson(), all = total(), n = xp / 10, started = n > 0;
    v.appendChild(h('section.hero',
      h('div.hero-art', { html: WORM }),
      h('h1', 'Write music that sticks.'),
      h('p.lead', 'Rhythm, bass, chords, melody and sound, learned the way composers use them: by playing with them. ' + all + ' short missions, every one with something to touch and hear.'),
      h('div.row.center',
        h('a.btn.big', { href: '#/l/' + nl[0].id + '/' + nl[1].id }, started ? 'Continue: ' + nl[1].title : 'Start the first mission'),
        h('a.btn.ghost.big', { href: '#/studio' }, 'Open the Studio')),
      h('p.rank', started ? rank(xp) + ' · ' + n + ' of ' + all + ' missions · ' + xp + ' XP' : 'No account, no install, works offline. Sound on!')));
    [['compose', 'Compose', 'What to play: time, notes, harmony, bass lines, tunes and form.'], ['sound', 'Sound', 'What it sounds like: waves, synths, effects and the mix.']].forEach(function (wd) {
      const list = EW.chapters.filter(c => c.world === wd[0]);
      if (!list.length) return;
      const grid = h('div.chapters');
      list.forEach(function (c) {
        const d = doneIn(c), first = c.lessons.find(l => !store.isDone(c.id + '/' + l.id)) || c.lessons[0];
        const card = h('a.ch-card' + (d === c.lessons.length ? '.complete' : ''), { href: '#/l/' + c.id + '/' + first.id },
          h('span.ch-icon', c.icon), h('span.ch-n', 'Chapter ' + (EW.chapters.indexOf(c) + 1)), h('strong', c.title), h('span.ch-tag', c.tagline),
          h('span.ch-bar', h('i', { style: { width: d / c.lessons.length * 100 + '%' } })), h('span.ch-count', d + ' / ' + c.lessons.length));
        card.style.setProperty('--accent', 'var(--' + c.color + ')');
        grid.appendChild(card);
      });
      v.appendChild(h('section.world', h('h2', wd[1]), h('p.world-tag', wd[2]), grid));
    });
    v.appendChild(h('section.world', h('h2', 'Play'), h('p.world-tag', 'Put it to work.'), h('div.chapters',
      h('a.ch-card.wide', { href: '#/studio', style: { '--accent': 'var(--mint)' } }, h('span.ch-icon', '🎛️'), h('strong', 'Studio'), h('span.ch-tag', 'Your own track: drums, bass, chords and a lead. Export it as WAV or MIDI, or share it as a link.')),
      h('a.ch-card.wide', { href: '#/arcade', style: { '--accent': 'var(--pink)' } }, h('span.ch-icon', '🕹️'), h('strong', 'Arcade'), h('span.ch-tag', 'Ear-training games with high scores: intervals, chords, grooves and more.')))));
  }

  // ---- a lesson -----------------------------------------------------------------------------
  function lesson(v, cid, lid) {
    const c = EW.chapters.find(x => x.id === cid), l = c && c.lessons.find(x => x.id === lid);
    if (!l) { home(v); return; }
    const id = c.id + '/' + l.id, i = c.lessons.indexOf(l), ci = EW.chapters.indexOf(c);
    document.documentElement.style.setProperty('--accent', 'var(--' + c.color + ')');
    v.className = 'lesson';
    const dots = h('div.dots', c.lessons.map((x, k) => h('a' + (k === i ? '.cur' : '') + (store.isDone(c.id + '/' + x.id) ? '.done' : ''), { href: '#/l/' + c.id + '/' + x.id, title: x.title, 'aria-label': x.title })));
    const prev = i > 0 ? c.lessons[i - 1] : null, nxt = c.lessons[i + 1], nc = EW.chapters[ci + 1];
    const nextHref = nxt ? '#/l/' + c.id + '/' + nxt.id : nc ? '#/l/' + nc.id + '/' + nc.lessons[0].id : '#/';
    const nextText = nxt ? 'Next: ' + nxt.title : nc ? 'Next chapter: ' + nc.title : 'Back to the map';
    const nextBtn = h('a.btn.l-next' + (store.isDone(id) ? '' : '.ghost'), { href: nextHref }, h('span.ell', nextText), nxt || nc ? h('span', '→') : null);
    // The goal comes before the toy, and on a phone it stays in view while the toy is played with. Once it is met, it offers the way on.
    const stage = h('div.stage'), status = h('span.m-status', { role: 'status' }), mission = h('div.mission' + (store.isDone(id) ? '.done' : ''),
      h('div.m-worm', { html: WORM }), h('div.m-body', h('span.m-tag', 'Mission'), h('span.m-text', { html: l.mission || 'Play with it.' }), status), h('div.m-check', '✓'),
      h('a.btn.small.m-next', { href: nextHref, 'aria-label': nextText }, nxt || nc ? 'Next →' : 'Map'));
    v.appendChild(h('div.l-head', h('a.back', { href: '#/' }, '← Map'), h('span.l-ch', c.icon + ' ' + c.title), h('span.l-count', (i + 1) + ' / ' + c.lessons.length), dots));
    v.appendChild(h('h1', l.title));
    v.appendChild(h('div.intro', { html: l.intro }));
    v.appendChild(h('div.bench', mission, stage));
    if (l.tip) v.appendChild(h('div.tip', h('b', 'Composer’s tip'), h('span', { html: l.tip })));
    if (l.heard) v.appendChild(h('div.heard', h('b', '🎧 Hear it on record'), h('ul', l.heard.map(x => h('li', h('strong', x[0]), h('span', { html: ' ' + x[1] }))))));
    v.appendChild(h('div.l-nav', prev ? h('a.btn.ghost.l-prev', { href: '#/l/' + c.id + '/' + prev.id, 'aria-label': 'Previous: ' + prev.title }, h('span', '←'), h('span.ell.wide', prev.title), h('span.narrow', 'Previous')) : null, nextBtn));
    const seen = new Set();
    const L = {
      id, chapter: c, color: W.css('--' + c.color),
      // The mission is complete.
      pass() {
        if (mission.classList.contains('done') && store.isDone(id)) return;
        mission.classList.add('done', 'just'); nextBtn.classList.remove('ghost');
        if (store.setDone(id)) {
          A.sfx(doneIn(c) === c.lessons.length ? 'win' : 'good'); W.confetti(); paintXp();
          const d = dots.children[i]; if (d) d.classList.add('done');
          W.toast(doneIn(c) === c.lessons.length ? 'Chapter complete: ' + c.title + '! +10 XP' : 'Mission complete. +10 XP');
        }
      },
      status(s) { status.textContent = s; },
      // Count distinct things the player has tried; passes once `need` of them are in. Returns how many so far.
      collect(key, need, noun) {
        seen.add(key); status.textContent = Math.min(seen.size, need) + ' / ' + need + (noun ? ' ' + noun : '');
        if (seen.size >= need) L.pass();
        return seen.size;
      },
      onStop(fn) { closers.push(fn); },
      get song() { return store.song; },
      // A button that copies something from the lesson into the player's own track.
      studioBtn(parent, label, apply) {
        return W.btn(parent, '🎛️ ' + label, function () { const s = store.song; apply(s); store.song = s; W.toast('Sent to your Studio track.'); }, 'ghost');
      }
    };
    try { l.mount(stage, L); } catch (e) { console.error(e); stage.appendChild(h('p.note', 'This mission failed to load: ' + e.message)); }
  }

  // ---- arcade -------------------------------------------------------------------------------
  function arcade(v, gid, lvl) {
    const g = EW.games[gid];
    document.documentElement.style.setProperty('--accent', 'var(--pink)');
    if (!g) {
      v.className = 'arcade';
      v.appendChild(h('h1', 'Arcade')); v.appendChild(h('p.lead', 'Ten rounds a game. Your best scores are kept on this device.'));
      const grid = v.appendChild(h('div.chapters'));
      Object.keys(EW.games).forEach(function (id) {
        const x = EW.games[id], best = x.levels.map((_, k) => store.data.best[id + ':' + k]).filter(b => b != null);
        const card = h('a.ch-card', { href: '#/arcade/' + id }, h('span.ch-icon', x.icon), h('strong', x.title), h('span.ch-tag', x.blurb), h('span.ch-count', best.length ? 'Best: ' + Math.max.apply(null, best) + ' / 10' : 'Not played yet'));
        card.style.setProperty('--accent', 'var(--' + (x.color || 'pink') + ')');
        grid.appendChild(card);
      });
      return;
    }
    v.className = 'lesson';
    let level = T.clamp(+lvl || 0, 0, g.levels.length - 1);
    v.appendChild(h('div.l-head', h('a.back', { href: '#/arcade' }, '← Arcade'), h('span.l-ch', g.icon + ' ' + g.title)));
    v.appendChild(h('h1', g.title)); v.appendChild(h('div.intro', h('p', g.blurb)));
    const stage = v.appendChild(h('div.stage')), best = h('p.note');
    const paintBest = () => { const b = store.data.best[g.id + ':' + level]; best.textContent = b == null ? 'No score yet at this level.' : 'Your best at this level: ' + b + ' / 10'; };
    const run = function () {
      stage.innerHTML = '';
      if (g.levels.length > 1) W.seg(stage, { label: 'Level', options: g.levels.map((x, k) => ({ value: k, label: x.label })), value: level, onChange(k) { W.flush(); A.stopAll(); EW.go('#/arcade/' + g.id + '/' + k); } });
      const host = W.box(stage);
      if (g.custom) g.custom(host, level, score => { const k = g.id + ':' + level; if (score > (store.data.best[k] || 0)) { store.data.best[k] = score; store.save(); W.confetti(); } paintBest(); });
      else W.quiz(host, { rounds: 10, need: 99, cols: g.cols, prompt: g.prompt, make: g.levels[level].make, onEnd(score) {
        const k = g.id + ':' + level;
        if (score > (store.data.best[k] || 0)) { store.data.best[k] = score; store.save(); if (score >= 8) W.confetti(); }
        paintBest();
      } });
      stage.appendChild(best); paintBest();
    };
    run();
  }

  // ---- about --------------------------------------------------------------------------------
  const SOURCES = [
    ['Theory', [
      ['Open Music Theory, version 2', 'https://viva.pressbooks.pub/openmusictheory/', 'A free university textbook (CC BY-SA). Its pop-music chapters on drumbeats, four-chord schemas and form shaped the Compose chapters.'],
      ['Ableton: Learning Music', 'https://learningmusic.ableton.com/', 'Beats, notes, chords, bass lines and song structure in the browser. The model for learning by doing.'],
      ['musictheory.net lessons', 'https://www.musictheory.net/lessons', 'Clear step-by-step lessons and exercises on notation, scales and chords.'],
      ['Hooktheory', 'https://www.hooktheory.com/theorytab', 'Chord and melody analyses of thousands of songs, and statistics on which chords follow which.'],
      ['G. Toussaint, The Euclidean Algorithm Generates Traditional Musical Rhythms (2005)', 'https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf', 'The paper behind the rhythm circles.'],
      ['teoria', 'https://www.teoria.com/', 'Tutorials and a deep set of ear-training exercises.']]],
    ['Sound', [
      ['Ableton: Learning Synths', 'https://learningsynths.ableton.com/', 'Oscillators, filters, envelopes and LFOs on a playable synth.'],
      ['Josh Comeau: Let’s Learn About Waveforms', 'https://pudding.cool/2018/02/waveforms/', 'An interactive essay on waves, harmonics and how they add up.'],
      ['Bartosz Ciechanowski: Sound', 'https://ciechanow.ski/sound/', 'From air molecules to pressure waves, with simulations.'],
      ['Jack Schaedler: Seeing Circles, Sines and Signals', 'https://jackschaedler.github.io/circles-sines-signals/', 'A visual primer on digital signal processing.'],
      ['Sound On Sound: Synth Secrets', 'https://www.soundonsound.com/series/synth-secrets-sound-sound', 'Gordon Reid’s 63-part series on subtractive synthesis.'],
      ['FabFilter Learn', 'https://www.fabfilter.com/learn/', 'Plain explanations of equalisation, compression and reverb.']]],
    ['Making this', [
      ['Chris Wilson: A Tale of Two Clocks', 'https://web.dev/articles/audio-scheduling', 'How to keep time in a browser. The sequencer here follows it.'],
      ['MDN: Web Audio API', 'https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API', 'Every sound in Earworm is synthesised with it. There are no audio files.']]]
  ];
  // The build that is running, and a way to ask for a newer one: an installed copy has no reload button.
  function version() {
    const say = h('span.note', { role: 'status' }, ' Version ' + up.build + '. New versions load by themselves.');
    return h('p', W.btn(null, 'Check for a new version', function () {
      say.textContent = ' Checking…';
      up.ask().then(function (r) {
        say.textContent = r === 'found' ? ' A new version is on its way. It loads as soon as it is ready.' :
          r === 'none' ? ' Version ' + up.build + ' is the latest.' : ' No answer from the server. Try again when you are online.';
      });
    }, 'ghost'), say);
  }
  function about(v) {
    v.className = 'about';
    v.appendChild(h('h1', 'About Earworm'));
    v.appendChild(h('p.lead', 'A playground for learning how music is put together, aimed at people who want to write it. Every sound is made on the spot by your browser, so the whole thing is a few small files with no audio samples.'));
    const sec = (title, kids) => v.appendChild(h('section.card', h('h2', title), kids));
    const single = document.querySelector('meta[name="ew-single"]');
    sec('Take it with you', [
      single ? null : h('p', 'Earworm works offline once it has loaded, and can be installed: use “Add to Home Screen” on a phone, or the install button in your browser’s address bar on a computer.'),
      single ? h('p', 'This is the single-file edition: this one HTML file is the whole app. Copy it anywhere, it needs no network.') :
        location.protocol === 'file:' ? h('p', 'You are running it straight from a folder: copy the folder anywhere, it needs no network.') :
        document.querySelector('meta[name="ew-build"]') ? h('p', h('a.btn.ghost', { href: 'earworm.html', download: 'earworm.html' }, 'Download the single-file edition'), h('span.note', ' One HTML file holding the whole app. Open it from a USB stick, no network needed.')) :
          h('p.note', 'The single-file edition is made by the build (npm run build).'),
      up ? version() : null]);
    sec('About the famous tracks', [
      h('p', 'Earworm holds no recordings and no samples. When a lesson names a track by Daft Punk, Kraftwerk, Giorgio Moroder or anyone else, it is telling you where to hear the idea. What plays here is a study built from the same ingredients (the tempo, the chord loop, the drum pattern, the sound trick), never a copy of the melody or the riff.'),
      h('p', 'Whole melodies are played only for tunes old enough to belong to everyone: Ode to Joy, Beethoven’s Fifth, Twinkle Twinkle, Frère Jacques, Amazing Grace, Bach, Pachelbel. For the real thing, go and listen to the records. That is the best homework there is.')]);
    const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange() {
      const f = file.files[0]; if (!f) return;
      f.text().then(function (txt) {
        const d = JSON.parse(txt);
        if (!d || typeof d !== 'object' || typeof d.done !== 'object') throw new Error('not a progress file');
        const clean = { done: {}, best: {}, song: d.song ? S.clean(d.song) : null, vol: store.data.vol, seen: 1 };
        Object.keys(d.done).slice(0, 500).forEach(k => { if (/^[\w-]+\/[\w-]+$/.test(k)) clean.done[k] = 1; });
        Object.keys(d.best || {}).slice(0, 200).forEach(k => { if (/^[\w-]+:\d$/.test(k) && typeof d.best[k] === 'number') clean.best[k] = T.clamp(Math.round(d.best[k]), 0, 10); });
        store.data = clean; store.save(); W.toast('Progress imported.'); route();
      }).catch(() => W.toast('That file is not an Earworm progress file.'));
    } });
    sec('Your data', [
      h('p', 'Progress, scores and your Studio track are kept in this browser only. Nothing is sent anywhere; there is no account and no tracking.'),
      h('div.row', W.btn(null, 'Export progress', () => W.download(new Blob([JSON.stringify(store.data, null, 1)], { type: 'application/json' }), 'earworm-progress.json'), 'ghost'),
        W.btn(null, 'Import progress', () => file.click(), 'ghost'), file,
        W.btn(null, 'Reset everything', function () { if (confirm('Erase all progress, scores and your Studio track on this device?')) { store.data = { done: {}, best: {}, song: null, vol: store.data.vol, seen: 0 }; store.save(); route(); } }, 'ghost.danger'))]);
    sec('Sources and where to go next', [
      h('p', 'The explanations here are original, written for this app, but they stand on excellent free material. If a chapter leaves you wanting more, these are the places to go.'),
      SOURCES.map(g => [h('h3', g[0]), h('ul.sources', g[1].map(s => h('li', h('a', { href: s[1], target: '_blank', rel: 'noopener noreferrer' }, s[0]), h('span', ' ' + s[2]))))])]);
    sec('Shortcuts', [h('p', 'On a computer, the keys A S D F G H J K play the white notes of any on-screen piano and W E T Y U the black ones. In the Studio, Space starts and stops the track.')]);
  }

  // ---- start --------------------------------------------------------------------------------
  EW.start = function () {
    store.load(); A.volume = store.data.vol == null ? 0.8 : store.data.vol;
    const vol = document.getElementById('vol');
    if (vol) {
      const paint = () => { vol.textContent = A.volume === 0 ? '🔇' : A.volume < 0.5 ? '🔉' : '🔊'; vol.setAttribute('aria-label', 'Volume: ' + Math.round(A.volume * 100) + '%'); };
      vol.addEventListener('click', function () { const v = A.volume > 0.6 ? 0.4 : A.volume > 0 ? 0 : 0.8; A.setVolume(v); store.data.vol = v; store.save(); paint(); if (v) { A.init(); A.sfx('tick'); } });
      paint();
    }
    // A new build takes over by itself (js/update.js): at a change of screen, the stored build is loaded instead.
    up = EW.update.start(close);
    window.addEventListener('hashchange', () => { if (!(up && up.go())) route(); });
    const bar = document.querySelector('.top'), fit = () => { if (bar) document.documentElement.style.setProperty('--top-h', bar.offsetHeight + 'px'); };
    fit(); window.addEventListener('resize', fit);
    // Browsers keep audio asleep until the first touch or key press.
    const wake = () => { A.init(); };
    window.addEventListener('pointerdown', wake, { once: true }); window.addEventListener('keydown', wake, { once: true });
    document.addEventListener('visibilitychange', () => { if (document.hidden) A.sleep(); else if (A.ctx) A.ctx.resume(); });
    route();
    if (up && up.updated) W.toast('Updated to the latest version.');
  };
})();
