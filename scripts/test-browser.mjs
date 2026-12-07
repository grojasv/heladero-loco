// The app in a real browser (Google Chrome through playwright-core): node scripts/test-browser.mjs (part of npm test)
// Needs `npm install` once (dev tooling only: the app itself has no dependencies) and Google Chrome.
// Covers what the app does today: it loads with no page errors, the intro (plays with no flash of the freezer, a tap skips it, no replay in the same
// session, ?intro forces it, never on a deep link, off with reduced motion), the language switch, the tub cycle
// (fill, freeze, spin, rate, history), the other tabs and screens, the footer, mute and install help, the update flow with a
// real service worker (no reload on the first install, none while filling a tub, rating one or typing in a form, one reload
// after, nothing saved lost, the cache named after the version), offline, and that nothing is cut off at the smallest supported
// screen and up (360×640, 390×844, 412×915, 640×360, 844×390) in light and dark, with text at 130 % on 360×640 and 160 % on
// 390×844.
// Any page error or console error fails the test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const ID = 'heladero-loco', STORE = 'heladero'; // the cache and intro key use the repo name; localStorage keeps its older prefix
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
let release = 0; // the update test raises this to serve a newer sw.js, as if a new version came out
const server = await serve({ rewrite: (file, body) => (release && file === '/sw.js' ? body.toString().replace(/const CACHE = '([^']+)'/, `const CACHE = '$1-r${release}'`) : body) });
const URL_ = server.url;
const browser = await chromium.launch({ channel: 'chrome' });
const HOUR = 3600e3;

let passed = 0, failed = 0;
// text: the player's text size in per cent (130 = 130 %): the browser's default font size, as a phone's text-size setting sets it.
async function test(name, { width = 390, height = 844, dark = false, motion = 'no-preference', sw = false, setup, text = 100 } = {}, fn) {
  if (process.env.ONLY && !name.includes(process.env.ONLY)) return; // ONLY=share node scripts/test-browser.mjs: the tests named so
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: dark ? 'dark' : 'light', reducedMotion: motion, locale: 'es-ES', hasTouch: true, serviceWorkers: sw ? 'allow' : 'block' });
  const page = await ctx.newPage();
  if (text !== 100) await (await ctx.newCDPSession(page)).send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.location()?.url || '')) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  // Muted, so the test makes no noise (sound.js keeps '1'/'0'); `setup` seeds other keys (JSON) on the first load only.
  // The first-paint probe records what the first frame would show.
  await page.addInitScript(([s, seed]) => {
    requestAnimationFrame(() => {
      const top = document.querySelector('.top');
      window.__firstFrame = { intro: document.documentElement.classList.contains('kit-intro'), hubShown: !!top && getComputedStyle(top).visibility !== 'hidden' };
    });
    if (sessionStorage.getItem('test.init')) return;
    sessionStorage.setItem('test.init', '1');
    localStorage.setItem(`${s}.mute`, '1');
    for (const [k, v] of Object.entries(seed || {})) localStorage.setItem(`${s}.${k}`, JSON.stringify(v));
  }, [STORE, typeof setup === 'function' ? setup() : setup]);
  try {
    await fn(page, ctx);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${width}×${height}${dark ? ' dark' : ''}${text !== 100 ? ` text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 10).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const playing = (page) => page.evaluate(() => !!document.getElementById('intro'));
const stored = (page, k) => page.evaluate(([s, key]) => JSON.parse(localStorage.getItem(`${s}.${key}`)), [STORE, k]);
async function hub(page, url = URL_) { // open the app and wait until the intro (if any) is over
  await page.goto(url);
  await page.locator('#tubs').waitFor();
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 4000 });
}
// Nothing wider than the screen, nothing that leaves it sideways, and no text cut by its own box.
async function fits(page, selectors, where) {
  const bad = await page.evaluate((sels) => {
    const out = [], W = innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) {
      const all = document.querySelectorAll(sel);
      if (!all.length) out.push(`${sel} is missing`);
      for (const e of all) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue; // hidden at this size
        const text = `${sel} «${e.textContent.trim().slice(0, 24)}»`;
        if (r.left < -1 || r.right > W + 1) out.push(`${text} leaves the screen (${Math.round(r.left)} to ${Math.round(r.right)})`);
        const cs = getComputedStyle(e);
        if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') out.push(`${text} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
      }
    }
    return out;
  }, selectors);
  assert.deepEqual(bad, [], where);
}
// The bottom nav must not hide the last thing on the page: scrolled to the end, the footer's version line sits above it.
async function clearOfNav(page, where) {
  const gap = await page.evaluate(() => {
    scrollTo(0, document.documentElement.scrollHeight);
    const nav = document.getElementById('nav');
    return nav.hidden ? 1 : nav.getBoundingClientRect().top - document.querySelector('.foot .ver').getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 0, `${where}: the footer is under the bottom nav (${gap}px)`);
}
const SHELL = ['.top', '.brand', '.langs button', '#muteBtn', '.foot .ver', '.nav a'];
// A tub of each kind: frozen long ago (ready), frozen just now (freezing), spun (to rate), and empty ones.
const MIX = [{ ing: 'bebida-soja', amount: 250 }, { ing: 'platano', amount: 60 }];
const tubsSeed = () => [
  { state: 'frozen', mix: MIX, filledAt: Date.now() - 30 * HOUR },
  { state: 'frozen', mix: MIX, filledAt: Date.now() - HOUR },
  { state: 'spun', mix: MIX, extras: [], filledAt: Date.now() - 30 * HOUR, spunAt: Date.now() },
];

// ---------- every screen at every size, light and dark ----------
// The smallest supported screen is 360×640 (640×360 in landscape); below it nothing is tested (CONVENTIONS.md § 10 in the skeleton).
const SIZES = [[360, 640], [390, 844], [412, 915], [640, 360], [844, 390]];
const SCREENS = 'screens fit: freezer, builder, tub, machine, rating, history, recipes, more and its pages, What\'s new, changelog';
async function everyScreen(page) {
  await hub(page);
  await fits(page, [...SHELL, '.hero', '.mascot', '.bubble', '.frz', '.counts', '.tub', '.tub-state', '.tub-sub', '#installBtn'], 'freezer');
  await clearOfNav(page, 'freezer');
  await page.locator('.tub.st-empty').first().click();
  await page.locator('.fridge').waitFor();
  await page.locator('[data-act=ing-add]').first().click();
  await fits(page, [...SHELL, '.title', '.bench', '.macros', '.meter-text', '.fridge .ing', '[data-act=build-freeze]'], 'builder');
  await clearOfNav(page, 'builder');
  await page.goto(`${URL_}#/tub/2`);
  await page.locator('.freezer').waitFor();
  await fits(page, [...SHELL, '.title', '.freezer', '.big', '.actions .btn', '.share-btn'], 'tub freezing');
  await page.goto(`${URL_}#/spin/1`);
  await page.locator('#ninja').waitFor();
  await fits(page, [...SHELL, '.title', '.machine', '.ninja-head .led', '.steps li', '[data-act=spin-done]', '.share-btn'], 'machine');
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.rate').waitFor();
  await fits(page, [...SHELL, '.title', '.mixname', '.cones', '.cone', '#rateNote', '[data-act=rate-save]', '.share-btn'], 'rating');
  for (const [hash, wait, sels] of [
    ['#/history', '.title', ['.title']],
    ['#/recipes', '.title', ['.title', '.card']],
    ['#/shop', '.title', ['.title']],
    ['#/more', '.menu-item', ['.title', '.menu-item']],
    ['#/pantry', '.title', ['.title']],
    ['#/pantry/new', '#ingForm', ['.title', '#ingForm', '.field']],
    ['#/guides', '.title', ['.title']],
    ['#/settings', '.title', ['.title', '[data-act=set-sound]']],
  ]) {
    await page.goto(`${URL_}${hash}`);
    await page.locator(wait).first().waitFor();
    await fits(page, [...SHELL, ...sels], hash);
    await clearOfNav(page, hash);
  }
  for (const l of ['es', 'ca', 'en']) {
    await page.locator(`.langs [data-lang=${l}]`).click();
    await page.goto(`${URL_}#/news`);
    await page.locator('.news li').first().waitFor();
    await fits(page, [...SHELL, '.title', '.news li', '.news-emoji', '.news p', 'a[href="#/changelog"]'], `What's new (${l})`);
    await clearOfNav(page, `What's new (${l})`);
  }
  await page.goto(`${URL_}#/changelog`);
  await page.locator('#clog h3').first().waitFor();
  await fits(page, [...SHELL, '#clog', '#clog li'], 'changelog');
}
for (const [width, height] of SIZES) for (const dark of [false, true]) await test(SCREENS, { width, height, dark, setup: () => ({ tubs: tubsSeed() }) }, everyScreen);
await test(`${SCREENS}, text at 130 % on the floor`, { width: 360, height: 640, text: 130, setup: () => ({ tubs: tubsSeed() }) }, everyScreen);
await test(`${SCREENS}, text at 160 %`, { width: 390, height: 844, text: 160, setup: () => ({ tubs: tubsSeed() }) }, everyScreen);
// No screen here is meant to be one screen (the freezer, the builder and the machine all scroll), so there is no one-screen check.

// ---------- the intro ----------
await test('intro: plays on open with no flash of the freezer, a tap skips it, no replay in the session, ?intro forces it, the freezer works after', {}, async (page) => {
  await page.goto(URL_);
  await page.locator('#intro').waitFor();
  assert.ok(await page.locator('#intro .intro-logo').isVisible(), 'the intro plays when the app opens');
  const first = await page.evaluate(() => window.__firstFrame);
  assert.ok(first.intro && !first.hubShown, `the first frame hides the freezer (${JSON.stringify(first)})`);
  await page.locator('#tubs').waitFor({ state: 'attached' }); // the app is drawn underneath, hidden until the layer leaves
  await page.mouse.click(8, 600); // a tap anywhere
  await page.locator('#intro').waitFor({ state: 'detached', timeout: 1000 });
  assert.ok(!(await page.evaluate(() => document.documentElement.classList.contains('kit-intro'))), 'once the layer is gone, the app shows');
  assert.ok(await page.locator('.top').isVisible(), 'the freezer shows after a skip');
  await page.reload();
  await page.locator('#tubs').waitFor();
  await page.waitForTimeout(300);
  assert.ok(!(await playing(page)), 'a reload in the same session does not replay it');
  assert.ok((await page.evaluate(() => window.__firstFrame)).hubShown, 'with no intro, the freezer shows from the first frame');
  await page.goto(`${URL_}?intro`);
  await page.locator('#intro').waitFor();
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 3500 }); // it ends by itself, in about 2 s
  await page.locator('.tub').first().click(); // the freezer works after the intro: nothing left on top of it
  await page.locator('.fridge').waitFor();
});
await test('intro: never on a deep link', {}, async (page) => {
  await page.goto(`${URL_}#/history`);
  await page.locator('.title').waitFor();
  await page.waitForTimeout(300);
  assert.ok(!(await playing(page)), 'no intro outside the freezer');
});
await test('reduced motion: no intro on open', { motion: 'reduce' }, async (page) => {
  await page.goto(URL_);
  await page.locator('#tubs').waitFor();
  await page.waitForTimeout(300);
  assert.ok(!(await playing(page)), 'no intro with reduced motion');
});

