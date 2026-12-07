// Checks the data, the version and the shell: node scripts/validate.mjs (the first step of npm test)
// - data/*.json: unique numbers, all 3 languages, macros present, recipes that only use known ingredients, short spoken lines,
//   What's new entries (newest first, each one a release in CHANGELOG.md)
// - one version in app.js, the newest CHANGELOG.md entry and the service worker's cache name (heladero-loco-<version>)
// - every file in the service worker's SHELL exists, and every file index.html loads is in SHELL
// - index.html has the tags in the RV Labs conventions, the manifest is complete, and icons/og.png is 1200 × 630
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkIcons } from '../kit/tools/icons.mjs';
import { langProblems } from '../kit/tools/langs.mjs';
import { bubbleProblems } from '../kit/tools/bubble.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f, d) => (existsSync(join(root, 'data', f)) ? JSON.parse(readFileSync(join(root, 'data', f), 'utf8')) : d);
const LANGS = ['es', 'ca', 'en'];
const errors = [];
const err = (m) => errors.push(m);
const tri = (o, where) => { for (const l of LANGS) if (!o || typeof o[l] !== 'string' || !o[l].trim()) err(`${where}: missing ${l}`); };

const ingredients = read('ingredients.json', {});
const SHELVES = ['base', 'protein', 'fruit', 'stabiliser', 'other', 'extra'];
const seenI = new Set();
for (const [id, i] of Object.entries(ingredients)) {
  const w = `ingredient ${id}`;
  if (!Number.isInteger(i.n) || seenI.has(i.n)) err(`${w}: n missing or repeated`);
  seenI.add(i.n);
  tri(i.name, `${w} name`);
  if (!SHELVES.includes(i.shelf)) err(`${w}: bad shelf ${i.shelf}`);
  if (!['g', 'ml'].includes(i.unit)) err(`${w}: bad unit`);
  for (const k of ['kcal', 'protein', 'carbs', 'fat']) if (typeof i.per100?.[k] !== 'number' || i.per100[k] < 0) err(`${w}: per100.${k}`);
  if (!(i.default > 0) || !(i.step > 0)) err(`${w}: default and step must be positive`);
  if (!i.source) err(`${w}: no source`);
  if (typeof i.confirmed !== 'boolean') err(`${w}: confirmed must be true or false`);
  if (i.shelf === 'protein' && !['whey', 'blend', 'casein'].includes(i.protein?.kind)) err(`${w}: protein.kind`);
  for (const f of i.flavours || []) if (!f.id || !f.name || !/^#[0-9a-f]{6}$/i.test(f.color)) err(`${w}: flavour ${f.id}`);
}

const recipes = read('recipes.json', []);
const seenR = new Set();
for (const r of recipes) {
  const w = `recipe ${r.id}`;
  if (!Number.isInteger(r.n) || seenR.has(r.n)) err(`${w}: n missing or repeated`);
  seenR.add(r.n);
  tri(r.name, `${w} name`);
  if (r.note) tri(r.note, `${w} note`);
  for (const x of r.mix || []) {
    if (!ingredients[x.ing]) err(`${w}: unknown ingredient ${x.ing}`);
    if (!(x.amount > 0)) err(`${w}: amount of ${x.ing}`);
    if (x.flavour && !ingredients[x.ing]?.flavours?.some((f) => f.id === x.flavour)) err(`${w}: unknown flavour ${x.flavour}`);
  }
}

for (const g of read('guides.json', [])) {
  tri(g.title, `guide ${g.id} title`);
  for (const l of LANGS) if (!Array.isArray(g.body?.[l]) || !g.body[l].length) err(`guide ${g.id}: body ${l}`);
}

for (const [key, pool] of Object.entries(read('lines.json', {}))) {
  for (const l of LANGS) {
    if (!Array.isArray(pool[l]) || !pool[l].length) { err(`lines ${key}: missing ${l}`); continue; }
    if (pool[l].length !== pool.es.length) err(`lines ${key}: ${l} has ${pool[l].length} lines, es has ${pool.es.length}`);
    for (const s of pool[l]) {
      if (s.split(/\s+/).length > 12) err(`lines ${key} ${l}: over 12 words: ${s}`);
      if (/\p{Extended_Pictographic}/u.test(s)) err(`lines ${key} ${l}: emoji: ${s}`);
    }
  }
}

// ---------- the version, the id and the changelog ----------
const file = (f) => readFileSync(join(root, f), 'utf8');
const ID = 'heladero-loco'; // the repo: cache name, intro key and package name
const app = file('app.js'), sw = file('sw.js'), html = file('index.html'), changelog = file('CHANGELOG.md');
const VERSION = app.match(/const VERSION = '([^']+)'/)?.[1];
const releases = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] [—-] (\d{4}-\d{2}-\d{2})$/gm)].map((m) => m[1]);
const CACHE = sw.match(/const CACHE = '([^']+)'/)?.[1];
if (!/^\d+\.\d+\.\d+$/.test(VERSION || '')) err(`app.js: VERSION ${VERSION} is not x.y.z`);
if (releases[0] !== VERSION) err(`app.js VERSION ${VERSION} != newest CHANGELOG.md entry ${releases[0]} (heading: ## [x.y.z] — YYYY-MM-DD)`);
if (CACHE !== `${ID}-${VERSION}`) err(`sw.js CACHE ${CACHE} != ${ID}-${VERSION}`);
if (JSON.parse(file('package.json')).name !== ID) err(`package.json name != ${ID}`);
// The intro is decided in <head>, before the first paint and before the stylesheets, by kit/intro.js with the key '<repo>.intro'.
const head = html.split('</head>')[0];
const introAt = head.search(new RegExp(`<script src="kit/intro\\.js" data-id="${ID}"`));
if (introAt < 0 || introAt > head.search(/<link rel="stylesheet"/)) err(`index.html: <script src="kit/intro.js" data-id="${ID}"> must be in <head>, before the stylesheets`);

