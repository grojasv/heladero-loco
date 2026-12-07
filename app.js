// Heladero Loco: the core (storage, languages, data, tubs, router, shell) and the tubs screen.
// No build step. Feature screens live in their own files and register themselves on window.HL:
// HL.routes[name] = { render(arg), tab }, HL.acts[name] = (el, event) => …, HL.tabs.push({ … }).
window.HL = (() => {
  const VERSION = '0.13.4'; // keep in sync with CHANGELOG.md and CACHE in sw.js
  const ID = 'heladero-loco', NAME = 'Heladero Loco'; // app.json id and name (kit/tools/app-json.mjs checks them)
  const STORE = 'heladero'; // the localStorage prefix, older than app.json: never rename it, players' data lives under it
  const LANGS = ['es', 'ca', 'en'];
  const DEFAULTS = { tubs: 7, freezeHours: 24 };
  const FILL_ML = 400; // MAX FILL line of the NC302EU tub (473 ml), from Guille 2026-11-12

  const T = {
    tabTubs: { es: 'Tarrinas', ca: 'Terrines', en: 'Tubs' },
    stEmpty: { es: 'Vacía', ca: 'Buida', en: 'Empty' },
    stFreezing: { es: 'Congelando', ca: 'Congelant', en: 'Freezing' },
    stReady: { es: '¡Lista!', ca: 'A punt!', en: 'Ready!' },
    stSpun: { es: 'Valorar', ca: 'Valora', en: 'Rate it' },
    fill: { es: 'Llenar', ca: 'Omple', en: 'Fill' },
    left: { es: 'faltan {t}', ca: 'falten {t}', en: '{t} left' },
    spinNow: { es: 'A la Ninja', ca: 'A la Ninja', en: 'To the Ninja' },
    tub: { es: 'Tarrina', ca: 'Terrina', en: 'Tub' },
    counts: { es: 'Congelando: {f} · Listas: {r} · Vacías: {e}', ca: 'Congelant: {f} · A punt: {r} · Buides: {e}', en: 'Freezing: {f} · Ready: {r} · Empty: {e}' },
    back: { es: '‹ Volver', ca: '‹ Torna', en: '‹ Back' },
    notFound: { es: 'No encontrado.', ca: 'No trobat.', en: 'Not found.' },
    disclaimer: { es: 'Macros calculados con datos de etiqueta. No es consejo nutricional.', ca: 'Macros calculats amb dades d’etiqueta. No és consell nutricional.', en: 'Macros computed from label data. Not nutrition advice.' },
    news: { es: 'Novedades', ca: 'Novetats', en: 'What’s new' },
    newsHint: { es: 'Lo último que ha salido del laboratorio.', ca: 'El darrer que ha sortit del laboratori.', en: 'The latest out of the lab.' },
    mute: { es: 'Sonido', ca: 'So', en: 'Sound' },
    hello: { es: '¡Bienvenido al laboratorio, maestro del frío!', ca: 'Benvingut al laboratori, mestre del fred!', en: 'Welcome to the lab, master of the cold!' },
    soon: { es: 'Esa máquina aún no está montada. ¡Pronto!', ca: 'Aquesta màquina encara no està muntada. Aviat!', en: 'That machine is not built yet. Soon!' },
    updated: { es: '¡Versión {v}, recién salida del laboratorio! Mira las novedades.', ca: 'Versió {v}, acabada de sortir del laboratori! Mira les novetats.', en: 'Version {v}, fresh out of the lab! See what’s new.' },
    kcal: { es: 'kcal', ca: 'kcal', en: 'kcal' },
    mP: { es: 'P', ca: 'P', en: 'P' },
    mC: { es: 'C', ca: 'C', en: 'C' },
    mF: { es: 'G', ca: 'G', en: 'F' },
    protein: { es: 'Proteína', ca: 'Proteïna', en: 'Protein' },
    carbs: { es: 'Hidratos', ca: 'Hidrats', en: 'Carbs' },
    fat: { es: 'Grasas', ca: 'Greixos', en: 'Fat' },
  };

  // ---------- storage (kit/core.js): JSON values under heladero.* ----------
  Kit.config({ id: ID, name: NAME, version: VERSION, prefix: STORE });
  const store = Kit.store(STORE);
  // Seasonal costumes (kit/season.js, app.json costume): a Santa hat in December, a witch hat at Halloween, and so on,
  // on every big mascot the app draws (the hero, the intro, the reward card). ?season=christmas forces one, ?season=none none.
  Kit.season.start();
  const settings = () => ({ ...DEFAULTS, ...store.get('settings', {}) });

  // ---------- language (kit/i18n.js): the saved choice, else the phone's first of CA, ES or EN, else EN ----------
  const L = Kit.i18n({ langs: LANGS, store, strings: T });
  const t = L.t; // t('key') reads T; t({es,ca,en}) reads the object. {x} placeholders are filled from vars.
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const $ = (id) => document.getElementById(id);
  const view = $('view'), foot = $('foot'), nav = $('nav'), toastEl = $('toast');
  const dateFmt = (iso, opts) => new Intl.DateTimeFormat(Kit.locale(), opts || { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
  const timeFmt = (ms) => new Intl.DateTimeFormat(Kit.locale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(ms));
  const num = (p, n) => (n ? `<span class="num">${p}${n}</span>` : '');

  // ---------- data ----------
  const data = { ingredients: {}, recipes: [], guides: [], lines: {}, news: [] };
  // The pantry: seeded ingredients with Guille's own additions and edits laid over them (SPEC § Data).
  function pantry() {
    const over = store.get('pantry', {});
    const all = {};
    for (const [id, ing] of Object.entries(data.ingredients)) all[id] = { ...ing, ...(over[id] || {}), id };
    for (const [id, ing] of Object.entries(over)) if (!all[id]) all[id] = { ...ing, id, custom: true };
    return all;
  }
  const ing = (id) => pantry()[id];
  const ingName = (i) => (i ? t(i.name) : '?');
  // Macros of a list of { ing, amount }: per-100 values times the amount. Unknown ingredients count as zero.
  function macros(...lists) {
    const p = pantry(), m = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
    for (const item of lists.flat()) {
      const per = p[item?.ing]?.per100; if (!per) continue;
      for (const k of Object.keys(m)) m[k] += ((per[k] || 0) * item.amount) / 100;
    }
    return m;
  }
  const r0 = (n) => Math.round(n);
  const macroLine = (m) => `${r0(m.kcal)} kcal · ${t('mP')} ${r0(m.protein)} · ${t('mC')} ${r0(m.carbs)} · ${t('mF')} ${r0(m.fat)}`;
  const macroBar = (m) => `<div class="macros"><div class="m kcal"><b>${r0(m.kcal)}</b><span>kcal</span></div>
    <div class="m"><b>${r0(m.protein)}<small>g</small></b><span>${esc(t('protein'))}</span></div>
    <div class="m"><b>${r0(m.carbs)}<small>g</small></b><span>${esc(t('carbs'))}</span></div>
    <div class="m"><b>${r0(m.fat)}<small>g</small></b><span>${esc(t('fat'))}</span></div></div>`;
  // An amount in the player's language: "0,75 g" in Spanish and Catalan, "0.75 g" in English.
  const numText = (n, digits = 2) => new Intl.NumberFormat(Kit.locale(), { maximumFractionDigits: digits, useGrouping: false }).format(n);
  const amountText = (item) => { const i = ing(item.ing); return `${numText(item.amount)} ${i?.unit || 'g'}`; };
  // A panel name such as RE-SPIN never breaks at its hyphen.
  const nowrap = (text) => esc(text).replace(/RE-SPIN/g, '<span class="nowrap">RE-SPIN</span>');
  const mixVolume = (mix) => (mix || []).reduce((s, x) => s + x.amount, 0); // rough: 1 g counts as 1 ml

  // ---------- tubs ----------
  // Stored state is empty | frozen | spun. "Ready" is frozen with the freeze time passed (SPEC § The tub cycle).
  function tubs() {
    const n = settings().tubs, list = store.get('tubs', []);
    const out = [];
    for (let i = 0; i < Math.max(n, list.length); i++) {
      const tub = list[i] && list[i].state ? list[i] : { state: 'empty' };
      if (i < n || tub.state !== 'empty') out.push(tub);
    }
    return out;
  }
  const saveTubs = (list) => store.set('tubs', list);
  function setTub(slot, tub) { const list = tubs(); list[slot] = tub; saveTubs(list); }
  function tubInfo(tub) {
    if (tub.state !== 'frozen') return { view: tub.state, progress: tub.state === 'spun' ? 1 : 0 };
    const total = settings().freezeHours * 3600e3, readyAt = tub.filledAt + total, left = readyAt - Date.now();
    return { view: left <= 0 ? 'ready' : 'freezing', readyAt, left, progress: Math.min(1, Math.max(0, 1 - left / total)) };
  }
  function leftText(ms) {
    const min = Math.max(1, Math.ceil(ms / 60000)), h = Math.floor(min / 60);
    return h ? `${h} h ${min % 60} min` : `${min} min`;
  }
  // The tub's colour comes from the first flavour in the mix, else a plain vanilla.
  function tubColor(tub) {
    const p = pantry();
    for (const x of tub.mix || []) {
      const fl = p[x.ing]?.flavours?.find((f) => f.id === x.flavour);
      if (fl) return fl.color;
    }
    return '#ffe9a8';
  }
  // What each ingredient looks like inside the tub. A protein takes its flavour's colour.
  const ING_COLOR = { 'bebida-soja': '#f4ecd8', platano: '#ffe27a', 'yogur-griego-0': '#ffffff', 'cacao-puro': '#6e4630', 'crema-cacahuete': '#c98f5a',
    'crema-avellana': '#9a6a48', 'crema-pistacho': '#a8cf8a', cacahuetes: '#d9a868', avellanas: '#a97448' };
  const SHELF_COLOR = { base: '#f4ecd8', fruit: '#ffb3c8', other: '#e0d6ff', extra: '#c98f5a' };
  function ingColor(x, p) {
    const i = p[x.ing]; if (!i) return null;
    return i.flavours?.find((f) => f.id === x.flavour)?.color || ING_COLOR[x.ing] || SHELF_COLOR[i.shelf] || null;
  }
  // Swirls: the colours of the other ingredients, biggest first (tiny amounts only count for cocoa and the like).
  function tubSwirls(tub, main) {
    const p = pantry(), vol = mixVolume(tub.mix) || 1, out = [];
    for (const x of [...(tub.mix || [])].sort((a, b) => b.amount - a.amount)) {
      const c = ingColor(x, p), shelf = p[x.ing]?.shelf;
      if (!c || c === main || out.includes(c) || shelf === 'extra' || (x.amount / vol < 0.04 && shelf !== 'other')) continue;
      out.push(c);
    }
    return out.slice(0, 3);
  }
  // Toppings: the extras, whether they went in with the mix or at the machine.
  function tubToppings(tub) {
    const p = pantry();
    return [...new Set([...(tub.mix || []), ...(tub.extras || [])].filter((x) => p[x.ing]?.shelf === 'extra').map((x) => ingColor(x, p)).filter(Boolean))].slice(0, 3);
  }
  function flavourName(tub) {
    const p = pantry();
    const names = (tub.mix || []).map((x) => p[x.ing]?.flavours?.find((f) => f.id === x.flavour)?.name).filter(Boolean);
    return [...new Set(names)].join(' + ');
  }
  function tubSvg(tub, info, slot, opts = {}) {
    const level = opts.level ?? (tub.state === 'empty' ? 0 : Math.min(1, mixVolume(tub.mix) / FILL_ML || 0.8));
    const top = 114 - 90 * level, color = opts.color || tubColor(tub), id = `tubclip${slot}${opts.k || ''}`;
    const st = info.view;
    return `<svg viewBox="0 0 100 124" class="tubsvg st-${st}" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="M15,24 L85,24 L78,110 Q78,115 73,115 L27,115 Q22,115 22,110 Z"/></clipPath></defs>
      <path class="tub-body" d="M15,24 L85,24 L78,110 Q78,115 73,115 L27,115 Q22,115 22,110 Z"/>
      <g clip-path="url(#${id})">
        <rect class="tub-fill" x="10" y="${top.toFixed(1)}" width="80" height="${(116 - top).toFixed(1)}" fill="${color}"/>
        ${level > 0 ? tubSwirls(tub, color).map((c, i, all) => { const y = (top + ((114 - top) * (i + 1)) / (all.length + 1)).toFixed(1);
          return `<path class="tub-band" d="M6,${y} q11,${i % 2 ? 7 : -7} 22,0 t22,0 t22,0 t22,0" fill="none" stroke="${c}" stroke-width="${Math.max(4, Math.min(8, (114 - top) / (all.length * 2.2))).toFixed(1)}" stroke-linecap="round"/>`; }).join('') : ''}
        ${level > 0 && st !== 'spun' ? tubToppings(tub).map((c, i) => `<ellipse class="tub-nut" cx="${30 + i * 19}" cy="${(top + 9 + (i % 2) * 5).toFixed(1)}" rx="4.5" ry="3.2" fill="${c}" transform="rotate(${i * 40 - 20} ${30 + i * 19} ${(top + 9).toFixed(1)})"/>`).join('') : ''}
        ${level > 0 ? `<path class="tub-wave" d="M10,${top.toFixed(1)} q10,-5 20,0 t20,0 t20,0 t20,0 v6 h-80 Z" fill="#fff" opacity="0.35"/>` : ''}
        ${st === 'freezing' || st === 'ready' ? `<rect class="tub-frost" x="10" y="20" width="80" height="100" fill="#eaf8ff" opacity="${(0.15 + 0.5 * info.progress).toFixed(2)}"/>
          <g class="tub-flakes" fill="#fff" opacity="${(0.3 + 0.7 * info.progress).toFixed(2)}"><circle cx="30" cy="50" r="2.2"/><circle cx="62" cy="40" r="1.8"/><circle cx="48" cy="72" r="2.4"/><circle cx="70" cy="88" r="1.8"/><circle cx="34" cy="96" r="2"/><circle cx="56" cy="104" r="1.6"/></g>` : ''}
      </g>
      <path class="tub-outline" d="M15,24 L85,24 L78,110 Q78,115 73,115 L27,115 Q22,115 22,110 Z"/>
      ${st === 'spun' ? `<path class="tub-swirl" d="M24,24 Q22,10 36,12 Q34,2 50,3 Q66,2 64,12 Q78,10 76,24 Z" fill="${color}"/>
        ${tubSwirls(tub, color).slice(0, 1).map((c) => `<path d="M31,19 Q40,12 50,17 T69,16" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"/>`).join('')}
        ${(() => { const tops = tubToppings(tub); return tops.length ? [[37, 14], [50, 8], [62, 14], [44, 20], [57, 21]].map(([x, y], i) => `<ellipse class="tub-nut" cx="${x}" cy="${y}" rx="3.6" ry="2.6" fill="${tops[i % tops.length]}" transform="rotate(${i * 50} ${x} ${y})"/>`).join('') : ''; })()}` : `<rect class="tub-lid" x="9" y="12" width="82" height="13" rx="5"/>`}
      ${st === 'empty' ? '<path class="tub-plus" d="M50,58 v24 M38,70 h24"/>' : ''}
      ${st === 'ready' ? '<g class="tub-sparks"><path d="M12,40 l3,7 7,3 -7,3 -3,7 -3,-7 -7,-3 7,-3 Z"/><path d="M88,62 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2 Z"/><path d="M80,6 l2,5 5,2 -5,2 -2,5 -2,-5 -5,-2 5,-2 Z"/></g>' : ''}
    </svg>`;
  }
  function tubCard(tub, slot) {
    const info = tubInfo(tub), st = info.view;
    const label = { empty: t('stEmpty'), freezing: t('stFreezing'), ready: t('stReady'), spun: t('stSpun') }[st];
    const sub = st === 'empty' ? `＋ ${t('fill')}`
      : st === 'freezing' ? t('left', { t: leftText(info.left) })
      : st === 'ready' ? `🌀 ${t('spinNow')}` : '⭐';
    const fl = flavourName(tub);
    return `<button type="button" class="tub st-${st}${tub.justReady ? ' just-ready' : ''}" data-act="tub" data-slot="${slot}" aria-label="${esc(t('tub'))} ${slot + 1}: ${esc(label)}">
      <span class="tub-n">${slot + 1}</span>${tubSvg(tub, info, slot)}
      <span class="tub-state">${esc(label)}</span>
      ${fl ? `<span class="tub-flavour">${esc(fl)}</span>` : ''}
      <span class="tub-sub">${esc(sub)}</span></button>`;
  }

  // The freezer: tubs three to a shelf.
  function shelvesHtml(list) {
    let out = '';
    for (let i = 0; i < list.length; i += 3) out += `<div class="frz-shelf">${list.slice(i, i + 3).map((tub, j) => tubCard(tub, i + j)).join('')}</div>`;
    return out;
  }
  const ICICLES = (() => { let d = 'M0,0 H300 V3', x = 300; const w = [14, 9, 18, 11, 7, 16, 10, 13, 8, 17]; for (let i = 0; x > 0; i++) { const s = w[i % w.length], h = 5 + ((i * 7) % 11); d += ` Q${x - s * 0.2},3 ${x - s / 2},${3 + h} Q${x - s * 0.8},3 ${Math.max(0, x - s)},3`; x -= s; } return `<svg class="frz-ice" viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="${d} Z"/></svg>`; })();

  // ---------- mascot lines, toast and voice ----------
  const mascot = (pose) => (window.Heladero ? window.Heladero.svg(pose) : '<div class="mascot-fallback">🍦</div>');
  const lastLine = {};
  function line(key, vars) {
    const pool = data.lines?.[key]?.[L.lang] || data.lines?.[key]?.es;
    if (!pool?.length) return t(key, vars);
    let i = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && i === lastLine[key]) i = (i + 1) % pool.length;
    lastLine[key] = i;
    return t({ es: pool[i] }, vars);
  }
  let toastTimer = 0;
  // The mascot says a line: in the hero bubble when it is on screen, else in a small toast. Spoken unless quiet.
  function say(key, vars, { quiet = false, pose } = {}) {
    const text = line(key, vars), bubble = $('bubble');
    if (bubble && document.body.contains(bubble)) {
      bubble.textContent = text;
      bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop');
      if (pose && $('heroMascot')) $('heroMascot').innerHTML = mascot(pose);
    } else {
      toastEl.innerHTML = `<span class="toast-head">${window.Heladero ? window.Heladero.head(pose === 'freeze' ? 'freeze' : 'cheer') : '🍦'}</span><span>${esc(text)}</span>`;
      toastEl.hidden = false;
      toastEl.classList.remove('show'); void toastEl.offsetWidth; toastEl.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toastEl.hidden = true; }, 4200);
    }
    if (!quiet) window.Sound?.speak(text, L.lang);
    return text;
  }
  // The kit's own messages (a backup saved, a file refused) come out of the mascot's mouth too, in the toast or the bubble.
  Kit.config({ say: (text) => say(text, null, { quiet: true }), toast: (text) => say(text, null, { quiet: true }) });
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
  }

  // ---------- routes and actions ----------
  const routes = {}, acts = {};
  const tabs = [{ id: 'home', hash: '#/', icon: '🍦', label: 'tabTubs' }];
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  // Back to the freezer by its tab or the name at the top: he greets the player aloud (the bubble's line).
  let greet = false;
  document.addEventListener('click', (e) => { if (e.target.closest('.nav a[href="#/"], .brand')) greet = true; }, true);
  function renderHome() {
    const list = tubs(), infos = list.map(tubInfo);
    const count = (v) => infos.filter((i) => i.view === v).length;
    const hello = line(count('ready') ? 'readyHello' : 'hello');
    if (greet) { greet = false; window.Sound?.speak(hello, L.lang); }
    view.innerHTML = `
      <h1 class="sr-only">${esc(t('tabTubs'))}</h1>
      <section class="hero">
        <button type="button" class="mascot" id="heroMascot" data-act="mascot" aria-label="El Heladero Loco">${mascot(count('ready') ? 'cheer' : 'idle')}</button>
        <div class="bubble kit-bubble" data-tail="left" id="bubble">${esc(hello)}</div>
      </section>
      <section class="frz">
        <div class="frz-top"><span class="frz-led" aria-hidden="true">❄ −18 °C</span><span class="counts">${esc(t('counts', { f: count('freezing'), r: count('ready'), e: count('empty') }))}</span></div>
        ${ICICLES}
        <div class="tubs" id="tubs">${shelvesHtml(list)}</div>
        <i class="mist m1" aria-hidden="true"></i><i class="mist m2" aria-hidden="true"></i>
      </section>
      ${(window.HL.homeExtras || []).map((f) => f()).join('')}`;
    clearJustReady();
  }
  routes.home = { render: renderHome, tab: 'home' };
  // Tap a tub: each state opens its own screen (registered by the feature files).
  const TUB_ROUTE = { empty: 'build', freezing: 'tub', ready: 'spin', spun: 'rate' };
  acts.tub = (el) => {
    const slot = +el.dataset.slot, name = TUB_ROUTE[tubInfo(tubs()[slot]).view];
    if (routes[name]) go(`#/${name}/${slot + 1}`); else say('soon');
  };
  acts.mascot = (el) => {
    el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle');
    window.Sound?.play('jingle'); // his jingle, the ice-cream van's chime; the line waits for it (Sound.speak)
    say('hello');
  };
  acts.mute = () => {
    window.Sound?.setMuted(!window.Sound.muted);
    renderMute();
    window.Sound?.play('notice'); // only heard when the sound just came on
  };
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && acts[el.dataset.act]) acts[el.dataset.act](el, e);
  });

  // A tub that turned ready while the app was open (or since the last visit) sparkles and chimes once.
  function checkReady() {
    const list = tubs();
    let fresh = 0;
    list.forEach((tub) => {
      if (tub.state === 'frozen' && !tub.readySeen && tubInfo(tub).view === 'ready') { tub.readySeen = true; tub.justReady = true; fresh++; }
    });
    if (fresh) saveTubs(list);
    return fresh;
  }
  function clearJustReady() {
    const list = tubs();
    if (list.some((x) => x.justReady)) { list.forEach((x) => delete x.justReady); saveTubs(list); }
  }
  setInterval(() => {
    if (current !== 'home' || document.hidden) return;
    const fresh = checkReady();
    const el = $('tubs');
    if (el) el.innerHTML = shelvesHtml(tubs());
    if (fresh) { window.Sound?.play('notice'); say('ready', {}, { pose: 'cheer' }); clearJustReady(); }
  }, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && current === 'home') route(); });

  let current = '';
  function route() {
    if (!loaded) return;
    Kit.update.busy(false, 'screen'); // leaving a screen drops what it was holding on screen only
    if (Kit.update.apply()) return; // a new version arrived while the app was busy: reload now
    const [, name = 'home', arg] = location.hash.match(/^#\/([\w-]+)(?:\/(.+))?$/) || [];
    const r = routes[name] || routes.home;
    current = routes[name] ? name : 'home';
    if (current === 'home') checkReady();
    document.body.dataset.route = current;
    toastEl.hidden = true;
    r.render(arg ? decodeURIComponent(arg) : undefined);
    renderNav(r.tab);
    if (!r.keepScroll) window.scrollTo(0, 0);
  }
  function renderNav(active) {
    nav.hidden = tabs.length < 2;
    nav.innerHTML = tabs.map((x) => `<a href="${x.hash}" class="${x.id === active ? 'active' : ''}"><span aria-hidden="true">${x.icon}</span>${esc(t(x.label))}</a>`).join('');
  }

  // ---------- shell: the footer with the install button (kit/footer.js, kit/install.js) ----------
  // The disclaimer, the install button (or, where the browser cannot prompt, the steps for this phone), then
  // "Heladero Loco vX · What's new · RV Labs", with a dot while there is news the player has not seen.
  // It redraws itself when the language changes; footer.render() when the news load and when they were seen.
  let news = null; // Kit.news, once data/news.json is in
  const footer = Kit.footer.mount(foot, {
    before: () => `<p>${esc(t('disclaimer'))}</p>`, installClass: 'btn small',
    news: { href: '#/news', unseen: () => !!news?.unseen() },
  });
  function renderMute() {
    const b = $('muteBtn'), m = window.Sound?.muted;
    b.textContent = m ? '🔇' : '🔊';
    b.setAttribute('aria-label', t('mute'));
    b.setAttribute('aria-pressed', m ? 'false' : 'true'); // the button says "Sound": pressed while the sound is on
  }

  // What's new (kit/news.js, data/news.json): short, for players, in the mascot's voice. The footer leads here, and this
  // page to the technical changelog (CHANGELOG.md, rendered by the kit). A first visit counts everything as seen.
  routes.news = {
    tab: 'home',
    render() {
      news.page(view, { back: '#/', changelog: '#/changelog', title: `📰 ${t('news')}`, subtitle: T.newsHint });
      const link = view.querySelector('.kit-clog-link a');
      link.className = 'btn small ghost';
      link.textContent = `🧾 ${Kit.t('changelog')}`;
      footer.render(); // seen: the dot goes
    },
  };
  routes.changelog = { tab: 'home', render() { Kit.news.changelog(view, { url: 'CHANGELOG.md', back: '#/news' }); } };

  L.switcher(document.querySelector('.langs'));
  L.onChange(() => { renderMute(); route(); }); // the footer follows <html lang> by itself
  window.addEventListener('hashchange', route);

  // ---------- updates (kit/update.js) ----------
  // The kit registers sw.js, checks for a new one whenever the app comes back to the screen, and reloads once when a
  // new version takes over, but never while the player is in the middle of something: HL.busy(true, who) … HL.busy(false, who).
  // Filling a tub, the machine step and rating a tub are busy while they are on screen ('screen', dropped by route())
  // and while their unsaved draft lasts; so is any form with something typed in it, and the reward card.
  const setBusy = (on, who = 'app') => Kit.update.busy(on, who);
  // Typing into a form on screen counts as busy until the player leaves that screen (or saves, which leaves it).
  const typing = (e) => { if (e.target.matches?.('input:not([type=file]), textarea, select')) setBusy(true, 'screen'); };
  view.addEventListener('input', typing);
  view.addEventListener('change', typing);
  Kit.update.start();

  let loaded = false;
  const get = (f, d) => fetch(`data/${f}`, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(f); return r.json(); }).catch(() => d);
  // Runs after every script has registered its routes.
  window.addEventListener('DOMContentLoaded', () => {
    Promise.all([get('lines.json', {}), get('ingredients.json', {}), get('recipes.json', []), get('guides.json', []), get('news.json', [])])
      .then(([lines, ingredients, recipes, guides, newsList]) => {
        Object.assign(data, { lines, ingredients, recipes, guides, news: newsList });
        const returning = store.get('lang') != null; // L.set saves it, so only a player who opened the app before has it
        // Nothing is news to a new player. A player from before 0.8.0 (no newsSeen yet) gets the newest entry as news.
        news = Kit.news.create({ items: data.news, store, returning, itemClass: 'card' }); // each entry keeps the app's card look
        footer.render(); // the dot, now that the news are in
        loaded = true;
        L.set(L.lang); // <html lang>, the switch and the first screen
        // True once after the running version changed. A first visit is not an update; a player from before 0.8.0
        // (who has a saved language but no lastVersion yet) is.
        if (Kit.update.justUpdated({ version: VERSION, store, returning })) setTimeout(() => say('updated', { v: VERSION }, { quiet: true, pose: 'cheer' }), $('intro') ? 2400 : 600);
      });
  });

  return {
    VERSION, FILL_ML, T, t, esc, $, view, store, settings, data, pantry, ing, ingName, macros, macroLine, macroBar, amountText, numText, nowrap, mixVolume,
    tubs, saveTubs, setTub, tubInfo, tubSvg, tubColor, flavourName, leftText, mascot, line, say, copyText, routes, acts, tabs, go, route,
    dateFmt, timeFmt, num, r0, busy: setBusy, get lang() { return L.lang; },
  };
})();