// ---------- languages ----------
await test('languages: ES from the phone, EN and CA by tap, remembered', {}, async (page) => {
  await hub(page);
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'es', 'Spanish from the phone\'s language');
  assert.match(await page.locator('.nav').innerText(), /Tarrinas[\s\S]*Historial[\s\S]*Recetas[\s\S]*Más/);
  await page.locator('.langs [data-lang=en]').click();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
  assert.match(await page.locator('.nav').innerText(), /Tubs[\s\S]*History[\s\S]*Recipes[\s\S]*More/);
  assert.match(await page.locator('.counts').innerText(), /Freezing: 0 · Ready: 0 · Empty: 7/);
  assert.ok(await page.locator('.langs [data-lang=en]').evaluate((b) => b.classList.contains('active')));
  await page.reload();
  await page.locator('#tubs').waitFor();
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'the choice is remembered');
  await page.locator('.langs [data-lang=ca]').click();
  assert.match(await page.locator('.nav').innerText(), /Terrines/);
  assert.equal(await stored(page, 'lang'), 'ca');
});

// ---------- the tub cycle ----------
await test('tubs: fill, freeze, the freezer counts it, the machine, rate, history', { setup: () => ({ settings: { freezeHours: 1 } }) }, async (page) => {
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.tub').first().click();
  await page.locator('.fridge').waitFor();
  assert.ok(await page.locator('[data-act=build-freeze]').isDisabled(), 'an empty tub cannot go into the freezer');
  await page.locator('[data-act=ing-add]').first().click();
  assert.ok(await page.locator('[data-act=build-freeze]').isEnabled());
  await page.waitForFunction(() => +document.querySelector('.bench .macros .m b')?.firstChild?.nodeValue > 0, null, { timeout: 2000 }); // the kcal roll up
  await page.locator('[data-act=build-freeze]').click();
  await page.locator('#tubs').waitFor();
  assert.match(await page.locator('.counts').innerText(), /Freezing: 1/);
  assert.equal((await stored(page, 'tubs'))[0].state, 'frozen', 'saved under the app\'s prefix');
  // An hour later the tub is ready.
  await page.evaluate((s) => { const k = `${s}.tubs`, l = JSON.parse(localStorage.getItem(k)); l[0].filledAt -= 2 * 3600e3; localStorage.setItem(k, JSON.stringify(l)); }, STORE);
  await page.reload();
  await page.locator('.tub.st-ready').waitFor();
  await page.locator('.tub.st-ready').click();
  await page.locator('#ninja').waitFor();
  await page.locator('[data-act=spin-done]').click();
  await page.locator('.rate').waitFor({ timeout: 5000 });
  assert.ok(await page.locator('[data-act=rate-save]').isDisabled(), 'rating needs texture and taste');
  await page.locator('[data-act=rate-set][data-key=texture][data-v="4"]').click();
  await page.locator('[data-act=rate-set][data-key=taste][data-v="5"]').click();
  await page.locator('[data-act=rate-save]').click();
  await page.waitForURL(/#\/history$/);
  assert.equal((await stored(page, 'log')).length, 1, 'the rating is in the history');
  assert.equal((await stored(page, 'tubs'))[0].state, 'empty', 'the tub is empty again');
});

// ---------- the shell ----------
await test('shell: footer, What\'s new, changelog, mute, install help, the mascot talks', {}, async (page) => {
  await hub(page);
  const lab = page.locator('.foot .ver a.lab');
  assert.equal(await lab.getAttribute('href'), 'https://rvlabs.app/');
  assert.ok((await page.locator('.foot .ver').innerText()).includes(`v${VERSION}`), 'the footer shows the version');
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'a first visit has no news to mark');
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.foot .ver a[href="#/news"]').click();
  await page.locator('.news li').first().waitFor();
  assert.match(await page.locator('.title').innerText(), /What’s new/);
  const newest = JSON.parse(readFileSync(join(ROOT, 'data/news.json'), 'utf8'))[0];
  const first = await page.locator('.news li').first().innerText();
  assert.ok(first.includes(`v${newest.version}`) && first.includes(newest.text.en.slice(0, 30)), `the newest entry first, for players, in English: ${first}`);
  await page.locator('a[href="#/changelog"]').click();
  await page.locator('#clog h3').first().waitFor();
  assert.match(await page.locator('#clog').innerText(), new RegExp(VERSION.replace(/\./g, '\\.')), 'the changelog shows this version');
  await page.locator('.back').click();
  await page.locator('.news').waitFor(); // the changelog goes back to What's new
  await page.locator('.langs [data-lang=es]').click();
  assert.match(await page.locator('.title').innerText(), /Novedades/);
  await page.goto(URL_);
  await page.locator('#tubs').waitFor();
  // The button is labelled "Sound": pressed while the sound is on, not pressed while muted (it read the other way before 0.12.4).
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-label'), 'Sonido');
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'false', 'muted: Sound is not pressed');
  await page.locator('#muteBtn').click();
  assert.equal(await page.evaluate((s) => localStorage.getItem(`${s}.mute`), STORE), '0', 'one tap unmutes, saved');
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'true', 'sound on: Sound is pressed');
  await page.locator('#muteBtn').click();
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'false', 'muted again');
  assert.ok(await page.locator('#installHelp').isHidden());
  await page.locator('#installBtn').click(); // no install prompt in a test browser: the help shows instead
  assert.ok(await page.locator('#installHelp').isVisible(), 'the install help shows when the browser cannot prompt');
  await page.locator('#heroMascot').click();
  assert.ok((await page.locator('#bubble').innerText()).trim().length > 0, 'a tap on the mascot gets a line');
});

