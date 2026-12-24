// Checks on the project as a whole: every script parses, the build is self-contained, and nothing personal is in the files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);

test('every script the page loads exists and parses', () => {
  assert.ok(scripts.length >= 10);
  for (const f of scripts) execFileSync(process.execPath, ['--check', join(ROOT, f)]);
  for (const f of readdirSync(join(ROOT, 'js'))) assert.ok(scripts.includes('js/' + f), 'js/' + f + ' is not loaded by index.html');
});

test('the page loads nothing from other sites', () => {
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) assert.ok(!/^(https?:)?\/\//.test(m[1]), m[1]);
  const css = readFileSync(join(ROOT, 'css/app.css'), 'utf8');
  assert.ok(!/url\(|@import/.test(css));
});

test('the build is complete and the single-file edition stands alone', () => {
  execFileSync(process.execPath, [join(ROOT, 'tools/build.mjs')]);
  const dist = f => readFileSync(join(ROOT, 'dist', f), 'utf8');
  assert.match(dist('index.html'), /<meta name="ew-build" content="[0-9a-f]{12}">/);
  const sw = dist('sw.js');
  assert.ok(!sw.includes('__'));
  for (const f of scripts) { assert.ok(sw.includes('"' + f + '"'), f + ' is not cached for offline use'); assert.ok(existsSync(join(ROOT, 'dist', f))); }
  for (const icon of JSON.parse(dist('manifest.webmanifest')).icons) assert.ok(existsSync(join(ROOT, 'dist', icon.src)), icon.src);
  const single = dist('earworm.html');
  assert.ok(!/<script src=|<link rel="(stylesheet|manifest)"/.test(single));
  for (const m of single.matchAll(/<link[^>]+href="([^"]+)"/g)) assert.ok(m[1].startsWith('data:'), m[1]);
  assert.ok(single.includes('EW.start();'));
  assert.ok(single.includes('<meta name="ew-single"'));
  assert.ok(!/<meta name="ew-build" content="[0-9a-f]+">/.test(single));      // so the single file never tries to install a service worker
});

test('no personal details in the files', () => {
  const skip = new Set(['.git', 'node_modules', 'dist', '.claude']), found = [];
  const walk = function (dir) {
    for (const name of readdirSync(dir)) {
      if (skip.has(name)) continue;
      const p = join(dir, name);
      if (statSync(p).isDirectory()) { walk(p); continue; }
      if (/\.(png|ico)$/.test(name)) continue;
      const text = readFileSync(p, 'utf8'), rel = relative(ROOT, p);
      if (/\/(Users|home)\/[A-Za-z]/.test(text)) found.push(rel + ': a home folder path');
      for (const m of text.matchAll(/[\w.+-]+@[\w-]+\.[A-Za-z]{2,}/g)) found.push(rel + ': an email address (' + m[0].replace(/^[^@]+/, '…') + ')');
    }
  };
  walk(ROOT);
  assert.deepEqual(found, []);
});
