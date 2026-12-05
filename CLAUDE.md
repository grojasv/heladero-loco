# Heladero Loco: project rules

Phone-first app to build protein ice cream tubs for the Ninja CREAMi NC302EU: ingredients → macros → freezer → machine → rating. El Heladero Loco, a soft-serve swirl with lab goggles and a tasting spoon, is the mascot, with voice and soft sounds. Plain HTML/CSS/JS, no build step, GitHub Pages under `/heladero-loco/` (relative paths only). The plan, decisions and data schemas are in `SPEC.md`. Structure borrowed from `grojasv/gym-coach`.

## The RV Labs kit (read first)
- `kit/` is the **RV Labs kit**, a vendored copy from the skeleton (github.com/grojasv/rvlabs-skeleton, `docs/KIT.md` there). **Never edit anything in `kit/`**: `node kit/tools/check.mjs` (in `npm test` and CI) fails on any change. A kit fix is made in the skeleton, released, then synced here with `node scripts/sync.mjs ../heladero-loco` from the skeleton; then add any new kit file to `SHELL` in `sw.js` and release.
- **`app.json` is the source** of what the app is: id, names, mascot, pitch, description, colours, URLs, storage prefix (`heladero`, never renamed), birthday, the costume anchors and the backup keys. Edit it, then `node kit/tools/app-json.mjs --write`; never edit between the `<!-- app.json -->` markers in `index.html` and `README.md`.
- The kit does the intro decision, updates, install, languages, What's new and the changelog page, the footer, backup (in Settings), seasonal costumes and the secrets. `app.js` configures it (`Kit.config`, `Kit.i18n`, `Kit.footer`, `Kit.news`, `Kit.update`, `Kit.season`), `fx.js` plays the intro and wires the secrets, `more.js` the backup.
- Costumes: after changing the mascot or `costume`, run `node kit/tools/costumes.mjs --out /tmp/costumes.png` and look at every season and pose, light and dark.

