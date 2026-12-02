// Gera os assets visuais a partir da própria cena 3D e do favicon SVG.
// Requer o servidor de desenvolvimento rodando (npm run dev). Uso: npm run assets
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { readFile, mkdir } from 'node:fs/promises';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const OUT = 'public/images';
await mkdir(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function renderScene(w, h) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/tools/render.html?w=${w}&h=${h}`);
  await page.waitForFunction(() => document.getElementById('stage')?.dataset.scene === 'live', null, { timeout: 90000 });
  await page.waitForTimeout(400);
  const buf = await page.locator('#stage').screenshot({ omitBackground: true });
  await page.close();
  return buf;
}

const big = await renderScene(1600, 1000);
for (const [w, h] of [[1600, 1000], [900, 563]]) {
  const img = sharp(big).resize(w, h);
  await img.clone().avif({ quality: 52, effort: 6 }).toFile(`${OUT}/hero-car-${w}.avif`);
  await img.clone().webp({ quality: 80, alphaQuality: 90, effort: 6 }).toFile(`${OUT}/hero-car-${w}.webp`);
}

// Open Graph
{
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/tools/og.html`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  const png = await page.locator('#og').screenshot();
  await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(`${OUT}/og-cover.jpg`);
  await page.close();
}

// Ícones
const svg = await readFile('public/favicon.svg');
await sharp(svg, { density: 384 }).resize(32, 32).png().toFile('public/favicon-32.png');
await sharp(svg, { density: 384 }).resize(180, 180).png().toFile('public/apple-touch-icon.png');
await sharp(svg, { density: 384 }).resize(512, 512).png().toFile('public/icon-512.png');

await browser.close();
console.log('assets ok');