await test('What\'s new: a player from before it gets a dot and the mascot names the version; once seen, the dot goes', { setup: { lang: 'es', tubs: [] } }, async (page) => {
  await hub(page);
  assert.equal(await page.locator('.foot .kit-dot').count(), 1, 'the footer marks the news');
  await page.waitForFunction((v) => document.getElementById('bubble')?.textContent.includes(v), VERSION, { timeout: 4000 });
  assert.match(await page.locator('#bubble').innerText(), /novedades/, 'the mascot says which version is running');
  assert.equal(await stored(page, 'lastVersion'), VERSION);
  await page.locator('.foot .ver a[href="#/news"]').click();
  await page.locator('.news li').first().waitFor();
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'seen news lose the dot');
  await page.goto(URL_);
  await page.reload();
  await page.locator('#tubs').waitFor();
  await page.waitForTimeout(800);
  assert.equal(await page.locator('.foot .kit-dot').count(), 0, 'and stay seen');
  assert.doesNotMatch(await page.locator('#bubble').innerText(), new RegExp(VERSION.replace(/\./g, '\\.')), 'the version is named once');
});

// ---------- secrets (kit/secrets.js) and the costume (kit/season.js) ----------
const SECRET = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8')).secret.es;
await test('secrets: five taps make him dance with a secret line, the party by long press and Konami, never while busy; dressed for the season', {}, async (page) => {
  await page.goto(`${URL_}?season=christmas`);
  await page.locator('#tubs').waitFor();
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 4000 });
  assert.equal(await page.locator('#heroMascot svg .kit-costume-christmas').count(), 1, 'the Santa hat is on, inside his head');
  assert.equal(await page.locator('#heroMascot svg .hl-head .kit-costume-christmas').count(), 1);
  const taps = async (n) => { for (let i = 0; i < n; i++) await page.locator('#heroMascot').click(); };
  await taps(4);
  assert.ok(!(await page.locator('#heroMascot.dance').count()), 'four taps: only his hellos');
  assert.ok((await page.locator('#bubble').innerText()).trim().length > 0, 'each tap still gets a line');
  await taps(1);
  await page.locator('#heroMascot.dance').waitFor({ timeout: 1000 });
  await page.waitForFunction((lines) => lines.includes(document.getElementById('bubble').textContent), SECRET, { timeout: 2000 });
  assert.equal(await page.locator('#heroMascot svg .kit-costume-christmas').count(), 1, 'redrawn for the dance, still in costume');
  await page.locator('#heroMascot.dance').waitFor({ state: 'detached', timeout: 3000 });
  // Busy (a tub half filled, say): no secret, no party.
  await page.evaluate(() => HL.busy(true, 'test'));
  await taps(5);
  await page.waitForTimeout(300);
  assert.ok(!(await page.locator('#heroMascot.dance').count()), 'no secret while busy');
  await page.keyboard.press('ArrowUp'); for (const k of ['ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  await page.waitForTimeout(200);
  assert.equal(await page.locator('.kit-party').count(), 0, 'no party while busy');
  await page.evaluate(() => HL.busy(false, 'test'));
  // A long press on the version (a phone), then the Konami code (a keyboard).
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); // the footer, above the bottom nav
  const box = await page.locator('.kit-ver-name').boundingBox();
  await page.mouse.move(box.x + 10, box.y + 5); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up();
  await page.locator('.kit-party img').first().waitFor({ state: 'attached', timeout: 1000 });
  assert.equal(await page.locator('.kit-party').evaluate((e) => getComputedStyle(e).pointerEvents), 'none', 'the party never takes a tap');
  assert.match(await page.locator('.kit-party img').first().getAttribute('src'), /kit-costume-christmas/, 'he rains down in his Santa hat');
  await page.locator('.tub').first().click(); // the app still works under the party
  await page.locator('.fridge').waitFor();
  await page.locator('.kit-party').waitFor({ state: 'detached', timeout: 8000 });
  await page.goto(URL_);
  await page.locator('#tubs').waitFor();
  await page.keyboard.press('ArrowUp'); for (const k of ['ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) await page.keyboard.press(k);
  await page.locator('.kit-party img').first().waitFor({ state: 'attached', timeout: 1000 });
});
await test('mascot: the tasting spoon stays in his hand while it sways', {}, async (page) => {
  await page.goto(`${URL_}?season=none`);
  await page.locator('#heroMascot .hl-spoon').waitFor();
  const grips = await page.evaluate(async () => {
    const poses = ['idle', 'cheer', 'mix'];
    const boxes = poses.map((pose) => Object.assign(document.createElement('div'), { className: 'mascot', innerHTML: Heladero.svg(pose) }));
    for (const b of boxes) { b.style.width = '150px'; document.getElementById('view').prepend(b); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const out = boxes.map((box, i) => {
      const spoon = box.querySelector('.hl-spoon');
      const [sway] = spoon.getAnimations();
      if (!sway) throw new Error('the spoon does not sway');
      sway.pause();
      const grip = new DOMPoint(0, 0).matrixTransform(spoon.parentElement.getScreenCTM());
      const distances = [0, 650, 1300, 1950].map((time) => {
        sway.currentTime = time;
        const handle = new DOMPoint(0, 0).matrixTransform(spoon.getScreenCTM());
        return Math.hypot(grip.x - handle.x, grip.y - handle.y);
      });
      return { pose: poses[i], distance: Math.max(...distances) };
    });
    boxes.forEach((b) => b.remove());
    return out;
  });
  for (const { pose, distance } of grips) assert.ok(distance < 1, `${pose}: spoon moved ${distance.toFixed(2)}px from the grip`);
});
await test('costumes: none with ?season=none; reduced motion: a still party', { motion: 'reduce' }, async (page) => {
  await page.goto(`${URL_}?season=none`);
  await page.locator('#tubs').waitFor();
  await page.waitForTimeout(300);
  assert.equal(await page.locator('.kit-costume').count(), 0);
  await page.evaluate(() => Kit.secrets.party());
  await page.locator('.kit-party-calm').waitFor({ state: 'attached' });
});

// ---------- backup and restore (kit/backup.js, in Settings) ----------
// Realistic data: tubs in every state, a history of ratings, own recipes and ingredients, settings, language, mute, badges.
const fullSeed = () => {
  const log = Array.from({ length: 12 }, (_, i) => ({ at: new Date(Date.UTC(2026, 10, 14 + i, 20)).toISOString(), mix: MIX, extras: i % 3 ? [] : [{ ing: 'cacahuetes', amount: 15 }], filledAt: Date.UTC(2026, 10, 12 + i), macros: { kcal: 210 + i, protein: 31, carbs: 22, fat: 4 }, texture: 1 + (i % 5), taste: 5 - (i % 5), respin: i % 2 === 0, note: i === 3 ? 'Cremoso, con «RE-SPIN»' : '' }));
  return {
    tubs: tubsSeed(), log, recipes: [{ n: 3, name: 'Mi cacao', mix: [...MIX, { ing: 'cacao-puro', amount: 8 }] }], recipeSeq: 3,
    pantry: { 'u-mango': { n: 15, name: { es: 'Mango' }, emoji: '🥭', shelf: 'fruit', unit: 'g', per100: { kcal: 60, protein: 0.8, carbs: 15, fat: 0.4 }, default: 60, step: 10, confirmed: true, source: 'label' }, platano: { per100: { kcal: 90, protein: 1.1, carbs: 21, fat: 0.3 }, confirmed: true } },
    ingSeq: 15, settings: { tubs: 8, freezeHours: 20 }, lastFlavour: { 'only-whey': 'chocolate' }, lang: 'ca', badges: ['first', 'ten'], newsSeen: 4, lastVersion: VERSION,
  };
};
const dump = (page) => page.evaluate((s) => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith(`${s}.`) && k !== `${s}.backupAt`).sort().map((k) => [k, localStorage.getItem(k)])), STORE);
const noShare = (page) => page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { value: undefined }); }); // a download, not the share sheet
async function importFile(page, file) {
  await page.goto(`${URL_}#/settings`);
  await page.locator('.kit-bk-import input[type=file]').setInputFiles(file);
}
await test('backup: export, wipe, import: everything is back, in Settings', { setup: fullSeed }, async (page) => {
  await noShare(page);
  await hub(page);
  const before = await dump(page);
  assert.ok(Object.keys(before).length >= 13, 'the seed is in');
  await page.goto(`${URL_}#/settings`);
  await page.locator('#backupBox .kit-bk-export').waitFor();
  assert.match(await page.locator('#backupBox').innerText(), /Encara no has fet cap còpia/, 'in the app\'s own words (Catalan here)');
  const dl = page.waitForEvent('download');
  await page.locator('#backupBox .kit-bk-export').click();
  const download = await dl;
  assert.match(download.suggestedFilename(), /^heladero-loco-\d{4}-\d{2}-\d{2}\.json$/);
  const file = JSON.parse(readFileSync(await download.path(), 'utf8'));
  assert.equal(file.app, ID);
  assert.equal(file.prefix, STORE);
  assert.deepEqual(Object.keys(file.data).sort(), ['badges', 'ingSeq', 'lang', 'lastFlavour', 'log', 'mute', 'pantry', 'recipeSeq', 'recipes', 'settings', 'tubs'], 'every key that matters, nothing of the app\'s own bookkeeping');
  await page.locator('#backupBox .kit-bk-last').filter({ hasText: /Última còpia/ }).waitFor();
  // Wipe the phone, then bring the file back.
  await page.evaluate((s) => { for (const k of Object.keys(localStorage)) if (k.startsWith(`${s}.`)) localStorage.removeItem(k); }, STORE);
  await page.reload();
  await importFile(page, await download.path());
  await page.locator('.kit-bk-confirm').waitFor();
  const ask = await page.locator('.kit-bk-confirm').innerText();
  assert.match(ask, /12 (valoraciones|ratings|valoracions)/, `the file says what it holds: ${ask}`);
  assert.match(ask, /3 (tarrinas|tubs|terrines)/);
  const loaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await loaded;
  await page.locator('.title').waitFor();
  const after = await dump(page);
  for (const k of Object.keys(file.data)) assert.equal(after[`${STORE}.${k}`], before[`${STORE}.${k}`], `${k} is back, byte for byte`);
  await page.goto(URL_);
  await page.locator('#tubs').waitFor();
  assert.match(await page.locator('.counts').innerText(), /Congelant: 1 · A punt: 1/, 'the freezer is back, in Catalan');
  await page.goto(`${URL_}#/history`);
  await page.locator('.title').waitFor();
  assert.match(await page.locator('#view').innerText(), /Cremoso, con «RE-SPIN»|12/, 'the history is back');
});
await test('backup: a file from before 0.9.0 still imports; another app\'s file is refused', {}, async (page) => {
  await hub(page);
  const old = { app: ID, version: '0.8.0', at: '2026-11-30T19:00:00.000Z', data: { tubs: tubsSeed(), log: fullSeed().log.slice(0, 5), recipes: [], recipeSeq: 2, pantry: {}, ingSeq: 14, settings: { tubs: 7, freezeHours: 24 }, lastFlavour: {}, lang: 'es', badges: ['first'] } };
  await importFile(page, { name: 'heladero-loco-2026-11-30.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(old)) });
  await page.locator('.kit-bk-confirm').waitFor();
  assert.match(await page.locator('.kit-bk-confirm').innerText(), /5 valoraciones[\s\S]*0\.8\.0|0\.8\.0[\s\S]*5 valoraciones/, 'the old file is read and described');
  const loaded = page.waitForEvent('load');
  await page.locator('.kit-bk-yes').click();
  await loaded;
  assert.equal((await stored(page, 'log')).length, 5, 'its ratings are in');
  assert.deepEqual(await stored(page, 'badges'), ['first']);
  const other = { rvlabs: 'backup', app: 'padel-score', kit: '1.0.0', version: '1.2.0', date: '2026-12-01T10:00:00.000Z', prefix: 'padel-score', data: { matches: [] } };
  await importFile(page, { name: 'padel-score.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(other)) });
  await page.locator('.kit-bk-msg:not([hidden])').waitFor();
  assert.match(await page.locator('.kit-bk-msg').innerText(), /padel-score/, 'says whose file it is');
  assert.equal((await stored(page, 'log')).length, 5, 'nothing changed');
});

// ---------- updates and offline (a real service worker) ----------
// A new release: sw.js changes, the app comes back to the screen, the new worker takes over (controllerchange).
// With { reload: true } it waits for the page to reload instead.
async function newRelease(page, n, { reload = false } = {}) {
  release = n;
  const loaded = reload && page.waitForEvent('load', { timeout: 8000 });
  await page.evaluate(() => {
    window.__took = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { window.__took = true; }, { once: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  if (loaded) { await loaded; return; }
  await page.waitForFunction(() => window.__took, null, { timeout: 8000 });
  await page.waitForTimeout(400);
}
const mark = (page) => page.evaluate(() => { window.__same = 1; }); // gone after a reload
const same = (page) => page.evaluate(() => window.__same === 1);
await test('updates: none on first install, wait while filling a tub, rating one or typing in a form, then reload once, nothing lost, offline', { sw: true }, async (page, ctx) => {
  release = 0;
  await hub(page);
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
  await mark(page);
  await page.waitForTimeout(400);
  assert.ok(await same(page), 'the first install does not reload the page');
  assert.deepEqual(await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))), [`${ID}-${VERSION}`], 'the cache is named after the version');

  // Filling a tub: the update waits, and the reload comes once the tub is in the freezer.
  await page.locator('.tub').first().click();
  await page.locator('.fridge').waitFor();
  await page.locator('[data-act=ing-add]').first().click();
  await newRelease(page, 1); // the first install was skipped, this one in the same session counts
  assert.ok(await same(page), 'no reload while filling a tub');
  assert.equal(await page.locator('.bench ~ .mix li, ul.mix li').count(), 1, 'the mix is still on the bench');
  let reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('[data-act=build-freeze]').click();
  await reloaded;
  await page.locator('#tubs').waitFor();
  assert.ok(!(await same(page)), 'reloaded once the tub was in the freezer');
  assert.equal((await stored(page, 'tubs'))[0].state, 'frozen', 'the frozen tub is saved');
  assert.deepEqual(await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))), [`${ID}-${VERSION}-r1`], 'the new version runs, the old cache is gone');

  // Rating a tub: a note typed and a score picked wait through an update, even away from the screen, until saved.
  await page.evaluate(([s, mix]) => { const k = `${s}.tubs`, l = JSON.parse(localStorage.getItem(k)); l[1] = { state: 'spun', mix, extras: [], filledAt: Date.now() - 864e5, spunAt: Date.now() }; localStorage.setItem(k, JSON.stringify(l)); }, [STORE, MIX]);
  await page.goto(`${URL_}#/rate/2`);
  await page.locator('.rate').waitFor();
  await mark(page);
  await page.locator('[data-act=rate-set][data-key=texture][data-v="4"]').click();
  await page.locator('#rateNote').fill('Cremoso');
  await newRelease(page, 2);
  assert.ok(await same(page), 'no reload while rating');
  await page.locator('.nav a[href="#/history"]').click(); // away and back: the draft is still there
  await page.waitForTimeout(300);
  assert.ok(await same(page), 'no reload with a rating half done, even on another screen');
  await page.goto(`${URL_}#/rate/2`);
  assert.equal(await page.locator('#rateNote').inputValue(), 'Cremoso', 'the note is kept');
  await page.locator('[data-act=rate-set][data-key=taste][data-v="5"]').click();
  await page.locator('[data-act=rate-save]').click();
  await page.locator('.reward').waitFor(); // the first rating earns a badge: the card holds the update too
  await page.waitForTimeout(300);
  assert.ok(await same(page), 'no reload over the reward card');
  reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('.reward').click();
  await reloaded;
  await page.locator('.title').first().waitFor();
  assert.ok(!(await same(page)), 'reloaded once the rating was saved and the card closed');
  const log = await stored(page, 'log');
  assert.equal(log.length, 1);
  assert.equal(log[0].note, 'Cremoso', 'the rating is saved with its note');

  // A form with something typed in it: the update waits until the player leaves it.
  await page.goto(`${URL_}#/pantry/new`);
  await page.locator('#ingForm').waitFor();
  await mark(page);
  await newRelease(page, 3, { reload: true }); // an untouched form is no reason to wait
  assert.ok(!(await same(page)), 'reloaded on an untouched form');
  await page.locator('#ingForm').waitFor();
  await mark(page);
  await page.locator('#f-name').fill('Mango');
  await newRelease(page, 4);
  assert.ok(await same(page), 'no reload while a form has something typed in it');
  reloaded = page.waitForEvent('load', { timeout: 5000 });
  await page.locator('.back').click();
  await reloaded;
  await page.locator('.title').waitFor();
  assert.match(page.url(), /#\/pantry$/, 'the reload keeps the screen the player went to');

  release = 0;
  await page.goto(URL_);
  await ctx.setOffline(true);
  await page.reload();
  await page.locator('#tubs .tub').first().waitFor();
  await page.goto(`${URL_}#/recipes`);
  await page.locator('.title').waitFor();
  await page.goto(`${URL_}#/build/3`);
  assert.ok(await page.locator('.fridge [data-act=ing-add]').count() > 0, 'offline, the app and its data load from the cache');
  await ctx.setOffline(false);
});

// ---------- kit 1.3: his jingle and the moment sounds (kit/sound.js through sound.js) ----------
// Counts the oscillators Web Audio is asked for, what the phone is asked to vibrate (Linux Chrome has none: a stub records it),
// the kit sounds by name, and when the voice is asked to speak.
const audioProbe = () => {
  window.__osc = 0; window.__vib = []; window.__plays = []; window.__said = [];
  const A = window.AudioContext;
  if (A) { const make = A.prototype.createOscillator; A.prototype.createOscillator = function () { window.__osc++; return make.call(this); }; }
  Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value(p) { window.__vib.push(p); return true; } });
  addEventListener('DOMContentLoaded', () => {
    const k = window.Kit;
    const play = k.sound.play;
    k.sound.play = (n, o) => { const ms = play(n, o); window.__plays.push([n, ms, performance.now()]); return ms; };
    k.speech.say = async (text) => { window.__said.push([text, performance.now()]); };
  });
};
const probe = (page) => page.evaluate(() => ({ osc: window.__osc, vib: window.__vib.length, last: window.__vib[window.__vib.length - 1] || null,
  plays: window.__plays.filter(([, ms]) => ms > 0).map(([n]) => n), said: window.__said.length }));
