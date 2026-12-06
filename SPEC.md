# Heladero Loco: spec (v1)

A phone-first app to build protein ice cream tubs for the Ninja CREAMi (NC302EU), see their macros, follow them
through the freezer and the machine, and rate each one so that the next batch is better. El Heladero Loco, a
soft-serve swirl with lab goggles and a tasting spoon, is the mascot.

Refined with Guille on 2026-11-12 and built the same day (0.1.0 to 0.5.0). The source material is a Gemini chat kept in `raw/`
(private, gitignored). The shell is borrowed from `grojasv/gym-coach`.

## Goal
1. **Build a tub and know its macros** before it goes into the freezer. This is most of the value.
2. **Learn which mixes work.** Every eaten tub gets a texture and a taste score; the history ranks the mixes.
3. Keep the rest thin: the freezer wait and the machine step are short and need little input.

Not nutrition or medical advice. Macros are computed from label data, never typed in as totals.

## Decisions

| Topic | Decision |
|---|---|
| Audience | Guille only. Public GitHub Pages site, no accounts. All data stays on the phone. |
| Repo | `grojasv/heladero-loco` → `https://grojasv.github.io/heladero-loco/`. Public. `raw/` stays out of git. |
| Languages | CA / ES / EN, choice remembered. **ES is the source.** An ingredient that Guille adds keeps the name he types. |
| Mascot | **El Heladero Loco:** a vanilla-and-mint soft-serve swirl in a cone, with lab goggles and a pink tasting spoon (since 0.12.0; before it, a mad scientist in a lab coat holding a cone). SVG with poses (idle, mix, freeze, cheer). Tone from the Gemini chat: "¡Maestro del frío!", "¡Al laboratorio!". |
| Tubs | **7 by default**, editable in settings. |
| Portion | One tub is one portion. Macros are shown per whole tub only. |
| Pantry | Seeded from the Gemini chat and the labels, **editable in the app** (add, edit, hide). **No stock quantities in v1.** |
| Builder | A fridge-styled screen: tap an ingredient, set grams or ml with a stepper. No drag and drop. |
| Rating | **Texture 1–5 + taste 1–5**, plus an optional note and a "needed RE-SPIN" tick. |
| Learning | **Ranked history:** past mixes sorted by score, each with "repeat this one". **What works** (0.6.0): average texture, taste and RE-SPIN share of every tub that had a given protein, flavour, extra, or a stabiliser, whatever the amounts. |
| Copy macros | One line: `Tarrina 3 · 372 kcal · P 49 · C 15 · G 12`. |
| Machine | Ninja CREAMi NC302EU: tubs of **473 ml**; the EU panel says **LIGHT ICE CREAM**, **EXTRAS** and **RE-SPIN** (the Gemini chat used the US names LITE ICE CREAM and MIX-IN). Freeze at least 24 h; bases between -12 °C and -25 °C. The MAX FILL line is about 400 ml (Guille, 2026-11-12; Ninja does not publish it), and the fill warning uses it. |
| Backup | Export and import everything as one JSON file, in settings. The home screen reminds Guille when 5 ratings have no backup (0.6.0); "Luego" waits for 5 more. Since 0.9.0 it is the RV Labs kit's backup: the share sheet on a phone, the keys in `app.json` `backup`, the file says what it holds before an import, and older files still import. |
| Costumes and secrets | 0.9.0, from the RV Labs kit: El Heladero Loco wears a Santa hat at Christmas, a witch hat at Halloween, party hats on New Year and the app's birthday (12 November), a rose on Sant Jordi, sunglasses in summer (`app.json` `costume`). Five quick taps on him: a dance and a secret line; a long press on the version or the Konami code: a party. Never while busy. |
| Extra screens | Saved recipes, batch shopping total, guides and fixes. |
| Style | **Retro ice cream lab:** pastel mint, strawberry pink and vanilla cream with a dark ink outline, rounded cartoon type, light and dark. |
| Animation | 0.7.0 adds an intro (lab doors, mascot, dripping name; since 0.7.1 once per app open, on the tubs screen only, about 2 s), the freezer home screen, tubs that show their contents, flying ingredients, the machine panel, a scoop tower, a record card and badges (earned from the diary alone; `heladero.badges` only remembers which were announced). All in `fx.js` and CSS, no image files. Soft and playful: ingredients drop into the tub, frost grows while freezing, a sparkle when ready, the tub spins, the mascot reacts. Honour `prefers-reduced-motion`. |
| Sound | Soft synthesised effects (Web Audio, no files): a plop per ingredient, a frost chime on ready, a whirr on spin, a jingle on rating. **The mascot speaks his lines**: recorded in Spanish since 0.10.0 (Piper, `kit/speech.js`), the phone's voice for Catalan, English and anything not recorded; never before the first tap. On by default; one mute button silences both. Lines under about 12 words, no emoji. |
| Publishing | Guille approved on 2026-11-12: create the public repo, push each release and turn on Pages from slice 1, with the GitHub noreply commit email. |
| Build | All 5 slices in a row, each checked in the browser at phone sizes; stop only at a real blocker. |
| Notifications | None. A reliable alert at 24 h needs a server. The tub shows a countdown and a "ready" state. |
| Later | Stock quantities, portions, a daily macro total. |

