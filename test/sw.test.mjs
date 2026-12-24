// The service worker, run against a stand-in browser. Two promises are checked: a new build takes over at once
// (the page's update, js/update.js, relies on it), and the worker keeps to its own caches on a site it shares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const SCOPE = 'https://site.test/earworm/', FILES = ['./', 'js/app.js', 'css/app.css'];
const source = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'sw.js'), 'utf8')
  .replace("'__VERSION__'", '"new"').replace("['__FILES__']", JSON.stringify(FILES));

function boot(existing = {}) {
  const b = { stores: new Map(), handlers: {}, asked: [], online: true, skipped: false, claimed: false };
  for (const name of Object.keys(existing)) b.stores.set(name, new Map(Object.entries(existing[name])));
  const key = (req, loose) => { const u = new URL(typeof req === 'string' ? req : req.url, SCOPE); if (loose) u.search = ''; return u.href; };
  class Req { constructor(url, init = {}) { this.url = new URL(url, SCOPE).href; this.method = 'GET'; this.cache = init.cache; this.mode = init.mode; } }
  const net = async function (req) {
    b.asked.push({ url: req.url, cache: req.cache });
    if (!b.online) throw new TypeError('no network');
    return new Response('fresh ' + req.url);
  };
  const cache = name => ({
    async addAll(reqs) { for (const r of reqs) b.stores.get(name).set(key(r), await net(r)); },
    async match(req, o = {}) { for (const [k, res] of b.stores.get(name)) if (key(k, o.ignoreSearch) === key(req, o.ignoreSearch)) return res.clone(); },
    async put(req, res) { b.stores.get(name).set(key(req), res); }
  });
  runInNewContext(source, {
    URL, Response, Request: Req, fetch: net,
    caches: {     // no caches.match on purpose: a lookup across every cache would read another app's files
      async open(name) { if (!b.stores.has(name)) b.stores.set(name, new Map()); return cache(name); },
      async keys() { return [...b.stores.keys()]; },
      async delete(name) { return b.stores.delete(name); }
    },
    self: {
      addEventListener(name, fn) { b.handlers[name] = fn; },
      async skipWaiting() { b.skipped = true; },
      clients: { async claim() { b.claimed = true; } },
      registration: { scope: SCOPE }
    }
  });
  const run = async function (name) { let work; b.handlers[name]({ waitUntil(p) { work = p; } }); await work; };
  b.install = async () => { await run('install'); await run('activate'); };
  // What the worker answers to a request; undefined when it leaves the request to the browser.
  b.get = async function (url, mode) {
    let answer;
    b.handlers.fetch({ request: new Req(url, { mode }), respondWith(p) { answer = p; } });
    return answer && (await answer);
  };
  return b;
}

test('a new build stores its files, takes over open pages at once, and drops only Earworm’s old caches', async () => {
  const b = boot({ 'earworm-old': { [SCOPE]: new Response('old') }, 'tempo-1': { 'https://site.test/tempo/': new Response('t') }, unnamed: {} });
  await b.install();
  assert.ok(b.skipped, 'it must not wait for open pages to close');
  assert.ok(b.claimed, 'it must take over the pages that are open');
  assert.deepEqual([...b.stores.keys()].sort(), ['earworm-new', 'tempo-1', 'unnamed']);
  assert.equal(b.stores.get('earworm-new').size, FILES.length);
  assert.ok(b.asked.every(a => a.cache === 'no-cache'), 'every file is checked with the server, not taken from the browser’s own cache');
  assert.equal(await b.stores.get('tempo-1').get('https://site.test/tempo/').text(), 't');
});

test('it answers from its own cache, restores a missing file, and offline falls back to the shell', async () => {
  const b = boot();
  await b.install();
  b.asked.length = 0;
  assert.equal(await (await b.get('js/app.js?v=2')).text(), 'fresh ' + SCOPE + 'js/app.js');
  assert.equal(b.asked.length, 0, 'a stored file needs no network');

  b.stores.get('earworm-new').delete(SCOPE + 'css/app.css');           // cleared by something else on the same site
  assert.equal(await (await b.get('css/app.css')).text(), 'fresh ' + SCOPE + 'css/app.css');
  assert.equal(b.asked.length, 1);
  assert.ok(b.stores.get('earworm-new').has(SCOPE + 'css/app.css'), 'and it is stored again');

  b.online = false;
  assert.equal(await (await b.get('somewhere', 'navigate')).text(), 'fresh ' + SCOPE);
  assert.equal(await b.get('https://site.test/tempo/app.js'), undefined, 'another app’s files are not its business');
});