await test('sound: nothing before the first tap; a tap on him plays his jingle, vibrates, then he speaks; ordinary taps stay silent', { setup: { mute: false } }, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page);
  assert.equal(await page.evaluate(() => Kit.sound.play('success')), 0, 'no sound before a gesture');
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null, plays: [], said: 0 });
  await page.locator('#heroMascot').click();
  await page.waitForFunction(() => window.__osc > 0, null, { timeout: 2000 });
  const after = await probe(page);
  assert.deepEqual(after.plays, ['jingle'], 'his jingle');
  assert.ok(after.osc >= 9, `the jingle scheduled its notes (${after.osc} oscillators)`);
  assert.ok(Array.isArray(after.last) && after.last.length >= 5 && after.last.every((x) => x > 0), `vibrated with a pattern (${JSON.stringify(after.last)})`);
  assert.ok(await page.evaluate(() => Kit.sound.unlocked && Kit.sound.context === window.Kit.sound.context && Kit.sound.context.state === 'running'), 'the tap started the AudioContext');
  assert.equal(after.said, 0, 'the line waits for the jingle');
  await page.waitForFunction(() => window.__said.length === 1, null, { timeout: 4000 });
  const gap = await page.evaluate(() => window.__said[0][1] - window.__plays[0][2]);
  const ms = await page.evaluate(() => window.__plays[0][1]);
  assert.ok(gap >= ms, `jingle first, then the line (${Math.round(gap)} ms after, the jingle lasts ${ms} ms)`);
  // Ordinary taps: a tub, an ingredient, a stepper, a language, a tab.
  const before = (await probe(page)).osc;
  await page.locator('.tub.st-empty').first().click();
  await page.locator('.fridge').waitFor();
  await page.locator('[data-act=ing-add][data-ing=platano]').click();
  await page.locator('[data-act=ing-step][data-ing=platano][data-dir="1"]').click();
  await page.locator('.langs [data-lang=en]').click();
  await page.locator('.nav a[href="#/recipes"]').click();
  assert.equal((await probe(page)).osc, before, 'ordinary taps make no sound');
});
await test('sound: right on the fill line plays his jingle, too much mix the error, a rated tub the win; each before its line', { setup: () => ({ mute: false, tubs: tubsSeed() }) }, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page);
  await page.locator('.langs [data-lang=es]').click(); // the first gesture
  await page.evaluate(() => HL.startBuild([{ ing: 'bebida-soja', amount: 330 }]));
  await page.locator('.fridge').waitFor();
  const plus = page.locator('[data-act=ing-step][data-ing=bebida-soja][data-dir="1"]');
  for (let i = 0; i < 4; i++) await plus.click(); // 370 ml: on the fill line (368 to 400)
  assert.deepEqual((await probe(page)).plays, ['jingle'], 'the fill line is a win: his jingle');
  await page.waitForFunction(() => window.__said.length >= 1, null, { timeout: 4000 });
  for (let i = 0; i < 4; i++) await plus.click(); // 410 ml: over it
  await page.waitForFunction(() => window.__plays.some(([n]) => n === 'error'), null, { timeout: 2000 });
  assert.deepEqual((await probe(page)).plays.slice(-1), ['error'], 'too much mix: the error');
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.rate').waitFor();
  await page.locator('[data-act=rate-set][data-key=texture][data-v="4"]').click();
  await page.locator('[data-act=rate-set][data-key=taste][data-v="5"]').click();
  assert.deepEqual((await probe(page)).plays.slice(-1), ['error'], 'the rating cones are ordinary taps');
  await page.locator('[data-act=rate-save]').click();
  await page.locator('.just-rated').waitFor();
  const p = await probe(page);
  assert.deepEqual(p.plays.slice(-1), ['win'], 'a tub finished and rated: the win, which ends on his jingle');
  // His rating line comes only after the win is over (a line from an earlier screen may still land during it).
  const RATE = JSON.parse(readFileSync(join(ROOT, 'data/lines.json'), 'utf8'));
  const pool = ['record', 'rateTop', 'rateMid', 'rateLow'].flatMap((k) => RATE[k].es);
  await page.waitForFunction((pool) => window.__said.some(([x]) => pool.includes(x)), pool, { timeout: 8000 });
  const r = await page.evaluate((pool) => { const w = window.__plays.findLast(([n]) => n === 'win'); const s = window.__said.find(([x]) => pool.includes(x)); return { at: s[1] - w[2], ms: w[1] }; }, pool);
  assert.ok(r.at >= r.ms, `the win first, then his line (${Math.round(r.at)} ms after, the win lasts ${r.ms} ms)`);
});
await test('sound: muted means no sound, no vibration and no voice; the party still goes', {}, async (page) => {
  await page.addInitScript(audioProbe);
  await hub(page);
  for (let i = 0; i < 5; i++) await page.locator('#heroMascot').click({ delay: 10 });
  await page.waitForTimeout(300);
  assert.ok(await page.locator('#heroMascot.dance').count() === 1, 'five quick taps: his dance');
  assert.deepEqual(await probe(page), { osc: 0, vib: 0, last: null, plays: [], said: 0 }, 'muted: silent and still');
  await page.locator('#muteBtn').click(); // sound on
  await page.waitForFunction(() => window.__plays.some(([n, ms]) => n === 'notice' && ms > 0), null, { timeout: 2000 });
  await page.locator('#muteBtn').click(); // off again: cut
  assert.equal(await page.evaluate(() => Kit.sound.left()), 0, 'muting cuts what plays');
});
await test('sound: no Web Audio at all is a silent no-op, never an error', {}, async (page) => {
  await page.addInitScript(() => { delete window.AudioContext; delete window.webkitAudioContext; });
  await hub(page);
  await page.locator('#muteBtn').click();
  await page.locator('#heroMascot').click();
  assert.equal(await page.evaluate(() => window.Sound.play('win')), 0);
  assert.equal(await page.evaluate(() => window.Sound.play('frost')), 0);
});

