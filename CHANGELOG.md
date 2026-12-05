# Changelog

All notable changes to Heladero Loco. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.9.2] — 2026-12-05
### Fixed
- **The ice cream cone in his hand:** on the tubs screen (and in the intro) the cone El Heladero Loco holds swung away from his hand to the top-left corner and back, over his face, every 2.6 seconds, and was half cut off at the corner. The sway animation (a CSS transform) replaced the SVG `translate` that put the cone in his hand; the translate now sits on an outer group (`mascot.js`), so the cone sways in his hand. A browser test checks it in every pose.
- Service worker cache `heladero-loco-0.9.2`.

## [0.9.1] — 2026-12-05
### Fixed
- **Santa hat:** in December the hat on El Heladero Loco no longer pokes up under the header on the tubs screen: he keeps the room the hat needs (measured by the kit), at any text size and in landscape.
- **Larger system text (130 % and 160 %) and landscape:** the macro labels (Proteína, Hidratos…) beside the tub in the builder were cut to "PROTE…"; in a narrow box they now go in lower case, sized to the box, and are always whole. The − and + of every stepper (tubs alike, shopping, Settings) were pushed down and clipped; they now sit centred in their buttons.
- A tap that skips the intro no longer lands on the freezer underneath, however long the finger stays down (kit 1.2).

### Changed
- **RV Labs kit 1.0.0 → 1.2.0** (synced from the skeleton, `kit/` untouched). With it the app drops its own workarounds: the intro uses the kit's `kit-intro` class and hide rule (no `data-class="intro-on"`, no rule of its own in `style.css`), the footer is mounted once and redraws itself on a language change (`before` is a function), the What's new subtitle is the kit's `subtitle` option instead of a line inserted by hand, and the entries keep the app's card look on purpose (`itemClass: 'card'`). The hero mascot reserves the hat's room with `--kit-hat-room-px`.
- `scripts/test.mjs` (in `npm test`): the pure checks, no browser: the backup round trip with the keys in `app.json`, files from 0.5.0 to 0.8.0, another app's file refused, the costume for every season and pose, and the first-visit rule of What's new.
- `scripts/test-phone.mjs` also runs at 160 % text and in landscape at 160 %, checks that macro labels and stepper buttons are whole, and that the Santa hat stays clear of the header.
- Removed three stray screenshots (`zoom-*.png`) from the site's root.
- Service worker cache `heladero-loco-0.9.1`.

## [0.9.0] — 2026-12-05
### Added
- **Seasonal costumes:** El Heladero Loco dresses up on his own: a Santa hat from 1 December to 6 January, a witch hat at Halloween, a party hat on New Year's Day and on the app's birthday (12 November), a rose for Sant Jordi and sunglasses in July and August. The hats sit on his head with the wild hair sticking out, and move with him.
- **Secrets:** tap him five times quickly for his dance and a secret line (new lines in ES, CA and EN). A long press on the version in the footer, or the Konami code on a keyboard, starts a party. Never while you are filling, spinning or rating a tub.
- **Backup:** before an import the app now shows what the file holds (ratings, tubs, your recipes and ingredients) and asks. On a phone, export opens the share sheet. The copy now also keeps the sound setting. Files exported by earlier versions still import as they are; a file from another app is refused.
- **Install help for each phone:** on an iPhone the footer explains Share, then "Add to Home Screen"; elsewhere, the browser menu.
- `npm test` also runs the app on emulated phones (an iPhone and an Android, by touch only), checks the shared kit copy and `app.json`. `docs/PHONE-CHECK.md` lists what only a real phone can confirm.

### Changed
- The shared parts now come from the **RV Labs kit** (`kit/`, version 1.0.0, a copy synced from the skeleton and never edited here): the intro decision, updates, install, languages, What's new and the changelog page, the footer, backup, costumes and secrets. The app looks and behaves as before, apart from what is listed here.
- `app.json` says what the app is (names, colours, URLs, storage prefix `heladero`), and the page tags, the manifest and the README header are checked against it. The manifest description now names El Heladero Loco, like the page's; the README pitch is the link preview's English line.
- Footer: the version is plain text and only "Novedades" is a link.
- The intro no longer plays with reduced motion, even with `?intro` (the RV Labs rule).

