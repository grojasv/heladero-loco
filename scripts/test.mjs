// Tests for the pure logic, no browser: node scripts/test.mjs (part of npm test).
// The backup round trip with this app's real keys (app.json "backup"), files from 0.5.0 to 0.8.0 that must still import,
// the costume for every season and pose (app.json "costume"), and the What's new rule for a first visit (kit, pure parts).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Backup = require(join(root, 'kit/backup.js'));
const Season = require(join(root, 'kit/season.js'));
const News = require(join(root, 'kit/news.js'));
const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8'));
const newsList = JSON.parse(readFileSync(join(root, 'data/news.json'), 'utf8'));
const ID = app.id, PREFIX = app.prefix, KEYS = app.backup.keys;

let failed = 0, count = 0;
function test(name, fn) {
  count++;
  try { fn(); } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n').join('\n  ')}`); }
}
// A Map shaped like localStorage.
function storage(entries = {}) {
  const m = new Map(Object.entries(entries));
  return {
    get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k),
    dump: () => Object.fromEntries([...m].sort()),
  };
}
const MIX = [{ ing: 'bebida-soja', amount: 250 }, { ing: 'platano', amount: 60 }];
const phone = () => storage({
  [`${PREFIX}.tubs`]: JSON.stringify([{ state: 'frozen', mix: MIX, filledAt: 1 }, { state: 'empty' }]),
  [`${PREFIX}.log`]: JSON.stringify([{ at: '2026-11-20T20:00:00.000Z', mix: MIX, texture: 4, taste: 5, note: 'Cremoso, con «RE-SPIN»' }]),
  [`${PREFIX}.recipes`]: JSON.stringify([{ n: 3, name: 'Mi cacao', mix: MIX }]), [`${PREFIX}.recipeSeq`]: '3',
  [`${PREFIX}.pantry`]: JSON.stringify({ platano: { per100: { kcal: 90, protein: 1.1, carbs: 21, fat: 0.3 }, confirmed: true } }), [`${PREFIX}.ingSeq`]: '15',
  [`${PREFIX}.settings`]: JSON.stringify({ tubs: 8, freezeHours: 20 }), [`${PREFIX}.lastFlavour`]: '{}', [`${PREFIX}.lang`]: '"ca"',
  [`${PREFIX}.mute`]: 'true', [`${PREFIX}.badges`]: '["first"]',
  [`${PREFIX}.backupAt`]: '"2026-12-01T10:00:00.000Z"', [`${PREFIX}.newsSeen`]: '5', [`${PREFIX}.backupSnooze`]: '10',
  'other-app.lang': '"en"',
});

// ---------- backup ----------
test('backup: a file holds exactly the keys app.json lists, nothing of the kit or of other apps', () => {
  const file = Backup.pack(phone(), { id: ID, prefix: PREFIX, keys: KEYS, version: '1.0.0' });
  assert.deepEqual(Object.keys(file.data).sort(), [...KEYS].sort());
  assert.equal(file.app, ID);
  assert.deepEqual(Backup.check(file, { id: ID }), { ok: true, app: ID, count: KEYS.length });
});
test('backup: export then import on an empty phone gives back the same bytes', () => {
  const from = phone(), file = JSON.parse(JSON.stringify(Backup.pack(from, { id: ID, prefix: PREFIX, keys: KEYS })));
  const to = storage();
  Backup.restore(to, file, { prefix: PREFIX, keys: KEYS });
  const mine = (s) => Object.fromEntries(Object.entries(s.dump()).filter(([k]) => KEYS.some((x) => k === `${PREFIX}.${x}`)));
  assert.deepEqual(to.dump(), mine(from));
});
test('backup: an import replaces what the file has, removes listed keys it lacks, and leaves the rest alone', () => {
  const to = phone();
  Backup.restore(to, { app: ID, data: { log: [], lang: 'en' } }, { prefix: PREFIX, keys: KEYS });
  const d = to.dump();
  assert.equal(d[`${PREFIX}.log`], '[]');
  assert.equal(d[`${PREFIX}.lang`], '"en"');
  assert.equal(d[`${PREFIX}.tubs`], undefined, 'a listed key the file does not have goes');
  assert.equal(d[`${PREFIX}.newsSeen`], '5', 'keys outside the backup list stay');
  assert.equal(d[`${PREFIX}.backupAt`], '"2026-12-01T10:00:00.000Z"');
  assert.equal(d['other-app.lang'], '"en"');
});
test('backup: a file from 0.5.0 to 0.8.0 ({ app, version, at, data }) still imports', () => {
  const old = { app: ID, version: '0.8.0', at: '2026-11-30T19:00:00.000Z', data: { tubs: [{ state: 'empty' }], log: [], recipes: [], recipeSeq: 2, pantry: {}, ingSeq: 14, settings: { tubs: 7, freezeHours: 24 }, lastFlavour: {}, lang: 'es', badges: [] } };
  assert.equal(Backup.check(old, { id: ID }).ok, true);
  const to = storage();
  Backup.restore(to, old, { prefix: PREFIX, keys: KEYS });
  assert.equal(to.getItem(`${PREFIX}.settings`), JSON.stringify({ tubs: 7, freezeHours: 24 }));
});
test('backup: another app\'s file, or not a backup at all, is refused', () => {
  assert.deepEqual(Backup.check({ app: 'padel-score', data: {} }, { id: ID }), { ok: false, error: 'app', app: 'padel-score' });
  assert.equal(Backup.check({ tubs: [] }, { id: ID }).error, 'shape');
  assert.equal(Backup.check(null, { id: ID }).error, 'shape');
});

// ---------- costumes ----------
test('costumes: every season dresses him in every pose, inside his head group', () => {
  for (const season of Season.NAMES) for (const pose of app.costume.preview.poses) {
    const { parts } = Season.place(season, app.costume, pose);
    assert.ok(parts.length, `${season} ${pose}: nothing to wear`);
    for (const p of parts) assert.ok(p.svg && p.into, `${season} ${pose}: a part with no drawing or no group`);
  }
});
test('costumes: Christmas from 1 December to 6 January, his birthday on 12 November', () => {
  assert.equal(Season.pick(new Date(2026, 11, 5), { birthday: app.birthday }), 'christmas');
  assert.equal(Season.pick(new Date(2027, 0, 6), { birthday: app.birthday }), 'christmas');
  assert.equal(Season.pick(new Date(2026, 10, 12), { birthday: app.birthday }), 'birthday');
  assert.equal(Season.pick(new Date(2026, 2, 3), { birthday: app.birthday }), null);
});

// ---------- What's new ----------
test('news: nothing is new to a new player; a returning one gets the newest entry', () => {
  const newest = Math.max(...newsList.map((n) => n.id));
  assert.equal(News.firstSeen(newsList, null, false), newest);
  assert.ok(News.firstSeen(newsList, null, true) < newest);
});

console.log(failed ? `test: ${failed} of ${count} failed` : `test: ${count} passed`);
process.exit(failed ? 1 : 0);