// ---------- kit 1.3: the share card (kit/share.js): a tub and its recipe ----------
const readCard = (page, opts) => page.evaluate(async (o) => {
  const c = await Kit.share.card(HL.shareCard(o));
  const head = new Uint8Array(await c.blob.slice(0, 8).arrayBuffer());
  const bmp = await createImageBitmap(c.blob);
  const cv = Object.assign(document.createElement('canvas'), { width: bmp.width, height: bmp.height });
  const g = cv.getContext('2d'); g.drawImage(bmp, 0, 0);
  const px = (x, y) => Array.from(g.getImageData(x, y, 1, 1).data.slice(0, 3)).join();
  const colours = new Set();
  for (let y = 5; y < bmp.height; y += 37) for (let x = 5; x < bmp.width; x += 37) colours.add(px(x, y));
  let inked = 0, total = 0;
  const m = c.layout.mascot;
  if (m) { const bg = px(3, Math.round(m.y + m.h / 2)); for (let y = m.y; y < m.y + m.h; y += 9) for (let x = m.x; x < m.x + m.w; x += 9) { total++; if (px(x, y) !== bg) inked++; } }
  const gm = c.canvas.getContext('2d'), out = [];
  for (const b of c.layout.blocks) for (const l of b.lines) {
    gm.font = `${b.weight} ${b.size.toFixed(1)}px ${getComputedStyle(document.body).fontFamily}`;
    const w = gm.measureText(l.text).width;
    if (w > c.layout.inner + 1 || l.y + b.size / 2 > c.layout.band.y) out.push(`${b.kind} «${l.text}» ${Math.round(w)} > ${c.layout.inner}`);
  }
  return { png: Array.from(head).join() === '137,80,78,71,13,10,26,10', w: bmp.width, h: bmp.height, colours: colours.size,
    mascot: m ? inked / total : 0, cut: out, fits: c.layout.fits, text: c.text, name: c.name, words: c.layout.blocks.flatMap((b) => b.lines.map((l) => l.text)).join(' ') };
}, opts);
// The longest realistic tub: two proteins with flavours, the base, fruit, a stabiliser, cocoa, salt and three extras.
const BIG = { mix: [{ ing: 'bebida-soja', amount: 280 }, { ing: 'total-protein-zero', amount: 45, flavour: 'mowgly-white' }, { ing: 'only-whey-zero', amount: 45, flavour: 'capuccino-vanilla' },
  { ing: 'platano', amount: 50 }, { ing: 'maizena-potax', amount: 4 }, { ing: 'cacao-puro', amount: 5 }, { ing: 'sal', amount: 0.5 }],
  extras: [{ ing: 'crema-pistacho', amount: 15 }, { ing: 'avellanas', amount: 10 }, { ing: 'crema-cacahuete', amount: 15 }] };
