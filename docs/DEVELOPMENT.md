# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the shell, the core and the tubs screen.
- `builder.js`, `spin.js`, `history.js`, `more.js`: the feature screens.
- `fx.js`: effects only (the intro, flying ingredients, rolling numbers, the reward card).
- `mascot.js`: El Heladero Loco (SVG). `sound.js`: effects and voice.
- `data/`: ingredients, recipes, guides, the mascot's lines and What's new (`news.json`).
- `scripts/`: `make-icons.mjs` (app icons and `docs/mascot.svg` from the mascot), `validate.mjs` (data, version and shell checks), `test-browser.mjs` (the app in real Chrome) and `serve.mjs` (a small local server).
- `docs/`: the README images (`mascot.svg`, `phones.png`) and this page.

## Run locally
```bash
npm start    # or: python3 -m http.server 8767
```
Then open http://localhost:8767/. Add `?intro` to the URL to see the intro again.

## Checks
The scripts need only Node and Google Chrome (through `playwright-core`, a dev dependency; the app itself has none).
```bash
npm install       # once
npm test          # validate.mjs, then test-browser.mjs: before every commit
npm run icons     # rebuilds icons/ and docs/mascot.svg from the mascot
```

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md). The structure is borrowed from [gym-coach](https://github.com/grojasv/gym-coach).
