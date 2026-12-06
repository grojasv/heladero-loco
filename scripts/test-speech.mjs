// His voice in a real browser (Google Chrome through playwright-core): node scripts/test-speech.mjs (part of npm test)
// kit/speech.js plays a recorded clip for a line whose sentences all have one, and the phone's voice reads the rest.
// Covers: a recorded line plays its clips (one per sentence) and they are cached for offline; a line with no clip (English,
// or a sentence nobody recorded) is read by the phone's best voice; nothing is said before the first tap; the builder's
// reactions and the shopping list speak; the mute silences both and is remembered; reduced motion still gets the voice;
// the voice picker is in Settings. The phone's voices are faked (a headless Chrome has none) and the clips are a silent WAV,
// so the test makes no noise. `node kit/tools/speech.mjs --check` (also in npm test) checks every line has its recording.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const Speech = createRequire(import.meta.url)(join(ROOT, 'kit/speech.js'));
const ID = 'heladero-loco', STORE = 'heladero';
const LINES = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8'));
const MANIFEST = JSON.parse(readFileSync(join(ROOT, 'speech/manifest.json'), 'utf8'));
const HELLO = LINES.hello.es;
function wav(seconds = 0.12) { // silent, 8-bit mono
  const n = Math.round(8000 * seconds), b = Buffer.alloc(44 + n, 128);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(8000, 24); b.writeUInt32LE(8000, 28); b.writeUInt16LE(1, 32); b.writeUInt16LE(8, 34); b.write('data', 36); b.writeUInt32LE(n, 40);
  return b;
}
const VOICES = [
  { name: 'Eddy', lang: 'es-ES', voiceURI: 'com.apple.eloquence.es-ES.Eddy', localService: true, default: false },
  { name: 'Mónica', lang: 'es-ES', voiceURI: 'com.apple.voice.compact.es-ES.Monica', localService: true, default: false },
  { name: 'Daniel', lang: 'en-GB', voiceURI: 'com.apple.voice.compact.en-GB.Daniel', localService: true, default: false },
];

