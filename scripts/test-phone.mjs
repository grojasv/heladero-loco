// The app on emulated phones (Google Chrome through playwright-core): node scripts/test-phone.mjs (part of npm test)
//   node scripts/test-phone.mjs [--live https://grojasv.github.io/heladero-loco/]   the smoke check against the live site
// As close to a phone as a desktop Chrome gets: an iPhone (Safari iOS user agent, 390×844 and 375×667, touch, DPR 3) and an
// Android (Chrome Android user agent, 412×915, and the smallest supported screen, 360×640, touch), with the notch and home bar
// as safe-area insets. Covers:
// touch-only use of every main screen (taps only: no hover, no keyboard), the install help each platform gets, safe-area
// padding with viewport-fit=cover, standalone display mode (the installed app), the update flow and offline with a real
// service worker, a landscape turn (844×390 and the floor's 640×360), and no text cut off with the phone's text size raised
// (the browser's default font size): 130 % on every phone, 160 % from 390 wide (CONVENTIONS.md § 10 in the skeleton).
// What only a real phone can confirm is in docs/PHONE-CHECK.md. Any page error or console error fails the test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { serve, ROOT } from './serve.mjs';

let chromium;
try { ({ chromium } = await import('playwright-core')); } catch { console.error('playwright-core is missing: run `npm install` first'); process.exit(1); }

const ID = 'heladero-loco', STORE = 'heladero';
const VERSION = readFileSync(join(ROOT, 'app.js'), 'utf8').match(/const VERSION = '([^']+)'/)[1];
const KIT = readFileSync(join(ROOT, 'kit/VERSION'), 'utf8').trim();
const live = process.argv.includes('--live') ? process.argv[process.argv.indexOf('--live') + 1] : null;
let release = 0; // the update test raises this to serve a newer sw.js
const server = live ? null : await serve({ rewrite: (file, body) => (release && file === '/sw.js' ? body.toString().replace(/const CACHE = '([^']+)'/, `const CACHE = '$1-r${release}'`) : body) });
const URL_ = live || server.url;
const browser = await chromium.launch({ channel: 'chrome' });

const IOS_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const PHONES = [
  { name: 'iPhone 390×844', ios: true, ua: IOS_UA, width: 390, height: 844, dpr: 3, insets: { top: 47, bottom: 34, left: 0, right: 0 } },
  { name: 'iPhone SE 375×667', ios: true, ua: IOS_UA, width: 375, height: 667, dpr: 3, insets: { top: 20, bottom: 0, left: 0, right: 0 } },
  { name: 'Android 412×915', ios: false, ua: ANDROID_UA, width: 412, height: 915, dpr: 2.625, insets: { top: 24, bottom: 24, left: 0, right: 0 } },
  { name: 'Android 360×640', ios: false, ua: ANDROID_UA, width: 360, height: 640, dpr: 3, insets: { top: 24, bottom: 0, left: 0, right: 0 } }, // the smallest supported screen
];
const FLOOR = PHONES[3];

let passed = 0, failed = 0;
async function test(name, phone, { sw = false, dark = false, standalone = false, seed, intro = false, text = 100 } = {}, fn) {
  const ctx = await browser.newContext({
    viewport: { width: phone.width, height: phone.height }, deviceScaleFactor: phone.dpr, isMobile: true, hasTouch: true, userAgent: phone.ua,
    locale: 'es-ES', colorScheme: dark ? 'dark' : 'light', serviceWorkers: sw ? 'allow' : 'block',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)\.com/.test(m.location()?.url || '')) errors.push(m.text()); });
  page.on('dialog', (d) => d.accept());
  await page.addInitScript(([s, data, standalone, ios, intro]) => {
    if (standalone) { // the installed app: what the page sees (Chrome cannot emulate the display-mode media feature itself)
      const mm = window.matchMedia.bind(window);
      window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q));
      if (ios) Object.defineProperty(navigator, 'standalone', { value: true });
    }
    if (sessionStorage.getItem('phone.init')) return;
    sessionStorage.setItem('phone.init', '1');
    if (!intro) sessionStorage.setItem('heladero-loco.intro', '1');
    localStorage.setItem(`${s}.mute`, '1');
    for (const [k, v] of Object.entries(data || {})) localStorage.setItem(`${s}.${k}`, JSON.stringify(v));
  }, [STORE, typeof seed === 'function' ? seed() : seed, standalone, phone.ios, intro]);
  const cdp = await ctx.newCDPSession(page);
  if (text !== 100) await cdp.send('Page.setFontSizes', { fontSizes: { standard: Math.round(16 * text / 100), fixed: Math.round(13 * text / 100) } }); // the phone's text size
  const insets = await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: phone.insets }).then(() => true, () => false); // an older Chrome cannot
  try {
    await fn(page, ctx, cdp, insets);
    assert.deepEqual(errors, [], 'page errors');
    passed++;
  } catch (e) { failed++; console.error(`✗ ${name} (${phone.name}${dark ? ' dark' : ''}${text !== 100 ? ` text ${text} %` : ''})\n  ${e.message.split('\n').slice(0, 10).join('\n  ')}`); }
  await ctx.close();
}

