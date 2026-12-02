// Screenshots de revisão/QA. Uso: node scripts/shots.mjs <baseURL> <pastaSaida> [path]
import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const [base = 'http://localhost:4173', out = 'qa/screenshots', path = '/'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const sizes = { desktop: [1440, 900], mobile: [390, 844] };
const name = path === '/' ? 'home' : path.replace(/\//g, '');
for (const [label, [w, h]] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: label === 'mobile', hasTouch: label === 'mobile' });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  page.on('pageerror', (e) => errs.push(String(e)));
  await page.goto(base + path + (path === '/' ? '?forcar3d=1' : ''), { waitUntil: 'networkidle' });
  if (path === '/') await page.waitForFunction(() => document.querySelector('[data-stage]')?.getAttribute('data-scene') === 'live', null, { timeout: 90000, polling: 500 }).catch(() => errs.push('cena 3D não ficou live'));
  await page.waitForTimeout(3200); // entrada da cena
  await page.screenshot({ path: `${out}/${name}-${label}-hero.png` });
  // Revela tudo antes da página inteira (as animações de scroll dependem do viewport).
  await page.evaluate(() => document.querySelectorAll('[data-reveal]').forEach((e) => e.classList.add('is-visible')));
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `${out}/${name}-${label}-full.png`, fullPage: true });
  if (errs.length) console.log(label, 'ERROS:', errs);
  await ctx.close();
}
await browser.close();
console.log('ok');
