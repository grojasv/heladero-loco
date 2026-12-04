# Development

The app is plain HTML, CSS and JavaScript, with no build step.

## Structure
- `index.html`, `style.css`, `app.js`: the shell, the core and the tubs screen.
- `builder.js`, `spin.js`, `history.js`, `more.js`: the feature screens.
- `fx.js`: effects only (the intro, flying ingredients, rolling numbers, the reward card).
- `mascot.js`: El Heladero Loco (SVG). `sound.js`: effects and voice.
- `data/`: ingredients, recipes, guides and the mascot's lines.
- `scripts/`: `make-icons.mjs` (app icons from the mascot) and `validate.mjs` (data checks).
- `docs/`: the README images (`mascot.svg`, `phones.png`) and this page.

## Run locally
```bash
python3 -m http.server 8767
```
Then open http://localhost:8767/. Add `?intro` to the URL to see the intro again.

## Checks
```bash
node scripts/validate.mjs     # data checks, before every commit that touches data/
node scripts/make-icons.mjs   # rebuilds icons/ from the mascot (needs uv)
```

The plan and data formats are in [SPEC.md](../SPEC.md), and the project rules in [CLAUDE.md](../CLAUDE.md). The structure is borrowed from [gym-coach](https://github.com/grojasv/gym-coach).
