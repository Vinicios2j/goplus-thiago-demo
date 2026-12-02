import { test, expect } from '@playwright/test';
import { watch, cspViolations, noHorizontalOverflow, fillQuote } from './helpers';

const WIDTHS: [string, number, number][] = [
  ['1440', 1440, 900], ['1920', 1920, 1080], ['tablet-768', 768, 1024], ['360', 360, 740], ['390', 390, 844], ['430', 430, 932],
];

test.describe('responsividade', () => {
  for (const [name, w, h] of WIDTHS) {
    test(`home em ${name}px sem rolagem horizontal e com CTAs visíveis`, async ({ page }) => {
      const { errors, external } = watch(page);
      await page.setViewportSize({ width: w, height: h });
      await page.goto('/');
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Pedir minha cotação' })).toBeInViewport();
      await expect(page.getByRole('link', { name: 'Conhecer os planos' })).toBeVisible();
      await noHorizontalOverflow(page);
      // Navegação: desktop mostra a lista, mobile mostra o botão de menu.
      if (w >= 900) await expect(page.locator('.nav__list')).toBeVisible();
      else await expect(page.getByRole('button', { name: 'Menu' })).toBeVisible();
      await page.locator('#cotacao').scrollIntoViewIfNeeded();
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
    });
  }
});

test('GL por software (SwiftShader do teste) mantém o pôster e não baixa o Three.js', async ({ page }) => {
  const three: string[] = [];
  page.on('request', (r) => { if (/three-.*\.js/.test(r.url())) three.push(r.url()); });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2000);
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-gpu', 'none');
  await expect(page.locator('canvas.hero__canvas')).toHaveCount(0);
  expect(three).toEqual([]);
});

test('cena 3D carrega sob demanda e fica ativa', async ({ page }) => {
  const { errors } = watch(page);
  const three: string[] = [];
  page.on('request', (r) => { if (/three-.*\.js/.test(r.url())) three.push(r.url()); });
  await page.goto('/?forcar3d=1');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-scene', 'live', { timeout: 30_000 });
  await expect(page.locator('canvas.hero__canvas')).toHaveCount(1);
  expect(three.length).toBe(1);
  expect(errors).toEqual([]);
});

test('menu móvel acessível: abre, fecha com Esc e com link', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const btn = page.getByRole('button', { name: 'Menu' });
  await expect(btn).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#menu-principal a').first()).not.toBeVisible();
  await btn.click();
  await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'true');
  const first = page.locator('#menu-principal a').first();
  await expect(first).toBeVisible();
  await expect(first).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-menu-toggle]')).toBeFocused();
  await page.locator('[data-menu-toggle]').click();
  await page.locator('#menu-principal').getByRole('link', { name: 'Planos' }).click();
  await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#planos$/);
  await expect(page.locator('#planos h2')).toBeInViewport();
});

test('CTAs de segmento e plano pré-selecionam o formulário', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-preselect-vehicle="moto"]').click();
  await expect(page.locator('#f-veiculo')).toHaveValue('moto');
  await expect(page.locator('#f-nome')).toBeFocused();
  await page.locator('[data-preselect-plan="Roubo e Furto"]').click();
  await expect(page.locator('#f-plano')).toHaveValue('Roubo e Furto');
  await page.locator('[data-preselect-vehicle="frota"]').click();
  await expect(page.locator('#f-veiculo')).toHaveValue('frota');
  await expect(page.locator('#f-plano')).toHaveValue('Roubo e Furto');
  // Nenhum dado vai para a URL.
  expect(new URL(page.url()).search).toBe('');
});

