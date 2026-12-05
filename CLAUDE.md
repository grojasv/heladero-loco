# Heladero Loco: project rules

Phone-first app to build protein ice cream tubs for the Ninja CREAMi NC302EU: ingredients → macros → freezer → machine → rating. El Heladero Loco (a cartoon mad-scientist ice cream maker) is the mascot, with voice and soft sounds. Plain HTML/CSS/JS, no build step, GitHub Pages under `/heladero-loco/` (relative paths only). The plan, decisions and data schemas are in `SPEC.md`. Structure borrowed from `grojasv/gym-coach`.

## Files
- `index.html`, `style.css`: the shell and the retro ice cream lab look (tokens on `:root`, light and dark).
- `app.js`: the core as `window.HL` (storage, languages, data, pantry, macros, tubs, router, mascot lines) and the tubs screen. **`VERSION` here must match `CHANGELOG.md` and `CACHE` in `sw.js`.**
- Feature screens register themselves on `HL` (`HL.routes`, `HL.acts`, `HL.tabs`): `builder.js` (fill a tub), `spin.js` (freezing, machine, extras), `history.js` (rating, ranked history), `more.js` (recipes, shopping, pantry, guides, settings).
- `fx.js`: effects only (intro, flying ingredients, rolling numbers, reward card, mascot eyes and dance). Never changes data; everything is skipped with `prefers-reduced-motion`. `?intro` in the URL forces the intro.
- `mascot.js`: the mascot as SVG (`Heladero.svg(pose)`, `Heladero.head()`), UMD so `scripts/make-icons.mjs` can reuse it.
- `sound.js`: `Sound.play(name)` (Web Audio, no files) and `Sound.speak(text, lang)` (Web Speech). One mute for both.
- `data/ingredients.json`, `data/recipes.json`, `data/guides.json`, `data/lines.json`: all the content. Schemas are in `SPEC.md`.
- `data/news.json`: What's new (`#/news`, from the footer), for players, in the mascot's voice, newest first. Add an entry only when a player would notice the change; its `version` must be in `CHANGELOG.md`. The technical `CHANGELOG.md` is shown at `#/changelog`, linked from What's new.
- `raw/`: Guille's private source material (a Gemini chat). **Gitignored. Never commit or publish it.**

## Content rules
- **ES is the source language.** CA (natural Catalan) and EN are translations. Every user-facing string has all 3.
- Mascot lines are spoken by text-to-speech: under about 12 words, no emoji, no symbols.
- **Macros are computed from `per100` label data, never typed as totals.** Every ingredient names its `source`; a value not read from the product's own label has `confirmed: false` and shows a "?".
- Ingredients and recipes have stable numbers (`I<n>`, `R<n>`): never reused or renumbered.
- No nutrition or medical claims.
- `npm test` must pass before every commit: `scripts/validate.mjs` (data, version, cache name, shell files, tags) and `scripts/test-browser.mjs` (real Chrome through playwright-core; `npm install` once). Every new screen gets a browser test.

## Shell
- PWA: `manifest.webmanifest` + `sw.js` (network-first). New files go in `SHELL`.
- Updates: `app.js` checks for a new `sw.js` whenever the app comes back to the screen and reloads once when a new version takes over, never on the first install and never while busy. Anything that holds unsaved input calls `HL.busy(true, name)` … `HL.busy(false, name)`; the name `'screen'` is dropped on every route change (filling a tub, the machine, rating, a form with something typed in it).
- Icons and `docs/mascot.svg`: `npm run icons` (`scripts/make-icons.mjs`, Google Chrome through playwright-core). Never edit them by hand; look at them after.
- All data on the phone is in `localStorage` under `heladero.*`; settings has export and import.
- Check 320×568 and 390×844, light and dark, after any UI change. Run with `npm start` (port 8767) or `python3 -m http.server 8767`.
- Release, all in the same commit as the change: `VERSION` in `app.js`, a new section on top of `CHANGELOG.md` (Keep a Changelog + SemVer, `## [x.y.z] — YYYY-MM-DD`) and `CACHE` in `sw.js` = `heladero-loco-<version>`. `validate.mjs` checks all three match.
- Tooling is Node and Google Chrome only: no uv, no Python tools.
- Commits use the GitHub noreply email (repo-local git config), never a work address.
