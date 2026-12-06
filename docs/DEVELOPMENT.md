# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `app.json`: what the app is (names, colours, URLs, the `heladero` storage prefix, birthday, costume anchors, backup keys). `node kit/tools/app-json.mjs --write` rewrites the generated head tags, manifest fields and README header from it.
- `kit/`: the RV Labs kit, a vendored copy from [rvlabs-skeleton](https://github.com/grojasv/rvlabs-skeleton) (its `docs/KIT.md` explains every module). Never edit it here: sync it from the skeleton with `node scripts/sync.mjs ../heladero-loco`.
- `index.html`, `style.css`, `app.js`: the shell, the core and the tubs screen. `app.js` configures the kit (languages, footer, What's new, updates, costumes).
- `builder.js`, `spin.js`, `history.js`, `more.js`: the feature screens.
- `fx.js`: effects only (the intro through `Kit.intro.play`, flying ingredients, rolling numbers, the reward card, and the secrets through `Kit.secrets`).
- `mascot.js`: El Heladero Loco (SVG). `sound.js`: effects and voice.
- `data/`: ingredients, recipes, guides, the mascot's lines and What's new (`news.json`).
- `scripts/`: `make-icons.mjs` (app icons and `docs/mascot.svg` from the mascot, by the kit's shared recipe: `kit/tools/icons.mjs`), `validate.mjs` (data, version and shell checks), `test-browser.mjs` (the app in real Chrome), `test-phone.mjs` (emulated iPhone and Android, touch only; `--live <url>` for the smoke check after a release) and `serve.mjs` (a small local server).
- `docs/`: the README images (`mascot.svg`, `phones.png`), this page and `PHONE-CHECK.md` (what only a real phone can confirm).

## Run locally
```bash
npm start    # or: python3 -m http.server 8767
```
Then open http://localhost:8767/. Add `?intro` to the URL to see the intro again, `?season=halloween` (or `birthday`, `newyear`, `santjordi`, `christmas`, `summer`, `none`) to see a costume.

## Checks
The scripts need only Node and Google Chrome (through `playwright-core`, a dev dependency; the app itself has none).
```bash
npm install       # once
npm test          # validate, the kit check, the app.json check, test-browser, test-phone: before every commit
npm run icons     # rebuilds icons/ and docs/mascot.svg from the mascot
npm run phone:live                                   # after a release: the live site on an emulated iPhone and Android
node kit/tools/costumes.mjs --out /tmp/costumes.png  # every costume on every pose, light and dark: look at it
```

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md). The structure is borrowed from [gym-coach](https://github.com/grojasv/gym-coach).