### Fixed
- With larger system text, the CA/ES/EN switch was cut at the right edge, and the macro labels in the builder overflowed their boxes.
- Service worker cache `heladero-loco-0.9.0`.

## [0.8.0] — 2026-12-05
### Added
- **What's new:** a short page for players, in El Heladero Loco's own words, in ES, CA and EN (`data/news.json`). The footer now reads "Heladero Loco v0.8.0 · Novedades" and leads there, with a pink dot when there is news you have not seen. This technical changelog is one tap further, at the bottom of that page.

### Fixed
- **Updates arrive by themselves.** The app looks for a new version each time it comes back to the screen, and when one takes over it reloads once. Never on the very first install, and never while you are in the middle of something: filling a tub, the machine step, rating a tub (even if you step away from it half done), the shopping counts, a form with something typed in it, or a new record or badge card. It waits until that is done, so nothing you saved or typed is lost. After an update, El Heladero Loco says which version is running.
- **Intro:** it is now decided before the screen first draws, so the freezer no longer flashes for a moment before the lab doors close over it. The intro itself is the same: once per app open, on the tubs screen only, tap to skip.
- Service worker cache `heladero-loco-0.8.0`.

## [0.7.4] — 2026-12-05
### Changed
- Nothing changes in the app itself: this release is about the tools behind it.
- The service worker cache is now named after the version, `heladero-loco-0.7.4`, so every release gets a fresh cache. Old caches are still deleted.
- The app icons are drawn by Google Chrome instead of uv and resvg, and the same script now also makes the README mascot. The icons look the same.

### Added
- `npm test`: the data checks, plus one version in the app, the changelog and the cache name, every offline file present and the page tags. Then a test in a real browser that opens every screen at phone sizes, light and dark.

## [0.7.3] — 2026-12-05
### Changed
- The **RV Labs** link in the footer and the README now goes straight to https://rvlabs.app/, the site's new address.
- Service worker cache `heladero-loco-v11`.

## [0.7.2] — 2026-12-04
### Changed
- **Link preview in English:** the card (`icons/og.png`) and its `og:description` now say "Build protein ice cream tubs for the Ninja CREAMi, count the macros, rate the mix." The image URL carries `?v=2` so chat apps fetch the new card.
- Service worker cache `heladero-loco-v10`.

## [0.7.1] — 2026-12-04
### Changed
- **Intro:** it now plays each time you open the app, not once a day, and only on the tubs screen. It is shorter, about 2 seconds. Tap to skip, as before.

### Added
- A link preview card with El Heladero Loco for when you share the app, and an **RV Labs** link next to the version.
- The README has a new look, with screenshots. The technical notes moved to `docs/DEVELOPMENT.md`.

## [0.7.0] — 2026-11-13
### Added
- **Intro:** once a day, the lab doors slide open, El Heladero Loco pops up and the name drips in. Tap to skip.
- **The home screen is a freezer:** tubs sit on frosty shelves with icicles and drifting mist. Ready tubs glow.
- **Tubs show what is inside:** swirls in the colours of the ingredients, and nuts or nut cream as toppings.
- **Livelier builder:** ingredients fly from the fridge into the tub and splash, the numbers roll, and the mascot's face reacts to the mix.
- **The machine:** a panel with the lit program, a blade that comes down, a rumble (and a vibration on the phone), then the finished tub with its swirl.
- **Scoop tower** when you rate, a **new record** card when a tub beats your best, and **8 badges** in the History tab.
- The mascot blinks, breathes and looks at where you tap. Tap him five times quickly for a dance.

