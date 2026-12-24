// EW.update — a new version reaches a copy that is already open or installed, with no manual reload.
// The service worker (sw.js) fetches a new build and takes over as soon as all of its files are stored. This file is
// the page's side: it notices that a reload would now load another build than the one running, and reloads. At once
// when nobody has touched the page yet; otherwise at the next change of screen, where nothing is lost, because the
// route is in the address and everything worth keeping is saved as it changes.
// U.watch holds the decisions and reaches the browser only through `env`, so it also runs in Node for the tests.
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const EW = root.EW = root.EW || {};
  const U = EW.update = {};

  const MARK = 'earworm.updated';   // in the tab's own storage: when this tab last reloaded itself
  const HOLD = 60 * 1000;           // never two unasked reloads within a minute, whatever the reason
  const LOOK = 10 * 60 * 1000;      // a page that comes back to the front asks the server at most this often
  const ASKED = 60 * 1000;          // after "check now", a build that arrives within this time loads at once
  const JUST = 15 * 1000;           // a page this young after its own reload says that it was updated

  // env: { build, sw (the service worker container), stored() → the build a reload would load, storage, now(), reload() }
  U.watch = function (env) {
    const now = env.now, born = now();
    let stale = false, touched = false, asked = -Infinity, looked = born;
    const last = () => { try { return Number(env.storage.getItem(MARK)) || 0; } catch (e) { return 0; } };
    const eager = () => now() - asked < ASKED;

    // Reloads into the stored build. Answers false, and does nothing, when there is no other build, or when an
    // unasked reload would be the second within a minute or could not be remembered: a reload must never loop.
    function go() {
      if (!stale) return false;
      const t = now(), wanted = eager();
      if (!wanted && t - last() < HOLD) return false;
      try { env.storage.setItem(MARK, String(t)); } catch (e) { if (!wanted) return false; }
      env.reload();
      return true;
    }
    // Would a reload load another build than this one? The worker answers from its own store: no network needed.
    function compare() {
      if (!env.sw.controller) return Promise.resolve(stale);
      return env.stored().then(function (id) {
        if (id && id !== env.build) { stale = true; if (!touched || eager()) go(); }
        return stale;
      }, () => stale);
    }
    // Asks the server whether a newer build is out: 'found' (the worker is fetching it), 'none' or 'offline'.
    function look() {
      looked = now();
      return Promise.resolve().then(() => env.sw.getRegistration())
        .then(reg => (reg ? reg.update().then(() => (reg.installing || reg.waiting ? 'found' : 'none')) : 'none'))
        .catch(() => 'offline');
    }
    env.sw.addEventListener('controllerchange', compare);
    compare();      // a worker may have taken over before this page could listen
    return {
      build: env.build,
      updated: born - last() < JUST,
      get stale() { return stale; },
      go,
      touch() { touched = true; },
      shown() { compare(); if (now() - looked >= LOOK) look(); },
      ask() { asked = now(); return compare().then(found => (found ? 'found' : look())); }
    };
  };

  // The browser's side: registers the worker and feeds the watcher. `before` runs ahead of a reload, to save and
  // stop what is open. Answers null where there is no worker: a folder opened as files, the single-file edition,
  // a copy that was not built.
  U.start = function (before) {
    const meta = document.querySelector('meta[name="ew-build"]');
    if (!meta || !('serviceWorker' in navigator) || location.protocol === 'file:') return null;
    const sw = navigator.serviceWorker, page = location.href.split('#')[0];
    sw.register('sw.js').catch(() => { /* offline support is optional */ });
    const w = U.watch({
      build: meta.content, sw, now: Date.now,
      storage: { getItem: k => sessionStorage.getItem(k), setItem: (k, v) => sessionStorage.setItem(k, v) },
      stored: () => fetch(page).then(r => (r.ok ? r.text() : '')).then(t => (/<meta name="ew-build" content="([0-9a-f]+)"/.exec(t) || [])[1] || null).catch(() => null),
      reload() { try { if (before) before(); } catch (e) { /* reload anyway */ } location.reload(); }
    });
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(n => window.addEventListener(n, w.touch, { capture: true, passive: true, once: true }));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) w.shown(); });
    return w;
  };
})();