test('todos os links internos respondem 200', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ['/', '/privacidade/', '/cookies/', '/termos/', '/404.html']) {
    await page.goto(path);
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!));
    for (const h of hrefs) {
      if (/^https?:/.test(h)) {
        expect(['https://www.instagram.com/thiago.golplus/']).toContain(h);
        continue;
      }
      const [p, hash] = h.split('#');
      const target = p || path;
      if (!seen.has(target)) {
        seen.add(target);
        const res = await request.get(target);
        expect(res.status(), target).toBe(200);
      }
      if (hash && (target === '/' || target === path)) {
        if (target === path) await expect(page.locator(`#${hash}`)).toHaveCount(1);
      }
    }
  }
  // Âncoras da home existem.
  await page.goto('/');
  for (const id of ['segmentos', 'beneficios', 'planos', 'como-funciona', 'duvidas', 'cotacao', 'conteudo']) await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test.describe('páginas legais e 404', () => {
  for (const [path, title] of [['/privacidade/', 'Política de Privacidade'], ['/cookies/', 'Política de Cookies'], ['/termos/', 'Termos de Uso']]) {
    test(`${path} funciona com acesso direto e recarregamento`, async ({ page }) => {
      const { errors, external } = watch(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveText(title);
      await page.reload();
      await expect(page.locator('h1')).toHaveText(title);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
      await expect(page.locator('mark.pending').first()).toBeVisible();
      // Sem acento "seguro" como sinônimo: só aparece na ressalva "não é seguro".
      const text = (await page.locator('main').innerText()).toLowerCase();
      for (const m of text.matchAll(/seguro/g)) expect(text.slice(Math.max(0, m.index! - 40), m.index! + 10)).toMatch(/não é seguro|e seguro são|diferente de seguro|não é seguro/);
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
      expect(external).toEqual([]);
    });
  }
  test('caminho inexistente devolve a página 404', async ({ page }) => {
    const res = await page.goto('/nao-existe/abc');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toHaveText('Esta página saiu da rota.');
    await page.getByRole('link', { name: 'Voltar ao início' }).click();
    await expect(page.locator('#hero-title')).toBeVisible();
  });
});

test.describe('cotação', () => {
  test('erros acessíveis ao enviar vazio', async ({ page }) => {
    await page.goto('/#cotacao');
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    const summary = page.locator('#form-errors');
    await expect(summary).toBeVisible();
    await expect(summary).toBeFocused();
    await expect(summary).toHaveAttribute('role', 'alert');
    await expect(summary.locator('li')).toHaveCount(3);
    for (const f of ['nome', 'veiculo', 'modelo']) {
      await expect(page.locator(`#f-${f}`)).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator(`#f-${f}-err`)).toBeVisible();
    }
    await expect(page.locator('#f-plano')).not.toHaveAttribute('aria-invalid', 'true');
    // Link do resumo leva ao campo.
    await summary.getByRole('link', { name: /Nome/ }).click();
    await expect(page.locator('#f-nome')).toBeFocused();
    await expect(page.locator('#quote-preview')).toBeHidden();
  });

  test('regressão QA-001: corrigir o campo e clicar em enviar funciona de primeira', async ({ page }) => {
    await page.goto('/#cotacao');
    await fillQuote(page, { nome: 'Ana Souza', veiculo: 'carro', modelo: '<b>' });
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    await expect(page.locator('#f-modelo-err')).toBeVisible();
    await page.locator('#f-modelo').fill('Onix 2020');
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    await expect(page.locator('#quote-preview')).toBeVisible();
  });

  test('rejeita caracteres de controle, HTML e respeita o tamanho máximo', async ({ page }) => {
    await page.goto('/#cotacao');
    await page.locator('#f-nome').evaluate((el: HTMLInputElement) => (el.value = 'Ana‮Silva'));
    await fillQuote(page, { veiculo: 'carro', modelo: '<img src=x onerror=alert(1)>' });
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    await expect(page.locator('#f-nome-err')).toContainText('caracteres inválidos');
    await expect(page.locator('#f-modelo-err')).toBeVisible();
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    await page.fill('#f-nome', 'A'.repeat(80));
    expect((await page.inputValue('#f-nome')).length).toBe(60);
  });

  test('prévia da mensagem no modo demo, sem envio e sem vazar dados', async ({ page, context }) => {
    const { errors, external } = watch(page);
    const logs: string[] = [];
    page.on('console', (m) => logs.push(m.text()));
    await page.goto('/');
    await page.locator('[data-preselect-plan="Confort"]').click();
    await fillQuote(page, { nome: 'Fulana Teste', veiculo: 'aplicativo', modelo: 'Spin 2021 <b>' });
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    await expect(page.locator('#f-modelo-err')).toBeVisible();
    await page.fill('#f-modelo', 'Spin 2021');
    await page.getByRole('button', { name: /Revisar mensagem/ }).click();
    const preview = page.locator('#quote-preview');
    await expect(preview).toBeVisible();
    await expect(page.locator('[data-preview-title]')).toBeFocused();
    await expect(page.locator('[data-preview-text]')).toHaveText(
      'Olá, Thiago! Vim pelo site e quero uma cotação de proteção veicular.\n\nNome: Fulana Teste\nVeículo: Carro de aplicativo\nModelo e ano: Spin 2021\nPlano de interesse: Confort',
    );
    await expect(page.locator('[data-demo-only]')).toBeVisible();
    const wa = page.locator('[data-wa-link]');
    await expect(wa).toHaveAttribute('aria-disabled', 'true');
    await expect(wa).toHaveAttribute('href', '#cotacao');
    const pagesBefore = context.pages().length;
    // aria-disabled faz o Playwright esperar; força o clique para provar que nada abre.
    await wa.click({ force: true });
    await expect(page).toHaveURL(/\/(#cotacao)?$/);
    expect(context.pages().length).toBe(pagesBefore);
    // Nada em URL, armazenamento, cookies ou console.
    expect(page.url()).not.toContain('Fulana');
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain('Fulana');
    expect(await context.cookies()).toEqual([]);
    expect(logs.join('\n')).not.toContain('Fulana');
    // Editar volta ao formulário com os dados mantidos.
    await page.getByRole('button', { name: 'Editar dados' }).click();
    await expect(page.locator('#f-nome')).toHaveValue('Fulana Teste');
    await expect(page.locator('#f-nome')).toBeFocused();
    expect(errors).toEqual([]);
    expect(external).toEqual([]);
  });
});

test('reduced-motion: sem 3D, pôster estático e conteúdo visível', async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const { errors } = watch(page);
  const three: string[] = [];
  page.on('request', (r) => { if (/three-.*\.js/.test(r.url())) three.push(r.url()); });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('.hero__poster img')).toBeVisible();
  expect(three).toEqual([]);
  await page.locator('#planos').scrollIntoViewIfNeeded();
  await expect(page.locator('.plan').first()).toHaveCSS('opacity', '1');
  await fillQuote(page, { nome: 'Teste', veiculo: 'carro', modelo: 'Gol 2015' });
  await page.getByRole('button', { name: /Revisar mensagem/ }).click();
  await expect(page.locator('#quote-preview')).toBeVisible();
  expect(errors).toEqual([]);
  await ctx.close();
});

