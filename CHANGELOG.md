# Changelog

All notable changes to Heladero Loco. Format: [Keep a Changelog](https://keepachangelog.com/), versions: [SemVer](https://semver.org/). New feature = minor, fix or content tweak = patch.

## [0.13.4] — 2026-12-07
### Fixed
- The app's name in the top bar takes a tap of 44 × 44 (the kit's `kit-tap`, kit 1.6.1); nothing drawn or moved.
- `validate.mjs`: the og:url check reads app.json `url` instead of the address written out.
- Service worker cache `heladero-loco-0.13.4`.

## [0.13.3] — 2026-12-07
### Changed
- **Kit 1.6.1** (from 1.5.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `heladero-loco-0.13.3`.

## [0.13.2] — 2026-12-07
### Changed
- New address: https://heladero.rvlabs.app/ (the old one redirects; data saved at the old address stays there). Kit 1.5.1.
- Service worker cache `heladero-loco-0.13.2`.

## [0.13.1] — 2026-12-07
### Changed
- **Kit 1.5.0** (from 1.4.0): one language switch, one first-open rule and one speech bubble for every RV Labs app ([the skeleton's docs/KIT.md, «Upgrading from 1.4.0 to 1.5.0»](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md)).
- **The language switch is the kit's:** `L.switcher` builds CA · ES · EN into an empty `<div class="langs kit-langs">`, each a 44 × 44 tap (ES was 40 px wide). The app's own button rules (the `::after` tap bands, the corner rules, ES's `min-width`, the narrow-screen padding) are gone; the joined pill with the mint pressed language is kept with the kit's tokens (`--kit-langs-gap: 0`, `--kit-langs-on-bg: var(--mint)`, the 2 px hard shadow).
- **«Heladero Loco» keeps one line:** the switch is 136 px now, so below 375 px the name shrinks a little with the screen (`clamp(16px, 15vw − 34px, 1.45rem)`) instead of wrapping onto two lines; nothing changes from 375 px up.
- **The first open follows the phone:** the first of Catalan, Spanish or English in the phone's language list, else English (a phone in another language opened in Spanish before).
- **The speech bubble is the kit's** (`kit-bubble`, `data-tail="left"`) on the freezer and on the empty ranking: its tail is joined to the outline (no seam) and stays on the Heladero's mouth whether the line takes one line or three, with or without a seasonal hat. The hero is a grid whose middle row runs from his mouth to his feet (the mouth is 57.5 % of his width above them) and the bubble starts there, raised by `--kit-tail-at: 30px`; before, the bubble was centred beside him and its tail sat at a fixed 22 px from its top, so a long line moved it off his mouth. The app's own outline, tail and pop rules are gone; its look is kept with tokens (2.5 px outline, 18 px corners, the hard 3 × 4 px shadow, 10 × 14 px padding).
- `scripts/validate.mjs` checks the switch and the bubble with the kit's `langProblems` and `bubbleProblems`; new browser tests: the tail on his mouth for a short and a long line (360×640 and 390×844, a Santa hat, text at 130 %, the freezer and the ranking), the kit's pop, the top bar on one line at 360 px with text at 130 %; the tap test expects 44 × 44 for CA, ES and EN.
- Service worker cache `heladero-loco-0.13.1`.

## [0.13.0] — 2026-12-06
### Changed
- **Kit 1.4.0** (from 1.3.2): the RV Labs family rules for mascots, icons and the name under the icon ([the skeleton's conventions, § 8](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/CONVENTIONS.md#8-the-mascot)).
- The icon is drawn by the kit's shared recipe (`kit/tools/icons.mjs`): the Heladero's real head, bigger, on one flat mint (`#6bc4a7`, a little deeper than the theme's so the cream swirl stands out), with a thicker outline; no rays and no ring. A maskable set of its own in 192 and 512, fitted inside the safe circle (the ordinary 512 icon was reused as maskable before), and a 32 px PNG favicon.
- `docs/mascot.svg` is in the frame all the RV Labs apps share (238 × 220, the same height, the feet on one line). His sparkles, snowflakes, bubbles and floor shadow are marked `mascot-deco` in `mascot.js`, so the icons leave them out; the drawing itself is unchanged.
- New: on the dark theme the Heladero wears the kit's thin warm rim (`--kit-rim`), so his dark outline no longer sinks into the background: on the hub, the toast, the intro, the reward card and the workbench. Nothing on the light theme. His floor shadow, which could not be seen on dark, is not drawn there.
- The name under the icon stays `Heladero`; an iPhone is now told it too (`apple-mobile-web-app-title`).
- Service worker cache `heladero-loco-0.13.0`.

## [0.12.4] — 2026-12-06
### Fixed
- **Scores in your language:** a score reads «2,5/5» in Spanish and Catalan and «2.5/5» in English, everywhere one shows: the ranking (and its texture and taste), what works, the 🏆 mixes offered when filling a tub, the record card and the share card. The saved ratings are unchanged (plain numbers).
- **The header's buttons are easier to tap:** Sound takes a tap of about 44 px around its 38 px circle; the language buttons take 44 px in height and about 43 px across for CA and EN (they reach into the gap and the edge), 40 px for ES (a little wider than before, as wide as the header allows without pushing «Heladero Loco» onto two lines at 360 px). The pill no longer clips, so its end buttons round their own corners.
- **The Sound button's state for screen readers:** `aria-pressed` said «pressed» while muted on a button named «Sound»; now it is pressed while the sound is on (the fix in the skeleton's docs/KIT.md, «Upgrading from 1.3.1 to 1.3.2»).
- The app's `shelf.blurb` in `app.json` matches the RV Labs website's.
- Service worker cache `heladero-loco-0.12.4`.

## [0.12.3] — 2026-12-06
### Changed
- **Kit 1.3.2** (from 1.3.1), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `heladero-loco-0.12.3`.

## [0.12.2] — 2026-12-06
### Fixed
- **Share any rated tub:** every entry of the history's diary has its own 📤 Share button (the card, as for the tub just rated), beside a delete button that a screen reader now names (it said «✕»). Both are 44 px taps.
- **The share card keeps each number with its unit:** the app passes non-breaking spaces in «280 ml», «45 g», «P 46 g», «Textura 4». (Kit 1.3.1's `wrap()` in `kit/share.js` still breaks at a non-breaking space; once the kit honours them, the card does too.)
- Amounts use a decimal comma in Spanish and Catalan (`0,75 g` of xanthan gum, not `0.75 g`): the fridge, the tub, the machine, the shopping list and the share card.
- Access: the rating cones say «3 de 5» and which one is chosen (they said «3»), in a group named Textura or Sabor, and are at least 40 px; the − and + of Settings and Shopping have names; the steppers are 40 px (were 34); the freezer has a heading for screen readers; the ranked mixes and recipes are `h2` under the page's `h1` (they skipped to `h3`); a visible focus ring for keyboard players.
- RE-SPIN no longer breaks at its hyphen at large text (the machine's step 2 and the rating's tick).
- Words: What's new 0.12.0 in Catalan said «tenc» (now «tinc»); What's new 0.9.2 spoke of «my ice cream in my hand», which no longer fits the soft-serve swirl (now «what I hold»). SPEC.md described the old mascot; README.md now mentions the share card, the voice and jingle, the costumes, the 360 × 640 floor and the self-updating kit.
- Service worker cache `heladero-loco-0.12.2`.

## [0.12.1] — 2026-12-05
### Changed
- **Kit 1.3.1** (from 1.3.0), installed by the kit-update workflow after this app's tests passed with it. What changed: [the skeleton's docs/KIT.md](https://github.com/grojasv/rvlabs-skeleton/blob/main/docs/KIT.md).
- Service worker cache `heladero-loco-0.12.1`.

## [0.12.0] — 2026-12-05
### Changed
- El Heladero Loco is now a vanilla-and-mint soft-serve swirl with lab goggles and a pink tasting spoon. The new mascot has four animated poses and wears the seasonal costumes.
- Service worker cache `heladero-loco-0.12.0`.

## [0.11.0] — 2026-12-05
### Added
- **His jingle** (kit 1.3 `kit/sound.js`, `app.json` `sound`): an ice-cream van's chime with a mad squeak on top, `G5 E5 C5 E5 G5 C6 A5 G5 · G6` at 230 bpm in the `chime` timbre (about 1.4 s). It plays when you tap El Heladero Loco and when a mix lands right on the fill line; a tub rated 3 or more gets the kit's `win` fanfare, which ends on it. Too much mix and no empty tub play the kit's `error`; a protein bomb, a recipe saved, a backup exported and the lid coming off the Ninja play `success`; a tub turning ready and the sound switched on play `notice`. On Android each comes with a short vibration.
- **One context, one mute, never over his voice:** the kit's sounds join `sound.js`'s own Web Audio graph (one AudioContext, one master gain). The 🔊 mute silences the kit's sounds, his effects, his voice and the vibration, and cuts what is playing. Nothing sounds before the first tap. A line waits for the sound of its moment (`Sound.speak` waits `Sound.left()`: the kit's sounds and his own effects), so it is always the jingle first, then the line.
- **Share a tub** (kit 1.3 `kit/share.js`): a 1080×1350 card with El Heladero Loco in today's costume, the mix's name, its rating (or its protein before it is tasted), the four main ingredients with their amounts, the extras, the macros per tub and a RE-SPIN note, with the app's name and address. 📤 Compartir sits beside Copiar macros on a tub in the freezer, at the machine and at the rating, and on the tub you just rated at the top of the history. The card is shown first, then Share (where the phone can) or Save image.
- `.github/workflows/kit-update.yml` (the skeleton's, unchanged): newer kits install themselves when the tests pass.

### Changed
- **RV Labs kit 1.2.1 → 1.3.0** (`kit/sound.js`, `kit/share.js` and `kit/tools/release.mjs` are new; the two modules load in `index.html` and are in `SHELL`).
- **Moments only:** ordinary taps are silent now (a tub, an ingredient, a stepper, a flavour, a rating cone, a recipe, Repeat, delete, the intro skip, Settings). His own tap, tick, plop, pop, jingle, chime and oops effects are gone, replaced by the kit's palette where they marked a moment; he keeps the frost (a tub into the freezer), the Ninja's whirr and the sad slide for a tub rated below 3, which are the lab's character. The five-tap secret plays his jingle and the party the kit's win.
- `scripts/test-browser.mjs`: the sounds (nothing before the first tap, the jingle and its vibration on a tap on him and the line after it, the fill line, too much mix, the rated tub, ordinary taps silent, muted silent and still, no Web Audio) and the share card (a 1080×1350 PNG, not blank, him on it, every word of the longest tub fits in ES/CA/EN, light and dark, with the Santa hat; Save without `navigator.share`; Share with it; the sheet and the just-rated card at 360×640, 130 %, 160 % and landscape). `ONLY=<words>` runs only the tests named so.
- Service worker cache `heladero-loco-0.11.0`.

## [0.10.0] — 2026-12-05
### Added
- **His own recorded voice:** El Heladero Loco now says his lines aloud with a recorded Spanish voice (Piper `es_ES-sharvard-medium`, speaker 0, at 1.15×: the same model as El Titán, much quicker, for a lively, slightly mad ice cream maker). 91 clips, one per sentence, about 1 MB in `speech/es/`, listed in `speech/manifest.json`; they download in the background and play offline. Catalan and English, and anything not recorded, are read by the phone's best voice (a little high and quick, as before). Through `kit/speech.js` (`Sound.speak`).
- **He talks in more places:** when you go back to the freezer by its tab or the name at the top (the greeting in his bubble), when the builder opens, when the mix reaches the fill line or becomes a protein bomb (40 g or more), when you clear it, on a tub that is not ready, at the machine and the rating, when the shopping list opens and when you copy it, when macros are copied, an ingredient is saved or a backup is exported. New lines in ES, CA and EN (`full`, `strong`, `cleared`, `shop`, `listCopied`).
- **Voice picker** in Settings (`Kit.speech.section`): which of the phone's voices reads what is not recorded, with a Try button.
- Nothing is said before your first tap; the mute (🔊 at the top, and in Settings) silences clips and the phone's voice, is remembered, and the app works the same muted. Reduced motion does not silence him.
- `npm run speech` records what is missing (`kit/tools/speech.mjs`, dev dependency `sherpa-onnx-node` 1.13.8); `npm test` checks every Spanish sentence has its clip (`--check`) and runs `scripts/test-speech.mjs` (a recorded line plays its clips, a line without one is read by the phone, nothing before the first tap, the builder and shopping lines, mute). `.github/workflows/speech.yml` records again on GitHub when the lines change.
- The service worker leaves the voice cache (`heladero-loco-speech`) and the clip requests alone; `kit/speech.js` and `speech/manifest.json` are in the shell. `scripts/serve.mjs` serves `.m4a`.

### Changed
- **RV Labs kit 1.2.0 → 1.2.1.** The unseen-news dot is now only `.kit-dot`: the app's own `.dot` rule became `.foot .kit-dot` (same look) and the tests look for `.kit-dot`.
- **The smallest supported screen is 360×640** (640×360 in landscape); 320-wide checks are gone. `scripts/test-browser.mjs` checks every screen at 360×640, 390×844, 412×915, 640×360 and 844×390, light and dark, and with text at 130 % on 360×640 and 160 % on 390×844, set as the phone's text size (the browser's default font size). `scripts/test-phone.mjs` adds an Android at 360×640 (and its 640×360 landscape) and raises the text the same way.
- The body text is `1rem` (was `16px`), so the phone's text size reaches it; the room kept for the bottom nav is in `rem` too, so at 160 % the footer is no longer under it.
- At 160 % text the machine's steps ("Programa LIGHT ICE CREAM") ran off the right edge; they now wrap in their column.
- `app.json` `accept`: `storage-prefix` (the storage names stay `heladero.*`, the owner's decision).
- Service worker cache `heladero-loco-0.10.0`.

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
