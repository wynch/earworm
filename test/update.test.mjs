// The page's side of updating itself: when it reloads into a new build, and when it must not.
import { test } from 'node:test';
import assert from 'node:assert/strict';

await import('../js/update.js');
const U = globalThis.EW.update;
const MIN = 60 * 1000, MARK = 'earworm.updated';

// A stand-in browser: a clock, the tab's storage, the service worker container, and the build a reload would load.
// The page runs build "aaa".
async function world(o = {}) {
  const w = { t: 5e6, reloads: 0, stored: o.stored || 'aaa', mem: new Map(o.mem || []), asks: 0, online: true, newer: false, heard: [] };
  w.sw = {
    controller: o.controller === false ? null : {},
    addEventListener(name, fn) { assert.equal(name, 'controllerchange'); w.heard.push(fn); },
    getRegistration: async () => ({ installing: null, waiting: null,
      async update() { w.asks++; if (!w.online) throw new TypeError('no network'); if (w.newer) this.installing = {}; } })
  };
  const blocked = () => { throw new Error('storage is blocked'); };
  w.page = U.watch({
    build: 'aaa', sw: w.sw, now: () => w.t, reload() { w.reloads++; }, stored: async () => w.stored,
    storage: o.blocked ? { getItem: blocked, setItem: blocked } : { getItem: k => (w.mem.has(k) ? w.mem.get(k) : null), setItem(k, v) { w.mem.set(k, v); } }
  });
  w.settle = () => new Promise(done => setImmediate(done));
  // The worker of build `id` has stored its files and taken over the page.
  w.takeover = async function (id) { w.stored = id; w.sw.controller = {}; await Promise.all(w.heard.map(fn => fn())); };
  await w.settle();
  return w;
}

test('the first worker of a visit holds the build that is running: nothing happens', async () => {
  const w = await world({ controller: false });
  await w.takeover('aaa');
  assert.equal(w.reloads, 0);
  assert.equal(w.page.stale, false);
  assert.equal(w.page.go(), false);
});

test('a new build reloads a page nobody has touched, as soon as its files are stored', async () => {
  const w = await world();
  assert.equal(w.reloads, 0);
  await w.takeover('bbb');
  assert.equal(w.reloads, 1);
  assert.equal(Number(w.mem.get(MARK)), w.t);      // remembered, so the next page can say it was updated
});

test('a worker that took over before the page could listen is noticed at start', async () => {
  const w = await world({ stored: 'bbb' });
  assert.equal(w.reloads, 1);
});

test('a page in use is left alone until the next change of screen', async () => {
  const w = await world();
  w.page.touch();
  await w.takeover('bbb');
  assert.equal(w.reloads, 0);
  assert.equal(w.page.stale, true);
  assert.equal(w.page.go(), true);                  // what the router asks at a change of screen
  assert.equal(w.reloads, 1);
});

test('never two unasked reloads within a minute', async () => {
  const w = await world({ mem: [[MARK, String(5e6 - 10 * 1000)]] });
  await w.takeover('bbb');
  assert.equal(w.reloads, 0);
  assert.equal(w.page.go(), false);
  w.t += MIN;
  assert.equal(w.page.go(), true);
  assert.equal(w.reloads, 1);
});

test('where the tab cannot remember a reload, none happens unasked', async () => {
  const w = await world({ blocked: true });
  await w.takeover('bbb');
  assert.equal(w.page.stale, true);
  assert.equal(w.page.go(), false);
  assert.equal(w.reloads, 0);
  assert.equal(await w.page.ask(), 'found');        // asked for by hand: it goes through
  assert.equal(w.reloads, 1);
});

test('a page that comes back to the front asks the server, at most every ten minutes', async () => {
  const w = await world();
  w.page.shown(); await w.settle();
  assert.equal(w.asks, 0);                          // the browser has just asked, when it loaded the page
  w.t += 10 * MIN; w.page.shown(); await w.settle();
  assert.equal(w.asks, 1);
  w.t += 9 * MIN; w.page.shown(); await w.settle();
  assert.equal(w.asks, 1);
  w.online = false; w.t += MIN; w.page.shown(); await w.settle();      // no network: no error, no reload
  assert.equal(w.asks, 2);
  assert.equal(w.reloads, 0);
});

test('coming back to the front also catches a takeover the page did not hear', async () => {
  const w = await world();
  w.stored = 'bbb';
  w.page.shown(); await w.settle();
  assert.equal(w.reloads, 1);
});

test('"check now" says what it found, and loads a build that arrives within the minute even on a page in use', async () => {
  const w = await world();
  w.page.touch();
  assert.equal(await w.page.ask(), 'none');
  w.online = false;
  assert.equal(await w.page.ask(), 'offline');
  w.online = true; w.newer = true;
  assert.equal(await w.page.ask(), 'found');
  assert.equal(w.reloads, 0);                       // the worker is still fetching the files
  w.t += 20 * 1000; await w.takeover('bbb');
  assert.equal(w.reloads, 1);

  const late = await world();
  late.page.touch(); late.newer = true;
  assert.equal(await late.page.ask(), 'found');
  late.t += 2 * MIN; await late.takeover('bbb');     // too late to reload under a finger: it waits for the next screen
  assert.equal(late.reloads, 0);
  assert.equal(late.page.go(), true);
});

test('a page loaded by its own update says so, for a few seconds', async () => {
  assert.equal((await world({ mem: [[MARK, String(5e6 - 2000)]] })).page.updated, true);
  assert.equal((await world({ mem: [[MARK, String(5e6 - 5 * MIN)]] })).page.updated, false);
  assert.equal((await world()).page.updated, false);
});