## [0.6.0] — 2026-11-12
### Added
- **What works** in the History tab: the average texture, taste and RE-SPIN share of every tub that had each protein, each flavour, each extra, and with or without a stabiliser. A tub counts whatever the amounts, so small changes to a mix still add up.
- **Backup reminder:** the home screen tells you when 5 ratings have no backup, with the export button right there. Settings shows the date of the last backup.

### Changed
- **Pantry macros now come from ALDI products** (Open Food Facts and FatSecret copies of the labels): soy drink, peanut butter, hazelnut butter, roasted peanuts, roasted hazelnuts and pure cocoa. They keep the "?" until checked against the pack.
- "Crema de pistacho 100%" is now ALDI's **Crema de pistacho y cacahuete**, and "Yogur griego 0%" is now ALDI's **High Protein natural yogurt** (ALDI has no 0% Greek yogurt on record).

## [0.5.1] — 2026-11-12
### Changed
- The overfill warning now fires at the **MAX FILL line, 400 ml**, instead of the full 473 ml of the tub.

## [0.5.0] — 2026-11-12
### Added
- **Recipes tab.** Two starting recipes (R1 Mínima, marked untested, and R2 Whey estándar), plus your own: "Guardar como receta" in the builder. One tap loads a recipe into the first empty tub.
- **Shopping list:** choose how many tubs of each recipe and get the total of every ingredient, with a copy button.
- **Pantry editor:** correct any ingredient from your own label, add new ingredients (for example a peanut and pistachio cream), or hide the ones you don't use.
- **Guides and fixes:** the process step by step, two layers, crumbly texture, how to add extras, a batch without washing the blender, and the freezer.
- **Settings:** number of tubs (7 by default), freezing hours, sound, and a **backup**: export everything to a file and import it back.

## [0.4.0] — 2026-11-12
### Added
- **Rate a tub** after eating it: texture and taste from 1 to 5, whether it needed a RE-SPIN, and an optional note. Saving it empties the tub.
- **History tab with a mix ranking:** every mix you have tried, sorted by its average score, with how many times you made it and its macros.
- **Repeat:** one tap loads a ranked mix into the first empty tub. Your top 3 mixes also show as starting points in the builder.
- **Diary:** every rated tub by date, with its scores and note.

## [0.3.0] — 2026-11-12
### Added
- **The freezer wait.** A freezing tub shows how long is left and when it will be ready. When the time is up it sparkles, chimes and El Heladero Loco tells you.
- **The machine step.** A ready tub shows the program (LIGHT ICE CREAM), the RE-SPIN tip and the EXTRAS step.
- **Extras:** add nut creams or nuts and see the final macros next to the base ones.
- **Copy macros** as one line, for example `Tarrina 3 · 372 kcal · P 49 · C 15 · G 12`.
- You can spin a tub before its time, or empty it, from its own screen.

## [0.2.0] — 2026-11-12
### Added
- **Fill a tub.** Tap an empty tub to open the fridge, tap ingredients in, and set the amounts with − and +.
- **Live macros** for the whole tub (kcal, protein, carbs, fat), computed from label data per 100 g or 100 ml.
- **A pantry of 14 ingredients:** soy drink, the two BigSupps proteins with their flavours, banana, xanthan gum, salt, Greek yogurt, Maizena Potax, cocoa, and the nut creams and nuts. A "?" marks a value that is generic and not from your product's label.
- **Warnings:** when the mix is more than the tub holds (473 ml), and when a protein has no stabiliser and may split into two layers.
- **Identical tubs:** fill several empty tubs with the same mix in one go, or start from another tub's mix.

## [0.1.0] — 2026-11-12
### Added
- **The shell.** An installable app (PWA) in ES / CA / EN, with light and dark looks and this changelog inside the app.
- **El Heladero Loco**, the mad-scientist mascot, with four poses and his own lines, spoken aloud.
- **Soft sounds**, all made in the browser, with one mute button for sounds and voice.
- **The tubs screen:** 7 tubs, each one shown as empty, freezing, ready or to rate.