const server = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
let passed = 0, failed = 0;
async function test(name, { seed = {}, url = '' } = {}, fn) {
  // Reduced motion on purpose: the voice is not motion, so it must still speak. No intro either way.
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', locale: 'es-ES', hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.route('**/speech/manifest.json', (r) => r.fulfill({ json: MANIFEST }));
  await page.route('**/speech/es/*', (r) => r.fulfill({ body: wav(), contentType: 'audio/wav' })); // a silent stand-in for each clip
  await page.addInitScript(([voices, s, data]) => {
    window.__said = []; window.__played = [];
    const fake = {
      speaking: false, getVoices: () => voices, cancel() {}, addEventListener() {},
      speak(u) { if (u.text.trim()) window.__said.push({ text: u.text, voice: u.voice && u.voice.name, pitch: u.pitch, rate: u.rate }); setTimeout(() => u.onend && u.onend(), 40); },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
    window.SpeechSynthesisUtterance = function (text) { this.text = text; this.rate = 1; this.pitch = 1; this.volume = 1; };
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () { if (this.src.startsWith('blob:')) window.__played.push(this.src); return play.call(this); };
    if (sessionStorage.getItem('speech.init')) return;
    sessionStorage.setItem('speech.init', '1');
    for (const [k, v] of Object.entries(data)) localStorage.setItem(`${s}.${k}`, typeof v === 'string' ? v : JSON.stringify(v));
  }, [VOICES, STORE, seed]);
  try {
    await page.goto(`${server.url}${url}`);
    await page.locator('#view > *').first().waitFor();
    await fn(page);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name}\n  ${e.message.split('\n').slice(0, 10).join('\n  ')}`); }
  await ctx.close();
}
const heard = (page) => page.evaluate(() => ({ played: window.__played.length, said: window.__said.map((x) => x.text) }));
const quiet = (page) => page.waitForFunction(() => !Kit.speech.talking, null, { timeout: 5000 });

await test('every Spanish line is recorded: the manifest has a clip for each of its sentences', {}, async () => {
  const missing = Object.entries(LINES).flatMap(([k, pool]) => pool.es.filter((s) => !Speech.sentences(s).every((x) => MANIFEST.clips.es[Speech.key(x)])).map((s) => `${k}: ${s}`));
  assert.deepEqual(missing, []);
});

await test('a tap on him: the line in the bubble plays from its clips, one per sentence; the phone stays quiet; the clips are cached', {}, async (page) => {
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__played.length >= 1);
  const said = await page.locator('#bubble').textContent();
  assert.ok(HELLO.includes(said), `the bubble shows a hello: ${said}`);
  await quiet(page);
  assert.deepEqual(await heard(page), { played: Speech.sentences(said).length, said: [] });
  const n = Object.keys(MANIFEST.clips.es).length;
  await page.waitForFunction(async ([id, want]) => (await (await caches.open(`${id}-speech`)).keys()).length === want, [ID, n], { timeout: 15000 }); // the rest arrive by themselves
});

await test('a line with no recording is read by the phone\'s voice: English, and a sentence nobody recorded', {}, async (page) => {
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__said.length >= 1);
  const said = await page.locator('#bubble').textContent();
  assert.ok(LINES.hello.en.includes(said));
  const r = await heard(page);
  assert.equal(r.played, 0, 'no Spanish clip for an English line');
  assert.deepEqual(r.said, [said]);
  assert.deepEqual(await page.evaluate(() => [window.__said[0].voice, window.__said[0].pitch]), ['Daniel', 1.25], 'the best English voice, a little high like him');
  await quiet(page);
  assert.equal(await page.evaluate(() => Kit.speech.say('Esto no está grabado.', { lang: 'es' })), 'device');
});

await test('nothing is said before the first tap; then the builder speaks: hello, the fill line, clear', { url: '#/build/2' }, async (page) => {
  await page.locator('.fridge').waitFor();
  await page.waitForTimeout(700);
  assert.deepEqual(await heard(page), { played: 0, said: [] }, 'the builder opened by a link: silent until a tap');
  await page.locator('.back').click(); // the first tap
  await page.locator('#tubs').waitFor();
  await page.locator('.tub.st-empty').first().click();
  await page.locator('.fridge').waitFor();
  await page.waitForFunction(() => window.__played.length >= 1);
  assert.ok(LINES.build.es.includes(await page.evaluate(() => document.querySelector('.toast').innerText.trim())), 'he says hello to the builder');
  await quiet(page);
  // Fill to the line: one reaction when the mix reaches it.
  await page.evaluate(() => { window.__played.length = 0; });
  const toast = () => page.evaluate(() => document.querySelector('.toast').innerText.trim());
  const reacted = async () => [...LINES.full.es, ...LINES.overfill.es].includes(await toast());
  for (let i = 0; i < 60 && !(await reacted()); i++) await page.locator('[data-act=ing-add][data-ing=bebida-soja]').click();
  const reaction = await toast();
  assert.ok(LINES.full.es.includes(reaction) || LINES.overfill.es.includes(reaction), `a reaction to the fill line: ${reaction}`);
  await page.waitForFunction(() => window.__played.length >= 1);
  await quiet(page);
  await page.locator('[data-act=build-clear]').click();
  await page.waitForFunction((pool) => pool.includes(document.querySelector('.toast').innerText.trim()), LINES.cleared.es);
  await page.waitForFunction(() => window.__played.length >= 2);
  assert.deepEqual((await heard(page)).said, [], 'all recorded: the phone never spoke');
});

await test('the shopping list: he talks when it opens and when the list is copied', { seed: { lang: 'es' } }, async (page) => {
  await page.locator('.nav a[href="#/more"]').click();
  await page.locator('.menu-item[href="#/shop"]').click();
  await page.waitForFunction((pool) => pool.includes(document.querySelector('.toast').innerText.trim()), LINES.shop.es);
  await page.waitForFunction(() => window.__played.length >= 1);
  await quiet(page);
  await page.locator('[data-act=shop-step][data-dir="1"]').first().click();
  await page.locator('[data-act=copy-macros]').click();
  await page.waitForFunction((pool) => pool.includes(document.querySelector('.toast').innerText.trim()), LINES.listCopied.es);
  assert.deepEqual((await heard(page)).said, []);
});

await test('back to the freezer by its tab: he greets aloud', {}, async (page) => {
  await page.locator('.nav a[href="#/recipes"]').click();
  await page.locator('.title').waitFor();
  await page.locator('.nav a[href="#/"]').click();
  await page.locator('#tubs').waitFor();
  await page.waitForFunction(() => window.__played.length >= 1);
  assert.ok(HELLO.includes(await page.locator('#bubble').textContent()));
});

await test('mute: silences clips and the phone, is remembered, and the app still works; the voice picker is in Settings', {}, async (page) => {
  await page.locator('#muteBtn').click();
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'false', 'muted: the Sound button is not pressed');
  await page.locator('#heroMascot').click();
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('#heroMascot').click();
  await page.waitForTimeout(500);
  assert.deepEqual(await heard(page), { played: 0, said: [] });
  assert.equal(await page.evaluate((s) => localStorage.getItem(`${s}.mute`), STORE), '1');
  await page.reload();
  await page.locator('#tubs').waitFor();
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'false', 'still muted after a reload');
  await page.locator('#heroMascot').click();
  await page.locator('.tub.st-empty').first().click();
  await page.locator('[data-act=ing-add]').first().click();
  await page.locator('[data-act=build-freeze]').click();
  await page.locator('#tubs').waitFor();
  await page.waitForTimeout(400);
  assert.deepEqual(await heard(page), { played: 0, said: [] }, 'a whole tub filled in silence');
  await page.goto(`${server.url}#/settings`);
  await page.locator('#voiceBox .kit-sp-pick').waitFor();
  assert.match(await page.locator('#voiceBox .kit-sp-pick option').first().innerText(), /Daniel/, 'the phone\'s voices for the current language');
});

await browser.close();
await server.close();
console.log(`test-speech: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
