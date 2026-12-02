// Gera os ícones PNG/ICO do aplicativo a partir de SVG, usando o Chromium do Playwright.
// Uso: node scripts/generate-icons.mjs
import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'icons');

/** Marca: livro aberto, cruz dourada e brilho suave sobre azul-marinho. */
function markSvg({ size, maskable = false, rounded = true }) {
  // Ícones maskable precisam de "zona segura": o desenho ocupa ~62% central.
  const scale = maskable ? 0.62 : 0.84;
  const offset = (1 - scale) / 2;
  const radius = rounded && !maskable ? 112 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#22366a"/>
      <stop offset="1" stop-color="#121d3d"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.5" cy="0.36" r="0.45">
      <stop offset="0" stop-color="#e9d9b4" stop-opacity="0.38"/>
      <stop offset="1" stop-color="#e9d9b4" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#f0d68f"/>
      <stop offset="1" stop-color="#c49a45"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#bg)"/>
  <g transform="translate(${512 * offset} ${512 * offset}) scale(${scale})">
    <circle cx="256" cy="200" r="190" fill="url(#glow)"/>
    <path d="M256 70v170M200 128h112" stroke="url(#gold)" stroke-width="26" stroke-linecap="round"/>
    <path d="M70 300c56-26 122-26 186 10 64-36 130-36 186-10v122c-56-26-122-26-186 10-64-36-130-36-186-10z" fill="#f7f3ec"/>
    <path d="M256 310v122" stroke="#c49a45" stroke-width="8"/>
    <path d="M104 330c40-12 82-10 124 6M104 362c40-12 82-10 124 6M284 336c42-16 84-18 124-6M284 368c42-16 84-18 124-6" stroke="#d8ccb4" stroke-width="7" stroke-linecap="round" fill="none"/>
  </g>
</svg>`;
}

/** Ícone monocromático para a barra de status do Android (badge). */
function badgeSvg(size) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 96 96">
  <path d="M48 12v36M36 24h24" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <path d="M14 58c11-5 23-5 34 2 11-7 23-7 34-2v24c-11-5-23-5-34 2-11-7-23-7-34-2z" fill="#fff"/>
</svg>`;
}

function icoFromPng(png, size) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size >= 256 ? 0 : size, 0);
  entry.writeUInt8(size >= 256 ? 0 : size, 1);
  entry.writeUInt8(0, 2);
  entry.writeUInt8(0, 3);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(png.length, 8);
  entry.writeUInt32LE(22, 12);
  return Buffer.concat([header, entry, png]);
}

const browser = await chromium.launch();
const page = await browser.newPage();

async function render(svg, size, file) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const buffer = await page.locator('svg').screenshot({ omitBackground: true });
  if (file) await writeFile(join(out, file), buffer);
  return buffer;
}

await mkdir(out, { recursive: true });
for (const size of [72, 96, 128, 144, 152, 192, 384, 512]) {
  await render(markSvg({ size }), size, `icon-${size}x${size}.png`);
}
for (const size of [192, 512]) {
  await render(markSvg({ size, maskable: true }), size, `maskable-${size}x${size}.png`);
}
await render(markSvg({ size: 180, rounded: false }), 180, 'apple-touch-icon.png');
await render(badgeSvg(96), 96, 'badge-96x96.png');
await writeFile(join(out, 'favicon.svg'), markSvg({ size: 64 }));
const favicon48 = await render(markSvg({ size: 48 }), 48);
await writeFile(join(root, 'public', 'favicon.ico'), icoFromPng(favicon48, 48));

await browser.close();
console.log('Ícones gerados em public/icons');