test('sem WebGL: fallback estático e cotação funcionando', async ({ page }) => {
  const { errors } = watch(page);
  await page.addInitScript(() => {
    const proto = HTMLCanvasElement.prototype as unknown as { getContext: (t: string, ...r: unknown[]) => unknown };
    const orig = proto.getContext;
    proto.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/.test(type)) return null;
      return orig.call(this, type, ...rest);
    };
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
  await expect(page.locator('canvas.hero__canvas')).toHaveCount(0);
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-scene', 'poster');
  await expect(page.locator('.hero__poster img')).toBeVisible();
  await fillQuote(page, { nome: 'Teste', veiculo: 'moto', modelo: 'Fan 2019' });
  await page.getByRole('button', { name: /Revisar mensagem/ }).click();
  await expect(page.locator('#quote-preview')).toBeVisible();
  expect(errors).toEqual([]);
});

test('modo econômico desliga a cena e lembra a preferência', async ({ page }) => {
  await page.goto('/?forcar3d=1');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-scene', 'live', { timeout: 30_000 });
  const eco = page.locator('[data-eco-toggle]');
  await eco.click();
  await expect(eco).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('canvas.hero__canvas')).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('gp-eco'))).toBe('1');
  await page.reload();
  await page.waitForTimeout(1500);
  await expect(page.locator('canvas.hero__canvas')).toHaveCount(0);
  await page.locator('[data-eco-toggle]').click();
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-scene', 'live', { timeout: 30_000 });
});

test('navegação por teclado: skip link, foco visível, FAQ e formulário', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.locator('.skip-link');
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.locator('#conteudo')).toBeFocused();
  // Foco visível nos links do cabeçalho.
  await page.locator('.nav__list a').first().focus();
  const shadow = await page.locator('.nav__list a').first().evaluate((el) => getComputedStyle(el).boxShadow);
  expect(shadow).not.toBe('none');
  // FAQ abre com teclado.
  const sum = page.locator('.faq__item summary').first();
  await sum.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.faq__item').first()).toHaveAttribute('open', '');
  // Formulário inteiro por teclado.
  await page.locator('#f-nome').focus();
  await page.keyboard.type('Pessoa Teclado');
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Corolla 2018');
  await page.keyboard.press('Enter');
  await expect(page.locator('#quote-preview')).toBeVisible();
});

test('segurança: CSP e cabeçalhos sem violações nem requisições externas', async ({ page }) => {
  await cspViolations(page);
  const { errors, external } = watch(page);
  const res = await page.goto('/?forcar3d=1');
  const h = res!.headers();
  expect(h['content-security-policy']).toContain("script-src 'self'");
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(h['permissions-policy']).toContain('camera=()');
  expect(h['strict-transport-security']).toBeUndefined();
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-scene', 'live', { timeout: 30_000 });
  for (const p of ['/privacidade/', '/cookies/', '/termos/']) await page.goto(p);
  await page.goto('/?forcar3d=1');
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
  // Sem banner de cookies (não há rastreadores) e sem cookies.
  await expect(page.locator('.consent')).toHaveCount(0);
  await expect(page.locator('[data-consent-only]')).toBeHidden();
});

test('SEO básico no modo demo', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Proteção veicular no Alto Tietê/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /cotação/);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex,nofollow');
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[property="og:title"]')).toHaveCount(1);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /');
  expect((await request.get('/favicon.svg')).status()).toBe(200);
  expect((await request.get('/images/og-cover.jpg')).status()).toBe(200);
  // Headings em ordem (sem pular de h1 para h3).
  const levels = await page.$$eval('main h1, main h2, main h3', (hs) => hs.map((h) => Number(h.tagName[1])));
  for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1]).toBeLessThanOrEqual(1);
  // Nenhum texto do site chama a proteção de "seguro".
  const body = (await page.locator('body').innerText()).toLowerCase();
  const hits = [...body.matchAll(/seguro/g)].map((m) => body.slice(Math.max(0, m.index! - 30), m.index! + 8));
  for (const h of hits) expect(h).toMatch(/não é seguro|e seguro são|mesma coisa que seguro/);
});