// ---------- What's new (data/news.json): for players, all 3 languages, newest first, each one a real release ----------
const news = read('news.json', null);
if (!Array.isArray(news) || !news.length) err('data/news.json: missing or empty');
(news || []).forEach((n, i) => {
  const w = `news ${n.id}`;
  if (!Number.isInteger(n.id) || (i && n.id >= news[i - 1].id)) err(`${w}: ids must be whole numbers, newest (highest) first`);
  if (!releases.includes(n.version)) err(`${w}: version ${n.version} is not in CHANGELOG.md`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date || '')) err(`${w}: date must be YYYY-MM-DD`);
  if (!n.emoji) err(`${w}: no emoji`);
  tri(n.text, `${w} text`);
});

// ---------- the service worker's file list ----------
const shell = JSON.parse(`[${sw.match(/const SHELL = \[([\s\S]*?)\];/)?.[1].replace(/'/g, '"') || ''}]`);
if (!shell.length) err('sw.js: no SHELL list');
for (const f of shell) if (f !== './' && !existsSync(join(root, f))) err(`sw.js SHELL: ${f} does not exist`);
const loaded = [...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => !/^https?:/.test(u));
for (const f of loaded) if (!shell.includes(f)) err(`index.html loads ${f}, which is not in sw.js SHELL`);
for (const f of readdirSync(join(root, 'data')).filter((x) => x.endsWith('.json'))) if (!shell.includes(`data/${f}`)) err(`data/${f} is not in sw.js SHELL`);

