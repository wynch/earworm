// Builds dist/: the site (with a stamped service worker, so it works offline) and earworm.html, the whole app in one file.
// No dependencies. Run: node tools/build.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), DIST = join(ROOT, 'dist');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
const icons = readdirSync(join(ROOT, 'icons')).filter(f => /\.(png|svg)$/.test(f)).sort().map(f => 'icons/' + f);
const assets = ['manifest.webmanifest', ...styles, ...scripts, ...icons];

// The version is a fingerprint of everything that ships: any change gives the service worker a new cache.
const hash = createHash('sha256');
for (const f of ['index.html', 'sw.js', ...assets]) hash.update(readFileSync(join(ROOT, f)));
const version = hash.digest('hex').slice(0, 12);

rmSync(DIST, { recursive: true, force: true });
for (const f of assets) { mkdirSync(dirname(join(DIST, f)), { recursive: true }); copyFileSync(join(ROOT, f), join(DIST, f)); }
writeFileSync(join(DIST, 'index.html'), html.replace('<meta name="theme-color"', () => '<meta name="ew-build" content="' + version + '">\n<meta name="theme-color"'));

// One file: styles, scripts and the icon folded into the page. It runs from a USB stick, with no server and no network.
const inlineJs = f => read(f).replace(/<\/script/gi, '<\\/script');
const single = html
  .replace('<!doctype html>', () => '<!doctype html>\n<!-- Earworm, single-file edition (build ' + version + '). The readable source is at https://github.com/wynch/earworm -->')
  .replace('<meta name="theme-color"', () => '<meta name="ew-single" content="' + version + '">\n<meta name="theme-color"')
  .replace(/<link rel="manifest"[^>]*>\n?/, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '')
  .replace(/<link rel="icon" href="([^"]+)"[^>]*>/, (_, f) => '<link rel="icon" href="data:image/svg+xml;base64,' + readFileSync(join(ROOT, f)).toString('base64') + '">')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + read(f) + '</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + inlineJs(f) + '</script>');
if (/<script src=|rel="stylesheet"/.test(single)) throw new Error('The single-file edition still points at another file.');
writeFileSync(join(DIST, 'earworm.html'), single);

const cached = ['./', ...assets, 'earworm.html'];
const sw = read('sw.js').replace("'__VERSION__'", () => JSON.stringify(version)).replace("['__FILES__']", () => JSON.stringify(cached));
if (sw.includes('__VERSION__') || sw.includes('__FILES__')) throw new Error('The service worker was not stamped.');
writeFileSync(join(DIST, 'sw.js'), sw);

const kb = f => (readFileSync(join(DIST, f)).length / 1024).toFixed(0) + ' KB';
console.log('dist/ built: version ' + version + ', ' + (assets.length + 3) + ' files, single-file edition ' + kb('earworm.html'));
