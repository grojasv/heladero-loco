// Heladero Loco: rating an eaten tub, and the history that ranks the mixes by score.
(() => {
  const { t, esc, T, view, store, routes, acts } = HL;
  const play = (n) => window.Sound?.play(n);

  Object.assign(T, {
    tabHistory: { es: 'Historial', ca: 'Historial', en: 'History' },
    rateTitle: { es: '¿Qué tal la tarrina {n}?', ca: 'Què tal la terrina {n}?', en: 'How was tub {n}?' },
    texture: { es: 'Textura', ca: 'Textura', en: 'Texture' },
    taste: { es: 'Sabor', ca: 'Gust', en: 'Taste' },
    respin: { es: 'Necesitó RE-SPIN', ca: 'Va necessitar RE-SPIN', en: 'It needed a RE-SPIN' },
    note: { es: 'Nota (opcional)', ca: 'Nota (opcional)', en: 'Note (optional)' },
    notePh: { es: 'Muy dulce, algo arenoso, perfecto con pistacho…', ca: 'Molt dolç, una mica sorrenc, perfecte amb festuc…', en: 'Too sweet, a bit crumbly, perfect with pistachio…' },
    saveRating: { es: 'Guardar valoración', ca: 'Desa la valoració', en: 'Save rating' },
    pickBoth: { es: 'Puntúa textura y sabor para guardar.', ca: 'Puntua textura i gust per desar.', en: 'Rate texture and taste to save.' },
    skipRating: { es: 'Vaciar sin valorar', ca: 'Buida sense valorar', en: 'Empty without rating' },
    ranking: { es: 'Ranking de mezclas', ca: 'Rànquing de barreges', en: 'Mix ranking' },
    rankingHint: { es: 'Media de textura y sabor de cada mezcla que has probado.', ca: 'Mitjana de textura i gust de cada barreja que has tastat.', en: 'Average of texture and taste for each mix you have tried.' },
    noHistory: { es: 'Aún no hay tarrinas valoradas. ¡El laboratorio necesita datos!', ca: 'Encara no hi ha terrines valorades. El laboratori necessita dades!', en: 'No rated tubs yet. The lab needs data!' },
    times: { es: '{n} veces', ca: '{n} vegades', en: '{n} times' },
    once: { es: '1 vez', ca: '1 vegada', en: 'once' },
    lastTime: { es: 'última: {d}', ca: 'última: {d}', en: 'last: {d}' },
    repeat: { es: 'Repetir', ca: 'Repeteix', en: 'Repeat' },
    diary: { es: 'Diario', ca: 'Diari', en: 'Diary' },
    plainMix: { es: 'Mezcla sin proteína', ca: 'Barreja sense proteïna', en: 'Mix with no protein' },
    delAsk: { es: '¿Borrar esta valoración?', ca: 'Vols esborrar aquesta valoració?', en: 'Delete this rating?' },
    delRating: { es: 'Borrar valoración', ca: 'Esborra la valoració', en: 'Delete rating' },
    outOf5: { es: '{n} de 5', ca: '{n} de 5', en: '{n} out of 5' },
    respinShort: { es: 'RE-SPIN', ca: 'RE-SPIN', en: 'RE-SPIN' },
    insights: { es: 'Qué funciona', ca: 'Què funciona', en: 'What works' },
    insightsHint: { es: 'Media de todas las tarrinas que llevan cada cosa. Con pocas tarrinas, es solo una pista.', ca: 'Mitjana de totes les terrines que porten cada cosa. Amb poques terrines, només és una pista.', en: 'Average of every tub that had each thing. With few tubs it is only a hint.' },
    gProtein: { es: 'Por proteína', ca: 'Per proteïna', en: 'By protein' },
    gFlavour: { es: 'Por sabor', ca: 'Per gust', en: 'By flavour' },
    gExtra: { es: 'Por extra', ca: 'Per extra', en: 'By extra' },
    gStab: { es: 'Estabilizante', ca: 'Estabilitzant', en: 'Stabiliser' },
    withStab: { es: 'Con estabilizante', ca: 'Amb estabilitzant', en: 'With a stabiliser' },
    noStab: { es: 'Sin estabilizante', ca: 'Sense estabilitzant', en: 'No stabiliser' },
    noExtra: { es: 'Sin extras', ca: 'Sense extres', en: 'No extras' },
    tubsN: { es: '{n} tarrinas', ca: '{n} terrines', en: '{n} tubs' },
    tubs1: { es: '1 tarrina', ca: '1 terrina', en: '1 tub' },
    respinPct: { es: 'RE-SPIN {p}%', ca: 'RE-SPIN {p}%', en: 'RE-SPIN {p}%' },
    badges: { es: 'Insignias', ca: 'Insígnies', en: 'Badges' },
    newRecord: { es: '¡Nuevo récord!', ca: 'Nou rècord!', en: 'New record!' },
    recordLine: { es: 'Tu mejor tarrina hasta hoy: {s} sobre 5.', ca: 'La teva millor terrina fins avui: {s} sobre 5.', en: 'Your best tub so far: {s} out of 5.' },
    newBadge: { es: '¡Nueva insignia!', ca: 'Nova insígnia!', en: 'New badge!' },
    topMix: { es: 'Top: {name}', ca: 'Top: {name}', en: 'Top: {name}' },
    share: { es: 'Compartir', ca: 'Comparteix', en: 'Share' },
    justRated: { es: 'Acabas de valorarla', ca: 'L’acabes de valorar', en: 'Just rated' },
    shRated: { es: 'Textura\u00a0{a} · Sabor\u00a0{b}', ca: 'Textura\u00a0{a} · Gust\u00a0{b}', en: 'Texture\u00a0{a} · Taste\u00a0{b}' },
    shProtein: { es: 'de proteína por tarrina', ca: 'de proteïna per terrina', en: 'of protein per tub' },
    // A number never leaves its unit or its letter on the card: non-breaking spaces (\u00a0) hold "280 ml", "P 46 g" together.
    shPerTub: { es: 'Por tarrina: {k}\u00a0kcal · P\u00a0{p}\u00a0g · H\u00a0{c}\u00a0g · G\u00a0{f}\u00a0g', ca: 'Per terrina: {k}\u00a0kcal · P\u00a0{p}\u00a0g · H\u00a0{c}\u00a0g · G\u00a0{f}\u00a0g', en: 'Per tub: {k}\u00a0kcal · P\u00a0{p}\u00a0g · C\u00a0{c}\u00a0g · F\u00a0{f}\u00a0g' },
    shMore: { es: '+{n} más', ca: '+{n} més', en: '+{n} more' },
    shFreezing: { es: 'En el congelador, aún sin probar', ca: 'Al congelador, encara sense tastar', en: 'In the freezer, not tasted yet' },
    shSpun: { es: 'Recién salida de la Ninja', ca: 'Acabada de sortir de la Ninja', en: 'Fresh out of the Ninja' },
    shRespin: { es: 'Necesitó RE-SPIN', ca: 'Va necessitar RE-SPIN', en: 'It needed a RE-SPIN' },
  });
  // The text that goes with a share card: a recipe is made, not played.
  Kit.strings({ shPlay: { es: 'Hazte la tuya en {name}: {url}', ca: 'Fes-te la teva a {name}: {url}', en: 'Make your own on {name}: {url}' } });
  HL.tabs.push({ id: 'history', hash: '#/history', icon: '🏆', label: 'tabHistory' });

  const readLog = () => store.get('log', []);
  HL.readLog = readLog;
  // A short name for a mix: its proteins with their flavours, then the extras.
  function mixName(mix, extras) {
    const p = HL.pantry();
    const prots = (mix || []).filter((x) => p[x.ing]?.shelf === 'protein').map((x) => {
      const fl = p[x.ing].flavours?.find((f) => f.id === x.flavour);
      return `${HL.ingName(p[x.ing])}${fl ? ` ${fl.name}` : ''}`;
    });
    const ex = (extras || []).map((x) => HL.ingName(p[x.ing]));
    return [prots.join(' + ') || t('plainMix'), ...ex].join(' + ');
  }
  HL.mixName = mixName;
  // Mixes grouped by signature and sorted by average score (ties: the one made more often first).
  function ranking() {
    const groups = new Map();
    for (const e of readLog()) {
      const k = HL.sig(e.mix, e.extras);
      if (!groups.has(k)) groups.set(k, { mix: e.mix, extras: e.extras || [], entries: [] });
      groups.get(k).entries.push(e);
    }
    const avg = (list, f) => list.reduce((s, e) => s + f(e), 0) / list.length;
    return [...groups.values()].map((g) => ({
      ...g, n: g.entries.length, last: g.entries[0].at,
      texture: avg(g.entries, (e) => e.texture), taste: avg(g.entries, (e) => e.taste),
      score: avg(g.entries, (e) => (e.texture + e.taste) / 2),
    })).sort((a, b) => b.score - a.score || b.n - a.n);
  }
  // What works: average scores of every tub that had a given protein, flavour, extra, or a stabiliser.
  // A tub counts once per row, whatever the amounts, so small changes to a mix still add up.
  function insights() {
    const p = HL.pantry();
    const groups = { gProtein: new Map(), gFlavour: new Map(), gExtra: new Map(), gStab: new Map() };
    for (const e of readLog()) {
      const seen = new Set();
      const add = (g, key, label) => {
        if (seen.has(g + key)) return;
        seen.add(g + key);
        if (!groups[g].has(key)) groups[g].set(key, { label, entries: [] });
        groups[g].get(key).entries.push(e);
      };
      let stab = false, extra = false;
      for (const x of [...(e.mix || []), ...(e.extras || [])]) {
        const i = p[x.ing];
        if (!i) continue;
        if (i.shelf === 'protein') {
          add('gProtein', x.ing, HL.ingName(i));
          const fl = i.flavours?.find((f) => f.id === x.flavour);
          if (fl) add('gFlavour', fl.id, fl.name);
        } else if (i.shelf === 'stabiliser') stab = true;
        else if (i.shelf === 'extra') { extra = true; add('gExtra', x.ing, HL.ingName(i)); }
      }
      add('gStab', stab ? 'y' : 'n', t(stab ? 'withStab' : 'noStab'));
      if (!extra) add('gExtra', '-', t('noExtra'));
    }
    const avg = (list, f) => list.reduce((s, e) => s + f(e), 0) / list.length;
    return Object.entries(groups).map(([g, map]) => ({
      g, rows: [...map.values()].map((r) => ({
        label: r.label, n: r.entries.length, texture: avg(r.entries, (e) => e.texture), taste: avg(r.entries, (e) => e.taste),
        score: avg(r.entries, (e) => (e.texture + e.taste) / 2), respin: avg(r.entries, (e) => (e.respin ? 1 : 0)),
      })).sort((a, b) => b.score - a.score || b.n - a.n),
    })).filter((x) => x.rows.length);
  }
  HL.insights = insights;
  HL.loaders.push(() => ranking().slice(0, 3).map((g) => ({ label: `🏆 ${mixName(g.mix)} (${score1(g.score)})`, mix: g.mix })));

  // ---------- badges ----------
  // Earned from the diary alone, so they survive a backup and an import. "badges" on the phone only remembers
  // which ones were already announced.
  const flavoursOf = (e) => (e.mix || []).map((x) => x.flavour).filter(Boolean);
  const extrasOf = (e) => { const p = HL.pantry(); return [...(e.mix || []), ...(e.extras || [])].filter((x) => p[x.ing]?.shelf === 'extra').map((x) => x.ing); };
  const BADGES = [
    { id: 'first', icon: '🍦', name: { es: 'Primera tarrina', ca: 'Primera terrina', en: 'First tub' }, test: (l) => l.length >= 1 },
    { id: 'perfect', icon: '🌟', name: { es: 'Cinco sobre cinco', ca: 'Cinc sobre cinc', en: 'Five out of five' }, test: (l) => l.some((e) => e.texture === 5 && e.taste === 5) },
    { id: 'extras', icon: '🥜', name: { es: 'Tres extras probados', ca: 'Tres extres provats', en: 'Three extras tried' }, test: (l) => new Set(l.flatMap(extrasOf)).size >= 3 },
    { id: 'flavours', icon: '🎨', name: { es: 'Cinco sabores', ca: 'Cinc gustos', en: 'Five flavours' }, test: (l) => new Set(l.flatMap(flavoursOf)).size >= 5 },
    { id: 'smooth', icon: '🧈', name: { es: 'Cinco seguidas sin RE-SPIN', ca: 'Cinc seguides sense RE-SPIN', en: 'Five in a row, no RE-SPIN' }, test: (l) => l.some((_, i) => i + 5 <= l.length && l.slice(i, i + 5).every((e) => !e.respin)) },
    { id: 'week', icon: '📅', name: { es: 'Siete en una semana', ca: 'Set en una setmana', en: 'Seven in a week' }, test: (l) => l.some((e, i) => l[i + 6] && new Date(e.at) - new Date(l[i + 6].at) <= 7 * 864e5) },
    { id: 'ten', icon: '🔟', name: { es: 'Diez tarrinas', ca: 'Deu terrines', en: 'Ten tubs' }, test: (l) => l.length >= 10 },
    { id: 'lab', icon: '🧪', name: { es: 'Veinticinco tarrinas', ca: 'Vint-i-cinc terrines', en: 'Twenty-five tubs' }, test: (l) => l.length >= 25 },
  ];
  const earned = () => { const l = readLog(); return BADGES.filter((b) => b.test(l)); };
  const badgeStrip = () => { const have = new Set(earned().map((b) => b.id));
    return `<h2 class="sec">🎖 ${esc(t('badges'))} <small class="muted">${have.size}/${BADGES.length}</small></h2>
      <ul class="badges">${BADGES.map((b) => `<li class="${have.has(b.id) ? 'on' : ''}"><span aria-hidden="true">${have.has(b.id) ? b.icon : '🔒'}</span>${esc(t(b.name))}</li>`).join('')}</ul>`; };

  // ---------- the share card (kit/share.js): a tub and its recipe ----------
  // The name, the rating (or, before it is tasted, its protein), the main ingredients with their amounts and the macros of
  // the tub (one tub is one serving). From a tub in the freezer, at the machine, at the rating and right after it.
  // Kit.share.open shows the card first ("this is what you send"); its Share button sends it from a second tap.
  // A score in the player's language, as the amounts are (HL.numText): "2,5" in Spanish and Catalan, "2.5" in English.
  // fmt1 drops a ".0" (4/5), score1 always keeps one decimal (4.0). Only the text changes; the log keeps plain numbers.
  const scoreText = (n, min) => new Intl.NumberFormat(Kit.locale(), { minimumFractionDigits: min, maximumFractionDigits: 1, useGrouping: false }).format(n);
  const fmt1 = (n) => scoreText(n, 0);
  const score1 = (n) => scoreText(n, 1);
  function shareCard({ mix = [], extras = [], texture, taste, respin, state }) {
    const m = HL.macros(mix, extras), r0 = HL.r0;
    const name = (x) => { const i = HL.ing(x.ing), fl = i?.flavours?.find((f) => f.id === x.flavour); return `${HL.ingName(i)}${fl ? ` ${fl.name}` : ''}`; };
    const big = new Set([...mix].sort((x, y) => y.amount - x.amount).slice(0, 4)); // the main ones: the four biggest, in the tub's order
    const main = mix.filter((x) => big.has(x)).map((x) => `${name(x)} ${HL.amountText(x).replace(' ', '\u00a0')}`);
    if (mix.length > 4) main.push(t('shMore', { n: mix.length - 4 }));
    const rated = texture && taste;
    const lines = [main.join(' · ')];
    if (extras.length) lines.push(`${t('extras')}: ${extras.map(name).join(', ')}`);
    lines.push(t('shPerTub', { k: r0(m.kcal), p: r0(m.protein), c: r0(m.carbs), f: r0(m.fat) }));
    if (rated && respin) lines.push(t('shRespin'));
    if (!rated) lines.push(t(state === 'spun' ? 'shSpun' : 'shFreezing'));
    const score = rated ? (texture + taste) / 2 : 0;
    return {
      title: mixName(mix),
      value: rated ? `${fmt1(score)}/5` : `${r0(m.protein)}\u00a0g`,
      label: rated ? t('shRated', { a: texture, b: taste }) : t('shProtein'),
      lines,
      pose: rated ? (score >= 3 ? 'cheer' : 'mix') : state === 'spun' ? 'cheer' : 'freeze',
      mascot: (pose) => window.Heladero.svg(pose),
    };
  }
  HL.shareCard = shareCard;
  HL.shareTub = (o) => Kit.share.open(shareCard(o));
  HL.shareBtn = (act, attrs = '') => `<button type="button" class="btn small ghost share-btn" data-act="${act}"${attrs}>📤 ${esc(t('share'))}</button>`;
  acts['tub-share'] = (el) => {
    const slot = +el.dataset.slot, tub = HL.tubs()[slot]; if (!tub?.mix) return;
    HL.shareTub({ mix: tub.mix, extras: HL.spinExtras?.(slot) || tub.extras || [], state: tub.state });
  };
  acts['log-share'] = (el) => { const e = readLog()[+el.dataset.i]; if (e) HL.shareTub(e); };

  // ---------- rate ----------
  // The scoop tower: one scoop per point, texture in pink and taste in mint.
  function tower(texture, taste, fresh) {
    const scoops = [...Array(texture).fill('#ff8fb1'), ...Array(taste).fill('#8fe0c4')], n = scoops.length, base = 232;
    return `<svg class="tower" viewBox="0 0 60 262" aria-hidden="true">
      <polygon points="14,${base} 46,${base} 30,${base + 28}" fill="#eab266" stroke="#2b2140" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M20,${base + 4} L33,${base + 20} M40,${base + 4} L27,${base + 20}" stroke="#b97a35" stroke-width="1.5"/>
      ${scoops.map((c, i) => `<g class="${fresh && i === n - 1 ? 'scoop new' : 'scoop'}"><circle cx="${30 + (i % 2 ? 3 : -3)}" cy="${base - 10 - i * 22}" r="15" fill="${c}" stroke="#2b2140" stroke-width="2.5"/>
        <circle cx="${24 + (i % 2 ? 3 : -3)}" cy="${base - 16 - i * 22}" r="3" fill="#fff" opacity="0.7"/></g>`).join('')}
      ${n === 10 ? `<circle cx="27" cy="${base - 10 - 10 * 22 + 4}" r="7" fill="#e85f8a" stroke="#2b2140" stroke-width="2.5"/><path d="M27,${base - 233} q4,-12 12,-10" fill="none" stroke="#2b2140" stroke-width="2.5" stroke-linecap="round"/>` : ''}
    </svg>`;
  }
  let draft = null; // { slot, texture, taste, respin, note }
  const cones = (key, value) => `<div class="cones" role="group" aria-label="${esc(t(key))}">${[1, 2, 3, 4, 5].map((n) =>
    `<button type="button" class="cone${n <= value ? ' on' : ''}" data-act="rate-set" data-key="${key}" data-v="${n}" aria-label="${esc(t('outOf5', { n }))}" aria-pressed="${n === value}">🍦</button>`).join('')}<b aria-hidden="true">${value || '–'}</b></div>`;
  function drawRate(fresh) {
    const slot = draft.slot, tub = HL.tubs()[slot], m = HL.macros(tub.mix, tub.extras);
    const okToSave = draft.texture && draft.taste;
    view.innerHTML = `
      <a class="back" href="#/">${esc(t('back'))}</a>
      <h1 class="title">${esc(t('rateTitle', { n: slot + 1 }))}</h1>
      <section class="card"><p class="mixname">${esc(mixName(tub.mix, tub.extras))}</p>
        ${HL.macroBar(m)}
        <details class="what"><summary>${esc(t('contents'))}</summary>${HL.contents([...(tub.mix || []), ...(tub.extras || [])])}</details>
        <p class="row end"><button type="button" class="btn small ghost" data-act="copy-macros" data-text="${esc(HL.copyLine(slot, m))}">📋 ${esc(t('copyMacros'))}</button>
          ${HL.shareBtn('tub-share', ` data-slot="${slot}"`)}</p></section>
      <section class="card rate">
        <div class="rate-main"><div><h2>${esc(t('texture'))}</h2>${cones('texture', draft.texture)}
          <h2>${esc(t('taste'))}</h2>${cones('taste', draft.taste)}
          <label class="check"><input type="checkbox" id="rateRespin"${draft.respin ? ' checked' : ''}> <span>${HL.nowrap(t('respin'))}</span></label></div>
          ${tower(draft.texture, draft.taste, fresh)}</div>
        <label class="field">${esc(t('note'))}<textarea id="rateNote" rows="2" placeholder="${esc(t('notePh'))}">${esc(draft.note)}</textarea></label>
      </section>
      <div class="actions">
        ${okToSave ? '' : `<p class="muted center">${esc(t('pickBoth'))}</p>`}
        <button type="button" class="btn block" data-act="rate-save"${okToSave ? '' : ' disabled'}>⭐ ${esc(t('saveRating'))}</button>
        <button type="button" class="btn small ghost" data-act="tub-empty" data-slot="${slot}">🗑 ${esc(t('skipRating'))}</button>
      </div>`;
    // The note and the RE-SPIN box are kept in the draft as they change, so they survive leaving the screen.
    document.getElementById('rateNote').addEventListener('input', () => { keepInputs(); rateBusy(); });
    document.getElementById('rateRespin').addEventListener('change', () => { keepInputs(); rateBusy(); });
    rateBusy();
  }
  const keepInputs = () => {
    draft.respin = !!document.getElementById('rateRespin')?.checked;
    draft.note = document.getElementById('rateNote')?.value ?? draft.note;
  };
  // A rating started but not saved lives only in memory: no update reload while it lasts.
  const rateBusy = () => HL.busy(!!draft && !!(draft.texture || draft.taste || draft.respin || draft.note.trim()), 'rate');
  // Emptying the tub without rating it drops the draft too.
  const emptyTub = acts['tub-empty'];
  acts['tub-empty'] = (el, e) => {
    emptyTub(el, e);
    if (draft && HL.tubs()[draft.slot]?.state !== 'spun') { draft = null; HL.busy(false, 'rate'); }
  };
  routes.rate = {
    tab: 'home',
    render(arg) {
      const slot = +arg - 1, tub = HL.tubs()[slot];
      if (!tub || tub.state !== 'spun') { HL.go('#/'); return; }
      const fresh = !draft || draft.slot !== slot;
      if (fresh) draft = { slot, texture: 0, taste: 0, respin: false, note: '' };
      HL.busy(true, 'screen'); // rating a tub: no update reload until the player leaves this screen
      drawRate();
      if (fresh) HL.say('rateIntro');
    },
  };
  acts['rate-set'] = (el) => {
    keepInputs();
    draft[el.dataset.key] = +el.dataset.v;
    const y = window.scrollY; drawRate(true); window.scrollTo(0, y);
  };
  acts['rate-save'] = () => {
    if (!draft?.texture || !draft?.taste) return;
    keepInputs();
    const slot = draft.slot, tub = HL.tubs()[slot];
    const m = HL.macros(tub.mix, tub.extras);
    const entry = {
      at: new Date().toISOString(), mix: tub.mix, extras: tub.extras || [], filledAt: tub.filledAt,
      macros: { kcal: HL.r0(m.kcal), protein: HL.r0(m.protein), carbs: HL.r0(m.carbs), fat: HL.r0(m.fat) },
      texture: draft.texture, taste: draft.taste, respin: draft.respin, note: draft.note.trim(),
    };
    const before = readLog(), score = (entry.texture + entry.taste) / 2;
    const record = before.length > 0 && score > Math.max(...before.map((e) => (e.texture + e.taste) / 2));
    store.set('log', [entry, ...before].slice(0, 500));
    HL.setTub(slot, { state: 'empty' });
    const seen = store.get('badges', []), fresh = earned().filter((b) => !seen.includes(b.id));
    if (fresh.length) store.set('badges', [...seen, ...fresh.map((b) => b.id)]);
    draft = null;
    justRated = entry.at;
    // A tub finished and rated is his big win: the fanfare that ends on his jingle, then his line (it waits). Below 3, his sad slide.
    if (score < 3) play('sad'); else { play('win'); sprinkles(); }
    HL.go('#/history');
    setTimeout(() => {
      HL.say(record ? 'record' : score >= 4.5 ? 'rateTop' : score < 3 ? 'rateLow' : 'rateMid');
      if (record) HL.fx?.reward({ emoji: '🏆', title: t('newRecord'), lines: [t('recordLine', { s: score1(score) }), ...fresh.map((b) => `${b.icon} ${t(b.name)}`)] });
      else if (fresh.length) HL.fx?.reward({ emoji: fresh[0].icon, title: t('newBadge'), lines: fresh.map((b) => t(b.name)) });
      HL.busy(false, 'rate'); // saved, and a reward card (if any) holds a waiting update until it closes
    }, 80);
  };
  // A burst of sprinkles over the screen.
  function sprinkles() {
    const box = Object.assign(document.createElement('div'), { className: 'sprinkles' });
    const colors = ['#ff8fb1', '#8fe0c4', '#ffe9a8', '#bfe6ff', '#d9a8ff'];
    for (let i = 0; i < 36; i++) {
      const s = document.createElement('i');
      s.style.cssText = `left:${Math.random() * 100}%;background:${colors[i % colors.length]};animation-delay:${(Math.random() * 0.5).toFixed(2)}s;transform:rotate(${Math.floor(Math.random() * 180)}deg)`;
      box.append(s);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 2600);
  }
  HL.sprinkles = sprinkles;

  // ---------- history ----------
  // Right after a rating, the history opens on that tub with its Share button, until the player leaves the history.
  let justRated = null;
  addEventListener('hashchange', () => { if (!/^#\/history/.test(location.hash)) justRated = null; });
  const justCard = (log) => {
    const e = log[0]; if (!justRated || e?.at !== justRated) return '';
    return `<section class="card just-rated"><div><span class="muted">${esc(t('justRated'))}</span><b>${esc(mixName(e.mix, e.extras))}</b></div>
      <span class="score">${fmt1((e.texture + e.taste) / 2)}<small>/5</small></span>${HL.shareBtn('log-share', ' data-i="0"')}</section>`;
  };
  const MEDAL = ['🥇', '🥈', '🥉'];
  routes.history = {
    tab: 'history',
    render() {
      const log = readLog(), rank = ranking();
      if (!log.length) {
        view.innerHTML = `<h1 class="title">🏆 ${esc(t('ranking'))}</h1><section class="hero"><div class="mascot">${HL.mascot('mix')}</div><div class="bubble kit-bubble" data-tail="left">${esc(t('noHistory'))}</div></section>`;
        return;
      }
      view.innerHTML = `
        <h1 class="title">🏆 ${esc(t('ranking'))}</h1>
        ${justCard(log)}
        <p class="muted hint">${esc(t('rankingHint'))}</p>
        <div class="list">${rank.map((g, i) => `<article class="card rank${i < 3 ? ` top${i + 1}` : ''}">
          <div class="rank-head"><span class="medal">${MEDAL[i] || `#${i + 1}`}</span><h2>${esc(mixName(g.mix, g.extras))}</h2><span class="score">${score1(g.score)}<small>/5</small></span></div>
          <p class="rank-sub">${esc(t('texture'))} ${score1(g.texture)} · ${esc(t('taste'))} ${score1(g.taste)} · ${esc(g.n === 1 ? t('once') : t('times', { n: g.n }))} · ${esc(t('lastTime', { d: HL.dateFmt(g.last, { day: 'numeric', month: 'short' }) }))}</p>
          <p class="rank-sub">${esc(HL.macroLine(HL.macros(g.mix, g.extras)))}</p>
          <details class="what"><summary>${esc(t('contents'))}</summary>${HL.contents([...g.mix, ...g.extras])}</details>
          <p class="row end"><button type="button" class="btn small mint" data-act="hist-repeat" data-i="${i}">🔁 ${esc(t('repeat'))}</button></p>
        </article>`).join('')}</div>
        ${badgeStrip()}
        <h2 class="sec">🔬 ${esc(t('insights'))}</h2>
        <p class="muted hint">${esc(t('insightsHint'))}</p>
        ${insights().map((x) => `<h3 class="sub">${esc(t(x.g))}</h3><ul class="card diary insight">${x.rows.map((r) => `<li><div><b>${esc(r.label)}</b>
          <span class="muted">${esc(r.n === 1 ? t('tubs1') : t('tubsN', { n: r.n }))} · ${esc(t('texture'))} ${score1(r.texture)} · ${esc(t('taste'))} ${score1(r.taste)}${r.respin ? ` · ${esc(t('respinPct', { p: Math.round(r.respin * 100) }))}` : ''}</span></div>
          <span class="score${r.n < 2 ? ' few' : ''}">${score1(r.score)}</span></li>`).join('')}</ul>`).join('')}
        <h2 class="sec">📓 ${esc(t('diary'))}</h2>
        <ul class="card diary">${log.map((e, i) => `<li><div><b>${esc(mixName(e.mix, e.extras))}</b>
          <span class="muted">${esc(HL.dateFmt(e.at))} · ${esc(t('texture'))} ${e.texture} · ${esc(t('taste'))} ${e.taste}${e.respin ? ` · ${esc(t('respinShort'))}` : ''} · ${e.macros?.kcal ?? '?'} kcal</span>
          ${e.note ? `<em>«${esc(e.note)}»</em>` : ''}</div>
          <span class="diary-acts"><button type="button" class="icon-btn" data-act="log-share" data-i="${i}" aria-label="${esc(t('share'))}" title="${esc(t('share'))}">📤</button>
          <button type="button" class="x icon-btn" data-act="hist-del" data-i="${i}" aria-label="${esc(t('delRating'))}" title="${esc(t('delRating'))}">✕</button></span></li>`).join('')}</ul>`;
    },
  };
  acts['hist-repeat'] = (el) => { const g = ranking()[+el.dataset.i]; if (g) HL.startBuild(g.mix); };
  acts['hist-del'] = (el) => {
    if (!confirm(t('delAsk'))) return;
    const log = readLog(); log.splice(+el.dataset.i, 1); store.set('log', log);
    HL.route();
  };
})();