## Files
- `index.html`, `style.css`: the shell and the retro ice cream lab look (tokens on `:root`, light and dark). `style.css` loads after `kit/kit.css` and restyles the kit where needed. The hero mascot keeps room for a seasonal hat with `padding-top: var(--kit-hat-room-px, 0px)` (kit 1.2).
- `app.js`: the core as `window.HL` (storage, languages, data, pantry, macros, tubs, router, mascot lines) and the tubs screen. **`VERSION` here must match `CHANGELOG.md` and `CACHE` in `sw.js`.**
- Feature screens register themselves on `HL` (`HL.routes`, `HL.acts`, `HL.tabs`): `builder.js` (fill a tub), `spin.js` (freezing, machine, extras), `history.js` (rating, ranked history), `more.js` (recipes, shopping, pantry, guides, settings).
- `fx.js`: effects only (intro, flying ingredients, rolling numbers, reward card, mascot eyes and dance). Never changes data; everything is skipped with `prefers-reduced-motion`. `?intro` in the URL forces the intro (reduced motion still wins); `?season=christmas` or `?season=none` forces a costume.
- `mascot.js`: the mascot as SVG (`Heladero.svg(pose)`, `Heladero.head()`), UMD so `scripts/make-icons.mjs` can reuse it.
- `sound.js`: `Sound.play(name)` and `Sound.speak(text, lang)`. **Moments only, never ordinary taps** (CONVENTIONS § 14 in the skeleton). The kit's palette (`kit/sound.js`, kit 1.3): his **jingle** (`app.json` `sound`: an ice-cream van's chime with a mad squeak on top, `chime` timbre) when he is tapped and when a mix lands on the fill line, `win` (ends on the jingle) for a tub rated 3 or more, `error` for too much mix or no empty tub, `success`, `notice`; plus his own lab effects synthesised here (`frost`, `whirr`, `sad`). One AudioContext (the kit joins this file's master gain), one mute for sounds, voice and vibration, nothing before the first tap. A line waits for the sound of its moment (`Sound.left()`): jingle first, then the line.
- Share cards (`kit/share.js`): `HL.shareCard(tub)` in `history.js` (the name, the rating or the protein, the main ingredients, the extras, the macros per tub), opened with `Kit.share.open`; the 📤 button beside Copy macros on the tub, machine and rating screens, on the just-rated card in the history and on every entry of the diary. The card's text keeps each number with its unit (`\u00a0`).
- **The voice** (`docs/SPEECH.md` in the skeleton): Spanish is recorded with Piper (`speech/config.json`: `es_ES-sharvard-medium`, speaker 0, speed 1.15), one clip per sentence in `speech/es/` and `speech/manifest.json`; Catalan and English use the phone's voice. **Change a line in `data/lines.json`, run `npm run speech`** and commit `speech/` (`npm test` fails on a sentence with no clip; on GitHub `.github/workflows/speech.yml` records it too). Spoken text is whole lines of `data/lines.json` (`speech/phrases.mjs`). The voice picker is in Settings.
- `data/ingredients.json`, `data/recipes.json`, `data/guides.json`, `data/lines.json`: all the content. Schemas are in `SPEC.md`.
- `data/lines.json` pool `secret`: what he says after five quick taps.
- `data/news.json`: What's new (`#/news`, from the footer), for players, in the mascot's voice, newest first. Add an entry only when a player would notice the change; its `version` must be in `CHANGELOG.md`. The technical `CHANGELOG.md` is shown at `#/changelog`, linked from What's new.
- `raw/`: Guille's private source material (a Gemini chat). **Gitignored. Never commit or publish it.**

## Content rules
- **ES is the source language.** CA (natural Catalan) and EN are translations. Every user-facing string has all 3.
- Mascot lines are spoken by text-to-speech: under about 12 words, no emoji, no symbols.
- **Macros are computed from `per100` label data, never typed as totals.** Every ingredient names its `source`; a value not read from the product's own label has `confirmed: false` and shows a "?".
- Ingredients and recipes have stable numbers (`I<n>`, `R<n>`): never reused or renumbered.
- No nutrition or medical claims.
- `npm test` must pass before every commit: `scripts/validate.mjs` (data, version, cache name, shell files, tags), `scripts/test.mjs` (pure checks, no browser: backup round trip with the `app.json` keys and old files, costumes per season and pose, What's new first visit), `kit/tools/check.mjs` (the kit copy is untouched), `kit/tools/app-json.mjs` (app.json and every place that repeats it), `scripts/test-browser.mjs` (real Chrome through playwright-core; `npm install` once) and `scripts/test-phone.mjs` (emulated iPhone and Android, touch only; text at 130 % and 160 %, landscape, the Santa hat clear of the header). Every new screen gets a browser test. `.github/workflows/test.yml` (the skeleton's, unchanged) runs the same on every push.

## Shell
- PWA: `manifest.webmanifest` + `sw.js` (network-first). New files go in `SHELL`.
- Updates (`Kit.update`): the app checks for a new `sw.js` whenever it comes back to the screen and reloads once when a new version takes over, never on the first install and never while busy. Anything that holds unsaved input calls `HL.busy(true, name)` … `HL.busy(false, name)`; the name `'screen'` is dropped on every route change (filling a tub, the machine, rating, a form with something typed in it).
- Icons and `docs/mascot.svg`: `npm run icons` (`scripts/make-icons.mjs`, Google Chrome through playwright-core). Never edit them by hand; look at them after.
- All data on the phone is in `localStorage` under `heladero.*` (`HL.store` = `Kit.store('heladero')`). Settings has export and import (`Kit.backup`, the keys in `app.json` `backup`); files from 0.5.0 to 0.8.0 still import. A new key that matters goes into `backup.keys`.
- Check 360×640 (the smallest supported screen) and 390×844, light and dark, after any UI change; below 360×640 nothing is tested. Run with `npm start` (port 8767) or `python3 -m http.server 8767`.
- After a release is live: `npm run phone:live` (the smoke check in an emulated iPhone and Android), and the hand checks in `docs/PHONE-CHECK.md`.
- Release, all in the same commit as the change: `VERSION` in `app.js`, a new section on top of `CHANGELOG.md` (Keep a Changelog + SemVer, `## [x.y.z] — YYYY-MM-DD`) and `CACHE` in `sw.js` = `heladero-loco-<version>`. `validate.mjs` checks all three match. `node kit/tools/release.mjs --minor --note "…"` bumps all three at once.
- Kit updates by themselves: `.github/workflows/kit-update.yml` (the skeleton's, never edited here; `sync.mjs --workflow` updates it) syncs a newer kit daily, bumps the patch version and pushes only when `npm test` passes. So keep the version in those three places and `npm test` green on GitHub's runner.
- Tooling is Node and Google Chrome only: no uv, no Python tools.
- Commits use the GitHub noreply email (repo-local git config), never a work address.