// ---------- helpers ----------
const stored = (page, k) => page.evaluate(([s, key]) => JSON.parse(localStorage.getItem(`${s}.${key}`)), [STORE, k]);
async function hub(page, url = URL_) {
  await page.goto(url);
  await page.locator('#tubs').waitFor();
  await page.waitForFunction(() => !document.getElementById('intro'), null, { timeout: 4000 });
}
const tap = (page, sel) => page.locator(sel).first().tap();
async function fits(page, selectors, where) {
  const bad = await page.evaluate((sels) => {
    const out = [], W = innerWidth;
    if (document.documentElement.scrollWidth > W + 1) out.push(`page is ${document.documentElement.scrollWidth}px wide, screen ${W}px`);
    for (const sel of sels) {
      const all = document.querySelectorAll(sel);
      if (!all.length) out.push(`${sel} is missing`);
      for (const e of all) {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) continue;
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
// Labels that would fall back to an ellipsis must still be whole, and a stepper's − and + must sit inside their buttons
// (the stepper clips them: their line must fit the button's height, a line-height of 'normal' does not at large text).
async function whole(page, selectors, where) {
  const bad = await page.evaluate((sels) => sels.flatMap((sel) => [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length).flatMap((e) => {
    const out = [], label = `${sel} «${e.textContent.trim()}»`;
    if (e.scrollWidth > e.clientWidth + 1) out.push(`${label} is cut (${e.scrollWidth}px in ${e.clientWidth}px)`);
    if (e.closest('.stepper') && e.tagName === 'BUTTON') {
      const lh = parseFloat(getComputedStyle(e).lineHeight) || 1.6 * parseFloat(getComputedStyle(e).fontSize);
      if (lh > e.clientHeight + 1) out.push(`${label}: its line (${Math.round(lh)}px) is taller than the button (${e.clientHeight}px)`);
    }
    return out;
  })), selectors);
  assert.deepEqual(bad, [], where);
}
// The seasonal hat (kit/season.js) never rises into the header: the mascot keeps the room it needs (--kit-hat-room-px).
async function hatClear(page, where) {
  const r = await page.evaluate(() => {
    const hat = document.querySelector('#heroMascot .kit-costume'), top = document.querySelector('.top');
    return hat ? { hat: hat.getBoundingClientRect().top, header: top.getBoundingClientRect().bottom } : null;
  });
  if (r) assert.ok(r.hat >= r.header - 1, `${where}: the hat (top ${Math.round(r.hat)}) rises into the header (bottom ${Math.round(r.header)})`);
}
const HOUR = 3600e3, MIX = [{ ing: 'bebida-soja', amount: 250 }, { ing: 'platano', amount: 60 }];
const tubsSeed = () => [
  { state: 'frozen', mix: MIX, filledAt: Date.now() - 30 * HOUR, readySeen: true },
  { state: 'frozen', mix: MIX, filledAt: Date.now() - HOUR },
  { state: 'spun', mix: MIX, extras: [], filledAt: Date.now() - 30 * HOUR, spunAt: Date.now() },
];
const SHELL = ['.top', '.brand', '.langs', '.langs button', '#muteBtn', '.foot .ver', '.nav a'];

if (live) {
  // ---------- the live site: loads, no errors, the new worker controls the page with the new cache, the kit is there ----------
  for (const phone of [PHONES[0], PHONES[2]]) {
    await test('live smoke', phone, { sw: true }, async (page) => {
      await hub(page);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
      const info = await page.evaluate(async () => ({ caches: (await caches.keys()).filter((n) => !n.endsWith('-speech')), kit: window.Kit?.VERSION, season: Kit.season.current, footer: document.querySelector('.foot .ver').innerText, sw: navigator.serviceWorker.controller.scriptURL }));
      assert.deepEqual(info.caches, [`${ID}-${VERSION}`], 'the new cache, alone');
      assert.equal(info.kit, KIT, 'the kit runs');
      assert.ok(info.footer.includes(`v${VERSION}`), `the footer says v${VERSION}`);
      await page.reload();
      await page.locator('#tubs').waitFor();
      console.log(`  ${phone.name}: ${info.sw} controls the page, cache ${info.caches}, kit ${info.kit}, season ${info.season}, footer «${info.footer}»`);
    });
  }
} else {
  for (const phone of PHONES) {
    // ---------- touch only: every main screen, by taps ----------
    await test('touch only: fill, freeze, the machine, rate, history, recipes, more and its pages, language and mute', phone, { seed: { settings: { freezeHours: 1 } } }, async (page) => {
      await hub(page);
      await tap(page, '.tub.st-empty');
      await page.locator('.fridge').waitFor();
      await tap(page, '[data-act=ing-add]');
      await page.locator('[data-act=build-freeze]:not([disabled])').waitFor();
      await tap(page, '[data-act=build-freeze]');
      await page.locator('#tubs').waitFor();
      assert.equal((await stored(page, 'tubs'))[0].state, 'frozen');
      await page.evaluate((s) => { const k = `${s}.tubs`, l = JSON.parse(localStorage.getItem(k)); l[0].filledAt -= 2 * 3600e3; localStorage.setItem(k, JSON.stringify(l)); }, STORE);
      await page.reload();
      await tap(page, '.tub.st-ready');
      await page.locator('#ninja').waitFor();
      await tap(page, '[data-act=spin-done]');
      await page.locator('.rate').waitFor({ timeout: 5000 });
      await tap(page, '[data-act=rate-set][data-key=texture][data-v="4"]');
      await tap(page, '[data-act=rate-set][data-key=taste][data-v="5"]');
      await tap(page, '[data-act=rate-save]');
      if (await page.locator('.reward').waitFor({ timeout: 1500 }).then(() => true, () => false)) await tap(page, '.reward');
      await page.waitForURL(/#\/history$/);
      assert.equal((await stored(page, 'log')).length, 1, 'rated by taps');
      for (const [nav, wait] of [['#/recipes', '.recipe'], ['#/more', '.menu-item'], ['#/', '#tubs']]) {
        await tap(page, `.nav a[href="${nav}"]`);
        await page.locator(wait).first().waitFor();
      }
      for (const hash of ['#/shop', '#/pantry', '#/guides', '#/settings']) {
        await tap(page, '.nav a[href="#/more"]');
        await tap(page, `.menu-item[href="${hash}"]`);
        await page.locator('.title').waitFor();
        await fits(page, [...SHELL, '.title'], hash);
      }
      await tap(page, '[data-act=set-step][data-key=tubs][data-dir="1"]');
      assert.equal((await stored(page, 'settings')).tubs, 8, 'a stepper by tap');
      await tap(page, '.langs [data-lang=ca]');
      assert.equal(await page.evaluate(() => document.documentElement.lang), 'ca');
      await tap(page, '#muteBtn');
      assert.equal(await page.evaluate((s) => localStorage.getItem(`${s}.mute`), STORE), '0');
      await tap(page, '.foot .kit-news-link');
      await page.locator('.news li').first().waitFor();
      await tap(page, 'a[href="#/changelog"]');
      await page.locator('#clog h3').first().waitFor();
    });

    // ---------- install help, safe areas, the intro by touch, the party by a long press ----------
    await test('install help for this phone, safe areas, the intro skipped by a tap, the party by a long press', phone, { intro: true }, async (page, ctx, cdp, insets) => {
      await page.goto(URL_);
      await page.locator('#intro').waitFor();
      await page.touchscreen.tap(20, phone.height - 80);
      await page.locator('#intro').waitFor({ state: 'detached', timeout: 1000 });
      await page.locator('#installBtn').tap();
      await page.evaluate(() => scrollTo(0, 0));
      const help = await page.locator('#installHelp').innerText();
      if (phone.ios) assert.match(help, /iPhone: Compartir y luego «Añadir a pantalla de inicio»/, `iPhone steps on an iPhone: ${help}`);
      else assert.match(help, /menú del navegador \(⋮\)/, `the browser menu on Android: ${help}`);
      if (!insets) console.log(`  ${phone.name}: this Chrome cannot emulate safe-area insets; the padding is checked with zero insets`);
      const inset = insets ? phone.insets : { top: 0, bottom: 0 };
      const pad = await page.evaluate(() => {
        const px = (el, p) => parseFloat(getComputedStyle(el)[p]);
        const nav = document.getElementById('nav');
        return { top: px(document.querySelector('.top'), 'paddingTop'), nav: px(nav, 'paddingBottom'), navBottom: nav.getBoundingClientRect().bottom, brandTop: document.querySelector('.brand').getBoundingClientRect().top, H: innerHeight };
      });
      assert.ok(pad.top >= inset.top + 10, `the header clears the notch (${pad.top}px for a ${inset.top}px inset)`);
      assert.ok(pad.brandTop >= inset.top, 'the name is below the notch');
      assert.ok(pad.nav >= inset.bottom + 6, `the bottom nav clears the home bar (${pad.nav}px for ${inset.bottom}px)`);
      assert.ok(Math.abs(pad.navBottom - pad.H) <= 1, 'the nav sits on the bottom edge');
      // A long press on the version with a finger: the party.
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      const box = await page.locator('.kit-ver-name').boundingBox();
      const p = { x: box.x + 8, y: box.y + box.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [p] });
      await page.waitForTimeout(850);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.locator('.kit-party img').first().waitFor({ state: 'attached', timeout: 1000 });
    });

    // ---------- the installed app ----------
    await test('standalone (installed): no install button, the app and footer as usual', phone, { standalone: true, seed: { tubs: tubsSeed() } }, async (page) => {
      await hub(page);
      assert.equal(await page.locator('#installBtn').count(), 0, 'an installed app does not offer to install');
      await fits(page, [...SHELL, '.hero', '.tub'], 'freezer, installed');
      await tap(page, '.tub.st-ready');
      await page.locator('#ninja').waitFor();
    });

    // ---------- larger system text ----------
    for (const [dark, size] of [[false, 130], [true, 130], [false, 160]]) {
      if (size > 130 && phone.width < 390) continue; // 160 % is promised from 390 wide; the floor holds 130 %
      await test(`text raised to ${size}%: nothing cut, no sideways scroll`, phone, { dark, text: size, seed: { tubs: tubsSeed() } }, async (page) => {
        await hub(page);
        await fits(page, [...SHELL, '.bubble', '.counts', '.tub-state', '.tub-sub', '#installBtn'], 'freezer');
        for (const [hash, wait, sels] of [
          ['#/build/4', '.fridge', ['.title', '.macros', '.macros .m', '.macros .m span', '.fridge .ing', '[data-act=build-freeze]']],
          ['#/spin/1', '#ninja', ['.title', '.steps li', '[data-act=spin-done]']],
          ['#/rate/3', '.rate', ['.title', '.cone', '[data-act=rate-save]']],
          ['#/history', '.title', ['.title']],
          ['#/recipes', '.recipe', ['.title', '.recipe']],
          ['#/settings', '#backupBox', ['.title', '.stepper', '.kit-bk-export', '.kit-bk-import']],
          ['#/news', '.news li', ['.title', '.news p']],
        ]) {
          await page.goto(`${URL_}${hash}`);
          await page.locator(wait).first().waitFor();
          await fits(page, [...SHELL, ...sels], `${hash} at ${size}%`);
          await whole(page, ['.macros .m span', '.stepper button'], `${hash} at ${size}%`);
        }
        await hub(page, `${URL_}?season=christmas`);
        await hatClear(page, `freezer at ${size}%, Santa hat`);
      });
    }
  }

  // ---------- a turn to landscape (the installed app is portrait only; in the browser it still must not break) ----------
  for (const [phone, size] of [[PHONES[0], 100], [PHONES[0], 160], [FLOOR, 100], [FLOOR, 130]]) {
    await test(`landscape, text at ${size}%: no sideways scroll, nothing cut, the freezer and the builder work`, phone, { text: size, seed: { tubs: tubsSeed() } }, async (page) => {
      await hub(page, `${URL_}?season=christmas`);
      await page.setViewportSize({ width: phone.height, height: phone.width }); // 844×390, and the floor's 640×360
      await page.waitForTimeout(200);
      await fits(page, [...SHELL, '.tub'], 'freezer, landscape');
      await hatClear(page, 'freezer, landscape');
      await tap(page, '.tub.st-empty');
      await page.locator('.fridge').waitFor();
      await whole(page, ['.macros .m span', '.stepper button'], 'builder, landscape');
      await fits(page, [...SHELL, '.macros', '[data-act=build-freeze]'], 'builder, landscape');
      await page.setViewportSize({ width: phone.width, height: phone.height });
      await fits(page, [...SHELL, '.macros'], 'builder, back to portrait');
    });
  }

  // ---------- updates and offline, with a real service worker ----------
  for (const phone of [PHONES[0], PHONES[2]]) {
    await test('updates: none on first install, waits while filling a tub, reloads once after; offline', phone, { sw: true }, async (page, ctx) => {
      release = 0;
      await hub(page);
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 8000 });
      await page.evaluate(() => { window.__same = 1; });
      assert.deepEqual(await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))), [`${ID}-${VERSION}`]);
      await tap(page, '.tub.st-empty');
      await page.locator('.fridge').waitFor();
      await tap(page, '[data-act=ing-add]');
      release = 1;
      await page.evaluate(() => {
        window.__took = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => { window.__took = true; }, { once: true });
        document.dispatchEvent(new Event('visibilitychange')); // back from the background
      });
      await page.waitForFunction(() => window.__took, null, { timeout: 8000 });
      await page.waitForTimeout(400);
      assert.ok(await page.evaluate(() => window.__same === 1), 'no reload while filling a tub');
      const loaded = page.waitForEvent('load', { timeout: 5000 });
      await tap(page, '[data-act=build-freeze]');
      await loaded;
      await page.locator('#tubs').waitFor();
      assert.equal((await stored(page, 'tubs'))[0].state, 'frozen', 'the tub is saved');
      assert.deepEqual(await page.evaluate(() => caches.keys().then((k) => k.filter((n) => !n.endsWith('-speech')))), [`${ID}-${VERSION}-r1`], 'the new version runs');
      release = 0;
      await ctx.setOffline(true);
      await page.reload();
      await page.locator('#tubs .tub').first().waitFor();
      await tap(page, '.nav a[href="#/recipes"]');
      await page.locator('.recipe').first().waitFor();
      assert.ok(await page.evaluate(() => !!window.Kit?.backup && !!window.Kit?.season), 'offline, the kit loads from the cache');
      await ctx.setOffline(false);
    });
  }
}

await browser.close();
if (server) await server.close();
console.log(`test-phone${live ? ' (live)' : ''}: ${passed} passed${failed ? `, ${failed} FAILED` : ''}`);
if (failed) process.exit(1);
