// Renderiza a cena 3D em PNG (ferramenta de revisão visual). Uso: node scripts/shot-scene.mjs <saida.png> [w] [h] [baseURL]
import { chromium } from '@playwright/test';
const [out = 'scene.png', w = '1600', h = '1000', bg = '', base = 'http://localhost:5173'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${base}/tools/render.html?w=${w}&h=${h}${bg ? '&bg=1' : ''}`);
await page.waitForFunction(() => document.getElementById('stage')?.dataset.scene === 'live', null, { timeout: 60000 });
await page.waitForTimeout(500);
await page.locator('#stage').screenshot({ path: out, omitBackground: !bg });
if (errors.length) console.error('ERROS:', errors.join('\n'));
await browser.close();
console.log('ok', out);