## The tub cycle

The home screen shows the tubs. Each tub is in one state:

| State | What Guille sees | How it moves on |
|---|---|---|
| **Empty** | An empty tub, "Llenar" | Build a mix, or apply a saved recipe or a past mix → **Freezing** |
| **Freezing** | Countdown to `filledAt + 24 h`, frost growing | Time passes → **Ready** (animation) |
| **Ready** | "Lista", the program to use | Spin: choose extras, see final macros, copy → **Spun** |
| **Spun** | "Valorar" | Rate texture and taste → logged, tub goes back to **Empty** |

A tub can be emptied at any state without a rating (a mistake, a spill). "Ready" is a display state computed from the
clock, not stored. The 24 h is a setting.

## Screens
- **Tubs (home):** the tubs in their states, the mascot's line, and a count such as "6 llenas · 2 listas".
- **Builder:** the fridge with ingredients by shelf (base, protein, fruit, stabiliser, other); the tub on the side
  fills as ingredients go in; macros update live. Warnings (never blocking):
  - the mix goes past the tub's fill line (rough check: grams + ml against the 400 ml MAX FILL line);
  - a whey-only protein with no stabiliser (the separation seen in the Gemini chat).
  "Igual que la tarrina N" and "Guardar receta" are here. "Llenar varias" applies the same mix to several empty tubs.
- **Spin:** program for the mix, the RE-SPIN tip, the extras shelf (nut creams, nuts) with the EXTRAS step, base
  macros + extras = final macros, and the copy button.
- **Rate:** two rows of 5 taps, the RE-SPIN tick, the optional note.
- **History:** mixes ranked by average score, with times made, last date, and "repeat". Below it, the plain log by date.
- **Recipes:** saved mixes with a name and number (`R<n>`). Seeded with the two recipes from the chat.
- **Shopping:** pick the recipes and number of tubs; get the total of each ingredient.
- **Pantry:** the ingredient list (`I<n>`), with add and edit.
- **Guides:** layer separation, crumbly texture, the mix-in tunnel, the no-wash flavour order for a batch.
- **Settings:** number of tubs, freeze hours, sound, export, import (the kit's backup section). Footer (the kit's): the disclaimer, the install button with this phone's steps, the version and What's new (`data/news.json`, since 0.8.0), which links to the technical changelog.

## Data

### `data/ingredients.json`: the seeded pantry
```jsonc
{
  "bebida-soja": {
    "n": 1,                               // stable number, shown as I1; never reused
    "name": { "es": "Bebida de soja sin azúcar", "ca": "…", "en": "…" },
    "shelf": "base",                      // base | protein | fruit | stabiliser | extra | other
    "unit": "ml",                         // ml | g
    "per100": { "kcal": 0, "protein": 0, "carbs": 0, "fat": 0 },
    "default": 280,                       // amount that one tap adds
    "step": 10,                           // stepper size
    "source": "URL or 'label'",           // where the numbers come from
    "confirmed": false,                   // false: shown with a "?" until Guille checks the label
    "protein": { "kind": "whey" }         // proteins only: whey | blend | casein (drives the stabiliser warning)
  }
}
```
Guille's own ingredients and his edits to seeded ones are stored on the phone and laid over this file. A protein's
flavour is a tag on its mix item (`{ ing, amount, flavour }`), not a separate ingredient, so two proteins in one tub
can each have their own flavour. Each ingredient also has an `emoji`, and optionally a `hint` ("¼ cucharadita ≈ 0,75 g")
and `flavours: [{ id, name, color }]`; the first flavour's colour fills the tub.

### On the phone (`localStorage`, prefix `heladero.`)
- `tubs`: `[{ state: empty|frozen|spun, mix, filledAt, readySeen, extras, spunAt }]` (the index is the slot).
- `log`: `[{ at, mix, extras, filledAt, macros, texture, taste, respin, note }]`, newest first, at most 500.
- `recipes`: `[{ n, name, mix }]`
- `pantry`: added and edited ingredients. `settings`: `{ tubs: 7, freezeHours: 24 }`. Also `lang`, `mute` (`'1'`/`'0'`), `badges`, `recipeSeq`, `ingSeq`, `lastFlavour`.
- Kept by the shell and the kit, not in the backup: `newsSeen`, `lastVersion`, `backupAt`, `backupSnooze`.

