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
  await fits(page, [...SHELL, '.title', '.freezer', '.big', '.actions .btn'], 'tub freezing');
  await page.goto(`${URL_}#/spin/1`);
  await page.locator('#ninja').waitFor();
  await fits(page, [...SHELL, '.title', '.machine', '.ninja-head .led', '.steps li', '[data-act=spin-done]'], 'machine');
  await page.goto(`${URL_}#/rate/3`);
  await page.locator('.rate').waitFor();
  await fits(page, [...SHELL, '.title', '.mixname', '.cones', '.cone', '#rateNote', '[data-act=rate-save]'], 'rating');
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
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'true');
  await page.locator('#muteBtn').click();
  assert.equal(await page.evaluate((s) => localStorage.getItem(`${s}.mute`), STORE), '0', 'one tap unmutes, saved');
  await page.locator('#muteBtn').click();
  assert.equal(await page.locator('#muteBtn').getAttribute('aria-pressed'), 'true');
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
await test('mascot: the ice cream cone stays in his hand while it sways, in every pose that holds one', {}, async (page) => {
  await page.goto(`${URL_}?season=none`);
  await page.locator('#heroMascot .hl-cone').waitFor();
  const where = await page.evaluate(async () => {
    const poses = ['idle', 'cheer', 'mix'];
    const boxes = poses.map((pose) => Object.assign(document.createElement('div'), { className: 'mascot', innerHTML: Heladero.svg(pose) }));
    for (const b of boxes) { b.style.width = '150px'; document.getElementById('view').prepend(b); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const out = boxes.map((b, i) => {
      const cone = b.querySelector('.hl-cone'), anims = cone.getAnimations();
      if (!anims.length) throw new Error('the cone does not sway');
      for (const a of anims) { a.pause(); a.currentTime = 1300; } // the middle of the sway
      const s = b.querySelector('svg').getBoundingClientRect(), c = cone.getBoundingClientRect();
      return { pose: poses[i], x: (c.left + c.width / 2 - s.left) / s.width, y: (c.top - s.top) / s.height };
    });
    boxes.forEach((b) => b.remove());
    return out;
  });
  // The cone stays in his raised right hand (the right side of the drawing) all through the sway: a CSS transform on the
  // group that carried its translate used to swing it to the top-left corner and back.
  for (const w of where) assert.ok(w.x > 0.65 && w.y > -0.05, `${w.pose}: the cone is at ${w.x.toFixed(2)}, ${w.y.toFixed(2)} of the mascot`);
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

await browser.close();
await server.close();
console.log(`test-browser: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
