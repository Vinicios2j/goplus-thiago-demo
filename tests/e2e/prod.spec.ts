import { test, expect } from '@playwright/test';
import { fillQuote, watch } from './helpers';

// Build de produção (VITE_DEMO=false) servido localmente com domínio fictício. Nada é enviado: o teste só lê o href.
test('produção: link real do WhatsApp só após a prévia, sem abrir sozinho', async ({ page, context }) => {
  const { errors, external } = watch(page);
  await page.goto('/');
  await expect(page.locator('.demo-bar')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'index,follow');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://www.dominio-a-definir.com.br/');
  await expect(page.locator('[data-wa-direct]').first()).toHaveAttribute('href', 'https://wa.me/5511988819512');
  await fillQuote(page, { nome: 'Fulano Teste', veiculo: 'carro', modelo: 'HB20 2019', plano: 'Plus' });
  const pages = context.pages().length;
  await page.getByRole('button', { name: /Revisar mensagem/ }).click();
  expect(context.pages().length).toBe(pages);
  await expect(page.locator('[data-demo-only]')).toBeHidden();
  const wa = page.locator('[data-wa-link]');
  const msg = 'Olá, Thiago! Vim pelo site e quero uma cotação de proteção veicular.\n\nNome: Fulano Teste\nVeículo: Carro\nModelo e ano: HB20 2019\nPlano de interesse: Plus';
  await expect(wa).toHaveAttribute('href', `https://wa.me/5511988819512?text=${encodeURIComponent(msg)}`);
  await expect(wa).toHaveAttribute('target', '_blank');
  await expect(wa).toHaveAttribute('rel', 'noopener noreferrer');
  await expect(wa).not.toHaveAttribute('aria-disabled', 'true');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('produção: robots e sitemap com o domínio configurado', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toContain('Allow: /');
  expect(robots).toContain('Sitemap: https://www.dominio-a-definir.com.br/sitemap.xml');
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const p of ['/', '/privacidade/', '/cookies/', '/termos/']) expect(sitemap).toContain(`<loc>https://www.dominio-a-definir.com.br${p}</loc>`);
  expect(sitemap).not.toContain('404');
});
