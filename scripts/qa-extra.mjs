// Screenshots de estados específicos para o relatório de QA. Uso: node scripts/qa-extra.mjs [baseURL]
import { chromium } from '@playwright/test';
const base = process.argv[2] || 'http://localhost:4173';
const out = 'qa/screenshots';
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const shot = async (w, h, fn, name, opts = {}) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...opts });
  const page = await ctx.newPage();
  await fn(page);
  await page.screenshot({ path: `${out}/${name}.png` });
  await ctx.close();
};
const live = (p) => p.waitForFunction(() => document.querySelector('[data-stage]')?.getAttribute('data-scene') === 'live', null, { timeout: 150000, polling: 500 }).then(() => p.waitForTimeout(3200));
for (const [w, h, n] of [[1920, 1080, 'home-1920-hero'], [768, 1024, 'home-tablet-hero'], [360, 740, 'home-360-hero'], [430, 932, 'home-430-hero']]) {
  await shot(w, h, async (p) => { await p.goto(base + '/?forcar3d=1'); if (w > 400) await live(p); else await p.waitForTimeout(3000); }, n, w < 800 ? { isMobile: true, hasTouch: true } : {});
}
await shot(390, 844, async (p) => { await p.goto(base + '/'); await p.getByRole('button', { name: 'Menu' }).click(); await p.waitForTimeout(500); }, 'mobile-menu-aberto', { isMobile: true, hasTouch: true });
await shot(1440, 900, async (p) => {
  await p.goto(base + '/#cotacao'); await p.waitForTimeout(400);
  await p.getByRole('button', { name: /Revisar mensagem/ }).click(); await p.waitForTimeout(300);
}, 'cotacao-erros');
await shot(1440, 900, async (p) => {
  await p.goto(base + '/'); await p.locator('[data-preselect-plan="Plus"]').click();
  await p.fill('#f-nome', 'Cliente Exemplo'); await p.selectOption('#f-veiculo', 'carro'); await p.fill('#f-modelo', 'Onix 2020');
  await p.getByRole('button', { name: /Revisar mensagem/ }).click(); await p.waitForTimeout(700);
  await p.locator('#quote-preview').scrollIntoViewIfNeeded();
}, 'cotacao-previa-demo');
await shot(1440, 900, async (p) => { await p.goto(base + '/rota-inexistente'); await p.waitForTimeout(400); }, 'pagina-404');
await shot(1440, 900, async (p) => { await p.goto(base + '/'); await p.waitForTimeout(1500); }, 'home-sem-gpu-poster');
await browser.close();
console.log('ok');