await test('share: the card is a PNG of 1080×1350, not blank, with him, the name, the rating, the ingredients and the macros', {}, async (page) => {
  await hub(page);
  const r = await readCard(page, { mix: MIX, extras: [], texture: 4, taste: 5, respin: true });
  assert.ok(r.png, 'a PNG');
  assert.deepEqual([r.w, r.h], [1080, 1350]);
  assert.ok(r.colours >= 6, `not blank (${r.colours} colours)`);
  assert.ok(r.mascot > 0.15, `he is drawn (${Math.round(r.mascot * 100)} % of his box)`);
  assert.deepEqual(r.cut, [], 'nothing cut');
  for (const w of ['4,5/5', 'Textura 4 · Sabor 5', 'Bebida', '250 ml', 'Por tarrina:', 'kcal', 'RE-SPIN']) assert.ok(r.words.includes(w), `«${w}» is on it: ${r.words}`);
  assert.match(r.text, /4,5\/5[\s\S]*Hazte la tuya en Heladero Loco: https:\/\/grojasv\.github\.io\/heladero-loco\/$/);
  assert.equal(r.name, 'heladero-loco-share.png');
  const f = await readCard(page, { mix: MIX, state: 'frozen' });
  assert.ok(/\d+ g/.test(f.words) && f.words.includes('de proteína por tarrina') && f.words.includes('En el congelador'), `a tub not tasted yet shows its protein: ${f.words}`);
});
for (const dark of [false, true]) for (const lang of ['es', 'ca', 'en']) await test(`share: the longest tub still fits (${lang}), with today's costume`, { dark, setup: { lang } }, async (page) => {
  await hub(page, `${URL_}?season=christmas`);
  const r = await readCard(page, { ...BIG, texture: 3, taste: 4, respin: true });
  assert.ok(r.fits, 'it fits');
  assert.deepEqual(r.cut, []);
  assert.ok(r.mascot > 0.1, 'he is still there');
  assert.ok(/\+3 (más|més|more)/.test(r.words) && /Extr/.test(r.words), `the rest is counted: ${r.words}`);
});
await test('share: with no navigator.share (GitHub\'s Linux Chrome) Save downloads the image and copies the text; after a rating too', { setup: () => ({ tubs: tubsSeed() }) }, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page);
  await page.locator('.langs [data-lang=en]').click();
  await page.goto(`${URL_}#/tub/2`);
  await page.locator('.share-btn').click();
  await page.locator('.kit-sh-img').waitFor();
  assert.equal(await page.locator('.kit-sh-share').count(), 0, 'no Share button where the browser cannot share');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  assert.equal(dl.suggestedFilename(), 'heladero-loco-share.png');
  const buf = readFileSync(await dl.path());
  assert.deepEqual([buf.readUInt32BE(16), buf.readUInt32BE(20)], [1080, 1350], 'the downloaded PNG');
  await page.locator('.kit-sh-msg:not([hidden])').waitFor();
  const copied = await page.evaluate(() => window.__copied);
  assert.equal(copied.length, 1);
  assert.match(copied[0], /of protein per tub[\s\S]*Per tub: \d+\skcal[\s\S]*Make your own on Heladero Loco: https:\/\/grojasv\.github\.io\/heladero-loco\/$/);
  // After a rating, the history opens on that tub with its Share button.
  await page.keyboard.press('Escape');
  await page.locator('dialog.kit-sheet').waitFor({ state: 'detached' });
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.rate').waitFor();
  await page.locator('[data-act=rate-set][data-key=texture][data-v="2"]').click();
  await page.locator('[data-act=rate-set][data-key=taste][data-v="3"]').click();
  await page.locator('[data-act=rate-save]').click();
  await page.locator('.reward').click(); // the first rating's badge
  await page.locator('.just-rated .share-btn').click();
  await page.locator('.kit-sh-img').waitFor();
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  assert.equal(dl2.suggestedFilename(), 'heladero-loco-share.png');
  await page.waitForFunction(() => window.__copied.length === 2);
  assert.match(await page.evaluate(() => window.__copied[1]), /2\.5\/5 Texture\u00a02 · Taste\u00a03/);
  await page.keyboard.press('Escape');
  await page.goto(`${URL_}#/recipes`);
  await page.goto(`${URL_}#/history`);
  await page.locator('.title').waitFor();
  assert.equal(await page.locator('.just-rated').count(), 0, 'only right after the rating');
});
await test('share: where the phone can share files, Share sends the PNG through navigator.share', { setup: () => ({ tubs: tubsSeed() }) }, async (page) => {
  await page.addInitScript(() => {
    window.__shared = [];
    Object.defineProperty(Navigator.prototype, 'canShare', { configurable: true, value: (d) => !!(d && d.files && d.files.length) });
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value: async (d) => { window.__shared.push({ files: (d.files || []).map((f) => [f.name, f.type, f.size]), text: d.text }); } });
  });
  await hub(page);
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.share-btn').click();
  await page.locator('.kit-sh-share:not([disabled])').click();
  await page.waitForFunction(() => window.__shared.length === 1, null, { timeout: 3000 });
  const [s] = await page.evaluate(() => window.__shared);
  assert.deepEqual(s.files.map((f) => f.slice(0, 2)), [['heladero-loco-share.png', 'image/png']]);
  assert.ok(s.files[0][2] > 20000, 'a real image');
  assert.match(s.text, /Recién salida de la Ninja/);
});
await test('share: every rated tub in the diary has its Share button and a labelled delete, not only the one just rated', { setup: fullSeed }, async (page) => {
  await page.addInitScript(() => {
    delete Navigator.prototype.share; delete Navigator.prototype.canShare;
    window.__copied = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s) => { window.__copied.push(s); } } });
  });
  await hub(page);
  await page.goto(`${URL_}#/history`);
  await page.locator('.diary [data-act=log-share]').first().waitFor();
  assert.equal(await page.locator('.just-rated').count(), 0, 'no tub was just rated');
  assert.equal(await page.locator('.diary [data-act=log-share]').count(), 12, 'one Share per diary entry');
  const labels = await page.locator('.diary:not(.insight) li').nth(3).locator('button').evaluateAll((bs) => bs.map((b) => [b.getAttribute('aria-label'), Math.round(b.getBoundingClientRect().width), Math.round(b.getBoundingClientRect().height)]));
  assert.deepEqual(labels.map((l) => l[0]), ['Comparteix', 'Esborra la valoració'], 'said in the app\'s language (Catalan here)');
  for (const [name, w, h] of labels) assert.ok(w >= 44 && h >= 44, `${name} is a full-size tap (${w}×${h})`);
  // The fourth entry (index 3: texture 4, taste 2, the note) goes on the card, not the newest one.
  await page.locator('.diary:not(.insight) li').nth(3).locator('[data-act=log-share]').click();
  await page.locator('.kit-sh-img').waitFor();
  await Promise.all([page.waitForEvent('download'), page.locator('.kit-sh-save').click()]);
  await page.waitForFunction(() => window.__copied.length === 1);
  assert.match(await page.evaluate(() => window.__copied[0]), /3\/5 Textura\u00a04 · Gust\u00a02/);
});
await test('share: a number never leaves its unit on the card (non-breaking spaces); amounts use a decimal comma in ES and CA', {}, async (page) => {
  await hub(page);
  const card = await page.evaluate((big) => HL.shareCard({ ...big, texture: 3, taste: 4 }), { mix: [...MIX, { ing: 'goma-xantana', amount: 0.75 }], extras: [] });
  const text = [card.value, card.label, ...card.lines].join('\n');
  assert.ok(text.includes('250\u00a0ml') && text.includes('0,75\u00a0g') && /\d+\u00a0kcal · P\u00a0\d+\u00a0g/.test(text), `quantity and unit held together: ${JSON.stringify(text)}`);
  assert.ok(!/\d [a-z]/i.test(text) && !/\b[PHG] \d/.test(text), `no plain space between a number and its unit: ${JSON.stringify(text)}`);
  const frozen = await page.evaluate((mix) => HL.shareCard({ mix, state: 'frozen' }).value, MIX);
  assert.match(frozen, /^\d+\u00a0g$/);
  await page.locator('.langs [data-lang=en]').click();
  assert.equal(await page.evaluate(() => HL.amountText({ ing: 'goma-xantana', amount: 0.75 })), '0.75 g');
});
// A score has a decimal comma in Spanish and Catalan and a point in English, wherever it shows; the log keeps plain numbers.
const SCORE_LOG = [
  { at: '2026-12-01T20:00:00.000Z', mix: MIX, extras: [], filledAt: Date.UTC(2026, 10, 29), macros: { kcal: 210, protein: 31, carbs: 22, fat: 4 }, texture: 2, taste: 3, respin: false, note: '' },
  { at: '2026-11-30T20:00:00.000Z', mix: MIX, extras: [], filledAt: Date.UTC(2026, 10, 28), macros: { kcal: 210, protein: 31, carbs: 22, fat: 4 }, texture: 3, taste: 3, respin: false, note: '' },
];
for (const [lang, sep] of [['es', ','], ['ca', ','], ['en', '.']]) await test(`scores: "2${sep}5/5" in ${lang}, on the ranking, the insights, the loaders and the share card; the log unchanged`, { setup: { lang, log: SCORE_LOG } }, async (page) => {
  await hub(page);
  await page.goto(`${URL_}#/history`);
  await page.locator('.rank .score').first().waitFor();
  const d = (s) => s.replace('.', sep);
  assert.equal((await page.locator('.rank .score').first().innerText()).replace(/\s/g, ''), d('2.8/5'), 'the ranking: the average of 2.5 and 3');
  assert.ok((await page.locator('.rank .rank-sub').first().innerText()).includes(` ${d('2.5')} · `), 'texture on the ranking');
  assert.equal(await page.locator('.insight .score').first().innerText(), d('2.8'), 'the insights');
  const other = sep === ',' ? '.' : ',';
  assert.ok(!(await page.locator('.rank, .insight').allInnerTexts()).join(' ').match(new RegExp(`\\d\\${other}\\d`)), `no "${other}" in a score`);
  const card = await page.evaluate(() => HL.shareCard({ mix: [{ ing: 'bebida-soja', amount: 250 }], texture: 2, taste: 3 }).value);
  assert.equal(card, d('2.5/5'), 'the share card');
  assert.equal(await page.evaluate(() => HL.shareCard({ mix: [{ ing: 'bebida-soja', amount: 250 }], texture: 4, taste: 4 }).value), '4/5', 'a whole score stays whole');
  const loader = await page.evaluate(() => HL.loaders.flatMap((f) => f()).find((x) => x.label.startsWith('🏆')).label);
  assert.ok(loader.endsWith(`(${d('2.8')})`), `the builder's loader: ${loader}`);
  const log = await stored(page, 'log');
  assert.deepEqual(log.map((e) => [e.texture, e.taste]), [[2, 3], [3, 3]], 'the stored ratings are plain numbers, untouched');
});
// The header's Sound and language buttons take a tap about 44 px wide and tall, measured the way a finger finds them
// (from the middle outwards, as the skeleton's audit does), without pushing the name onto two lines at 360 px.
await test('tap: the Sound and language buttons take a tap of about 44 px', { width: 360, height: 640 }, async (page) => {
  await hub(page);
  const sizes = await page.evaluate(() => [...document.querySelectorAll('#muteBtn, .langs button')].map((b) => {
    const r = b.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const reach = (dx, dy) => { let n = 0; while (n < 40 && b.contains(document.elementFromPoint(cx + dx * (n + 1), cy + dy * (n + 1)))) n++; return n; };
    return { name: b.textContent, w: reach(-1, 0) + reach(1, 0) + 1, h: reach(0, -1) + reach(0, 1) + 1, visible: Math.round(r.height) };
  }));
  // The language switch is the kit's (1.5): CA · ES · EN, each 44 × 44 to tap.
  assert.deepEqual(sizes.slice(1).map((s) => s.name), ['CA', 'ES', 'EN'], 'the kit\'s order');
  for (const s of sizes) assert.ok(s.w >= 43 && s.h >= 43, `${s.name} takes ${s.w}×${s.h}`);
  assert.equal(sizes[0].visible, 38, 'the round Sound button still looks 38 px');
  assert.ok((await page.locator('.brand').boundingBox()).height < 45, '"Heladero Loco" still fits on one line beside them');
  await page.locator('.langs [data-lang=en]').click({ position: { x: 22, y: -1 } }); // on the pill's edge
  assert.equal(await page.evaluate(() => document.documentElement.lang), 'en', 'a tap just above EN picks English');
});
// ---------- the speech bubble (kit 1.5): the kit's .kit-bubble, its tail on his mouth whatever the line's length ----------
const ONE = '¡Vamos!', THREE = '¡Bienvenido al laboratorio! Hoy toca mezclar helados y descubrir qué sale de verdad.';
const aim = (page) => page.evaluate(() => {
  const b = document.querySelector('.hero .bubble'), r = b.getBoundingClientRect(), cs = getComputedStyle(b), s = getComputedStyle(b, '::before');
  const m = document.querySelector('.hero .hl-mouth').getBoundingClientRect(), svg = document.querySelector('.hero svg').getBoundingClientRect();
  const range = document.createRange(); range.selectNodeContents(b);
  return { kit: b.classList.contains('kit-bubble'), side: b.dataset.tail, content: s.content, x: parseFloat(s.left) + parseFloat(cs.borderLeftWidth),
    tail: r.top + parseFloat(s.top) + parseFloat(cs.borderTopWidth), mouth: m.top + m.height / 2, gap: r.left - svg.right,
    lines: new Set([...range.getClientRects()].map((q) => Math.round(q.top))).size, scroll: document.documentElement.scrollWidth - innerWidth };
});
for (const [width, height, season, text] of [[360, 640, 'none', 100], [390, 844, 'none', 100], [360, 640, 'christmas', 100], [390, 844, 'christmas', 130], [360, 640, 'none', 130]]) {
  await test(`bubble (kit 1.5): the tail is on his mouth, one line or three (${width}×${height}, ${season}, text ${text} %)`, { width, height, text, motion: 'reduce' }, async (page) => {
    await hub(page, `${URL_}?season=${season}`);
    for (const [hash, wait] of [['', '#tubs'], ['#/history', '.hero']]) {
      if (hash) { await page.goto(`${URL_}?season=${season}${hash}`); await page.locator(wait).waitFor(); }
      const tails = [];
      for (const line of [ONE, THREE]) {
        await page.evaluate((t) => { document.querySelector('.hero .bubble').textContent = t; }, line);
        const a = await aim(page), where = `${hash || 'freezer'} «${line.slice(0, 12)}»`;
        assert.ok(a.kit && a.side === 'left', `${where}: the kit's bubble, tail on the left`);
        assert.equal(a.content, '""', `${where}: the tail is drawn`);
        assert.ok(Math.abs(a.x) < 0.75, `${where}: the tail sits on the bubble's left edge (${a.x})`);
        assert.ok(Math.abs(a.tail - a.mouth) <= 8, `${where}: the tail at ${a.tail.toFixed(1)}, his mouth at ${a.mouth.toFixed(1)}`);
        assert.ok(a.gap >= 0, `${where}: the bubble clear of him (${a.gap.toFixed(1)}px)`);
        assert.equal(a.scroll, 0, `${where}: nothing sideways`);
        tails.push(a);
      }
      assert.equal(tails[0].lines, 1, `${hash || 'freezer'}: «${ONE}» takes one line`);
      assert.ok(tails[1].lines >= 3, `${hash || 'freezer'}: the long line takes three or more (${tails[1].lines})`);
      assert.ok(Math.abs(tails[0].tail - tails[1].tail) < 0.5, `${hash || 'freezer'}: the tail stays put (${tails[0].tail} → ${tails[1].tail})`);
    }
  });
}
await test('bubble (kit 1.5): a new line pops with the kit\'s pop', {}, async (page) => {
  await hub(page);
  await page.locator('#heroMascot').click();
  assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('bubble')).animationName), 'kit-bubble-pop');
});
await test('top bar (kit 1.5): the switch, Sound and "Heladero Loco" on one line at 360 px, text at 130 %', { width: 360, height: 640, text: 130 }, async (page) => {
  await hub(page);
  const r = await page.evaluate(() => { const top = document.querySelector('.top'); return { over: top.scrollWidth - top.clientWidth, brand: document.querySelector('.brand').getBoundingClientRect().height, langs: document.querySelector('.langs').getBoundingClientRect().left, brandEnd: document.querySelector('.brand span').getBoundingClientRect().right }; });
  assert.equal(r.over, 0, 'nothing pushed out of the top bar');
  assert.ok(r.brand < 45 && r.brandEnd <= r.langs, `the name on one line, clear of the switch (${JSON.stringify(r)})`);
});
await test('access: the rating cones, the steppers and the home screen speak; headings in order; RE-SPIN never breaks at its hyphen', { width: 360, height: 640, text: 130, setup: () => ({ tubs: tubsSeed(), log: fullSeed().log, lang: 'es' }) }, async (page) => {
  await hub(page);
  assert.equal(await page.locator('h1').count(), 1, 'the freezer has its heading for a screen reader');
  for (const [hash, wait] of [['#/history', '.diary'], ['#/recipes', '.recipe'], ['#/rate/3', '.rate'], ['#/spin/1', '#ninja']]) {
    await page.goto(`${URL_}${hash}`);
    await page.locator(wait).first().waitFor();
    const levels = await page.evaluate(() => [...document.querySelectorAll('#view h1, #view h2, #view h3, #view h4')].map((h) => +h.tagName[1]));
    assert.equal(levels[0], 1, `${hash}: starts with its h1`);
    levels.forEach((l, i) => i && assert.ok(l <= levels[i - 1] + 1, `${hash}: h${levels[i - 1]} then h${l}`));
  }
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.rate').waitFor();
  const cones = await page.locator('.cones').first().evaluate((g) => ({ group: g.getAttribute('aria-label'), names: [...g.querySelectorAll('.cone')].map((b) => b.getAttribute('aria-label')), small: [...g.querySelectorAll('.cone')].filter((b) => b.getBoundingClientRect().width < 36 || b.getBoundingClientRect().height < 40).length }));
  assert.deepEqual(cones, { group: 'Textura', names: ['1 de 5', '2 de 5', '3 de 5', '4 de 5', '5 de 5'], small: 0 });
  await page.locator('[data-act=rate-set][data-key=texture][data-v="4"]').click();
  assert.equal(await page.locator('[data-act=rate-set][data-key=texture][aria-pressed=true]').getAttribute('data-v'), '4');
  for (const [hash, wait] of [['#/rate/3', '.rate'], ['#/spin/1', '#ninja']]) {
    await page.goto(`${URL_}${hash}`);
    await page.locator(wait).first().waitFor();
    const broken = await page.locator('.nowrap').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1).length);
    assert.equal(broken, 0, `${hash}: RE-SPIN is on one line`);
    if (hash === '#/rate/3') assert.equal(await page.locator('.rate .check > span').count(), 1, 'the tick\'s words wrap as one sentence, not as two flex items');
  }
  for (const [hash, sel] of [['#/settings', '[data-act=set-step]'], ['#/shop', '[data-act=shop-step]']]) {
    await page.goto(`${URL_}${hash}`);
    await page.locator(sel).first().waitFor();
    const names = await page.locator(sel).evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-label') || ''));
    assert.ok(names.every((n) => /^(Menos|Más)/.test(n)), `${hash}: − and + are named: ${names}`);
  }
});
for (const [width, height, text] of [[360, 640, 100], [360, 640, 130], [390, 844, 160], [640, 360, 100]]) for (const dark of [false, true]) {
  await test('share sheet and the just-rated card fit', { width, height, dark, text, setup: () => ({ tubs: tubsSeed() }) }, async (page) => {
    await hub(page);
    await page.goto(`${URL_}#/rate/3`);
    await page.locator('.rate').waitFor();
    await page.locator('[data-act=rate-set][data-key=texture][data-v="5"]').click();
    await page.locator('[data-act=rate-set][data-key=taste][data-v="5"]').click();
    await page.locator('[data-act=rate-save]').click();
    await page.locator('.reward').click();
    await page.locator('.just-rated').waitFor();
    await fits(page, [...SHELL, '.just-rated', '.just-rated b', '.just-rated .score', '.just-rated .share-btn', '.diary:not(.insight) li', '.diary-acts .icon-btn'], 'just rated');
    await page.locator('.just-rated .share-btn').click();
    await page.locator('.kit-sh-img').waitFor();
    await page.locator('.kit-sh-img').evaluate((img) => img.decode());
    await fits(page, ['.kit-sheet', '.kit-sh-hint', '.kit-sh-img', '.kit-sh-save'], 'share sheet');
  });
}

await browser.close();
await server.close();
console.log(`test-browser: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