A `mix` is `[{ ing, amount, flavour? }]`. Two log entries are the same mix when their ingredients, amounts, flavour and extras
match; the ranked history groups on that.

## What the labels say (looked up 2026-11-12)

| Product | kcal | Protein | Carbs | Fat | Per | Source |
|---|---|---|---|---|---|---|
| BigSupps Only Whey Zero | 390.79 | 73.47 g | 9.21 g | 6.26 g | 100 g | bigsupps.site/products/only-whey-zero |
| BigSupps Total Protein Zero | 383 | 78 g | 7.6 g | 3.9 g | 100 g | bigsupps.site/products/total-protein-zero |

Both tables are the ones shown for the default flavour (Belgian Chocolate); other flavours are not checked.

**Total Protein Zero is not casein.** It is 45% whey concentrate, 25.5% bovine collagen peptides and 19.5% micellar
casein. The Gemini chat called it "Total Casein Zero" and built the "no xanthan" recipe on that. So:
- the app treats it as a **blend**, and the "no stabiliser" warning stays on for it until Guille's ratings say otherwise;
- recipe R1 (no xanthan) is seeded as **untested**.

The other ingredients show a "?" (`confirmed: false`) except banana and salt. Since 0.6.0 they are ALDI Spain
products, as Guille asked, taken from copies of the label because aldi.es shows no nutrition tables to a script:
- Open Food Facts: soy drink, crema suave de cacahuete, crema de avellana, cacahuetes tostados sin sal, High Protein
  natural yogurt (ALDI has no 0% Greek yogurt on record, so it replaces "Yogur griego 0%").
- FatSecret: crema de pistacho y cacahuete (replaces the 100% pistachio cream; the pistachio share is not known),
  avellanas tostadas, cacao puro 100%.
- Not sold at ALDI or not found: xanthan gum and Maizena Potax keep their third-party values.

## Seeded recipes (from the Gemini chat)
- **R1 Mínima** (untested): 280 ml soy drink, 45 g Total Protein Zero, 50 g banana, a pinch of salt.
- **R2 Whey estándar:** 280 ml soy drink, 45 g Only Whey Zero, 50 g banana, ¼ tsp xanthan gum, a pinch of salt.
- Process for both: blend 30 s, freeze 24 h flat, LIGHT ICE CREAM, RE-SPIN with 1 tbsp of soy drink if crumbly.

## Shell (the RV Labs kit since 0.9.0)
Plain HTML/CSS/JS, no build step, relative paths only. The shared parts come from the RV Labs kit (`kit/`, synced from the skeleton, never edited here); `app.json` says what the app is.
- **Install:** `manifest.webmanifest` + a network-first `sw.js`. Since 0.8.0 a new version reloads the app once when it takes over, never while the player is busy (`HL.busy`).
- **Version:** one `VERSION` in `app.js`, shown in the footer, matching `CHANGELOG.md` (Keep a Changelog, SemVer).
- **Mascot:** `mascot.js` (UMD) + `scripts/make-icons.mjs` for the icons (the kit's shared recipe since 0.13.0: his real head on one flat mint, `kit/tools/icons.mjs`).
- **Checks:** `npm test`: `scripts/validate.mjs` for the data (unique numbers, all 3 languages, macros present), the kit and `app.json` checks, the browser tests and the emulated phones (`scripts/test-phone.mjs`).
- **Sizes:** the smallest supported screen is 360×640 (640×360 in landscape); tested at 360×640, 390×844, 412×915, 640×360 and 844×390, light and dark, text at 130 % on 360×640 and 160 % on 390×844.

## Code layout
`app.js` is the core (`window.HL`: storage, languages, pantry, macros, tubs, router, mascot lines) and the tubs screen.
Each feature file registers its routes, actions and tabs on `HL`: `builder.js`, `spin.js`, `history.js`, `more.js`.
`sound.js` has the effects and the voice; `mascot.js` the SVG; `fx.js` the intro, flying ingredients, rolling numbers, reward card and the mascot's eyes and dance.

## Build slices (all done)
1. **Shell:** repo, PWA, languages, version and changelog, the mascot and icons, an empty tubs screen. → 0.1.0
2. **Pantry and builder:** seeded ingredients with label macros, live macros, warnings, fill a tub. → 0.2.0
3. **Freeze and spin:** countdown, ready state, extras, final macros, copy. → 0.3.0
4. **Rate and history:** scores, ranked history, repeat. → 0.4.0
5. **Recipes, shopping, guides, settings with export and import.** → 0.5.0