// ---------- index.html: browser-facing conventions ----------
// The title is the app's name alone: the mascot, El Heladero Loco, has no name of its own (no "Name · Mascot").
const tag = (re, what) => { const m = html.match(re); if (!m) err(`index.html: no ${what}`); return m?.[1]; };
if (/(?:src|href)="\//.test(html)) err('index.html: an absolute path (/…): use relative paths only');
tag(/<html lang="(es|ca|en)"/, '<html lang> set to the default language');
tag(/name="viewport" content="[^"]*viewport-fit=cover/, 'viewport with viewport-fit=cover (safe areas)');
const title = tag(/<title>([^<]+)<\/title>/, '<title>');
tag(/<meta name="description" content="([^"]{20,})">/, 'meta description (one sentence)');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: light\)">/, 'light theme-color');
tag(/<meta name="theme-color" content="(#\w+)" media="\(prefers-color-scheme: dark\)">/, 'dark theme-color');
tag(/<link rel="icon" href="(icons\/icon\.svg)" type="image\/svg\+xml">/, 'SVG favicon icons/icon.svg');
tag(/<link rel="icon" href="(icons\/[\w-]+\.png)" type="image\/png"/, 'PNG favicon fallback');
tag(/<link rel="apple-touch-icon" href="([^"]+)">/, 'apple-touch-icon');
tag(/<link rel="manifest" href="(manifest\.webmanifest)">/, 'manifest link');
const ogUrl = tag(/<meta property="og:url" content="(https:\/\/[^"]+\/)">/, 'og:url');
const appJsonUrl = JSON.parse(readFileSync(new URL('../app.json', import.meta.url), 'utf8')).url; // the app's address (app.json url)
if (ogUrl && ogUrl !== appJsonUrl) err(`index.html: og:url ${ogUrl} != app.json url ${appJsonUrl}`);
tag(/<meta property="og:type" content="(website)">/, 'og:type website');
if (tag(/<meta property="og:title" content="([^"]+)">/, 'og:title') !== title) err('index.html: og:title must match <title>');
tag(/<meta property="og:description" content="([^"]+)">/, 'og:description');
const ogImage = tag(/<meta property="og:image" content="([^"]+)">/, 'og:image');
if (ogImage && !ogImage.startsWith(`${ogUrl}icons/og.png`)) err(`index.html: og:image must be ${ogUrl}icons/og.png (absolute)`);
tag(/<meta property="og:image:width" content="(1200)">/, 'og:image:width 1200');
tag(/<meta property="og:image:height" content="(630)">/, 'og:image:height 630');
tag(/<meta name="twitter:card" content="(summary_large_image)">/, 'twitter:card summary_large_image');
const png = (f) => { const b = readFileSync(join(root, f)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
if (!existsSync(join(root, 'icons/og.png'))) err('icons/og.png is missing');
else if (png('icons/og.png').join('x') !== '1200x630') err(`icons/og.png is ${png('icons/og.png').join('x')}, not 1200x630`);

// ---------- the language switch, the first open and the speech bubble (kit 1.5): the kit's, the app sets only tokens ----------
const ownOf = (ext) => readdirSync(root).filter((x) => x.endsWith(ext) && x !== 'sw.js').map(file).join('\n');
for (const m of langProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`language switch: ${m}`);
for (const m of bubbleProblems({ html, js: ownOf('.js'), css: ownOf('.css') })) err(`speech bubble: ${m}`);
if (!/class="[^"]*\bkit-bubble\b[^"]*" data-tail="(?:left|right|top|bottom|none)"/.test(app)) err('app.js: the hub\'s bubble must be the kit\'s: <div class="bubble kit-bubble" data-tail="…">');

// ---------- manifest ----------
const manifest = JSON.parse(file('manifest.webmanifest'));
for (const k of ['name', 'short_name', 'description', 'start_url', 'scope', 'display', 'background_color', 'theme_color']) if (!manifest[k]) err(`manifest: no ${k}`);
if (manifest.start_url !== './' || manifest.scope !== './') err('manifest: start_url and scope must be "./"');
for (const i of manifest.icons || []) if (!existsSync(join(root, i.src))) err(`manifest: ${i.src} does not exist`);
if (!(manifest.icons || []).some((i) => i.purpose === 'maskable')) err('manifest: no maskable icon');
for (const m of checkIcons(root)) err(m);

if (errors.length) { console.error(errors.join('\n')); console.error(`\n${errors.length} problem(s)`); process.exit(1); }
console.log(`validate: ok (version ${VERSION}, ${Object.keys(ingredients).length} ingredients, ${recipes.length} recipes, ${Object.keys(read('lines.json', {})).length} line pools, ${news?.length || 0} news, ${shell.length} shell files)`);
