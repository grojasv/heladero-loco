// Builds the PWA icons and the README mascot from mascot.js: npm run icons (node scripts/make-icons.mjs [--svg-only])
// Writes icons/icon.svg, icon-192.png, icon-512.png, apple-touch-icon.png (180, opaque) and docs/mascot.svg
// (the whole mascot cheering, for the README). The PNGs are drawn by Google Chrome through playwright-core: no other tools.
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const Heladero = require(join(root, 'mascot.js'));
const outDir = join(root, 'icons');
mkdirSync(outDir, { recursive: true });
mkdirSync(join(root, 'docs'), { recursive: true });

const MINT = '#8fe0c4', PINK = '#ff8fb1', CREAM = '#fff7e8', INK = '#2b2140';

// Burst rays around the centre, in cream over the mint background.
function burst(cx, cy, r, n = 20) {
  let out = '';
  for (let i = 0; i < n; i += 2) {
    const a0 = (i * 2 * Math.PI) / n, a1 = ((i + 1) * 2 * Math.PI) / n;
    const p = (a) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    out += `<polygon points="${cx},${cy} ${p(a0)} ${p(a1)}" fill="${CREAM}" opacity="0.5"/>`;
  }
  return out;
}

// The head's viewBox is 128 wide; drawn at 330 px it stays inside the maskable safe circle (radius 205).
const HEAD = 330;
const head = Heladero.head('idle').replace(
  '<svg ',
  `<svg x="${256 - HEAD / 2}" y="${256 - HEAD / 2 + 10}" width="${HEAD}" height="${HEAD}" `,
);

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<rect width="512" height="512" fill="${MINT}"/>
${burst(256, 256, 380)}
<circle cx="256" cy="256" r="198" fill="none" stroke="${PINK}" stroke-width="12"/>
<circle cx="256" cy="256" r="206" fill="none" stroke="${INK}" stroke-width="3"/>
${head}
</svg>
`;

writeFileSync(join(outDir, 'icon.svg'), svg);
writeFileSync(join(root, 'docs', 'mascot.svg'), Heladero.svg('cheer') + '\n');
console.log('icons/icon.svg\ndocs/mascot.svg');
if (process.argv.includes('--svg-only')) process.exit(0);

const { chromium } = await import('playwright-core');
const browser = await chromium.launch({ channel: 'chrome' });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: join(outDir, name) });
  await page.close();
  console.log(`icons/${name} ${size}`);
}
await browser.close();
