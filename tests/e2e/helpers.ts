import { expect, type Page } from '@playwright/test';

/** Coleta erros de console, exceções, violações de CSP e requisições para fora de localhost. */
export function watch(page: Page) {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (!['localhost', '127.0.0.1'].includes(u.hostname) && !u.protocol.startsWith('data') && !u.protocol.startsWith('blob')) external.push(r.url());
  });
  return { errors, external };
}

export async function cspViolations(page: Page) {
  await page.addInitScript(() => {
    (window as unknown as { __csp: string[] }).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
  });
}

export async function noHorizontalOverflow(page: Page) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over, 'rolagem horizontal').toBeLessThanOrEqual(0);
}

export async function fillQuote(page: Page, d: { nome?: string; veiculo?: string; modelo?: string; plano?: string }) {
  if (d.nome !== undefined) await page.fill('#f-nome', d.nome);
  if (d.veiculo !== undefined) await page.selectOption('#f-veiculo', d.veiculo);
  if (d.modelo !== undefined) await page.fill('#f-modelo', d.modelo);
  if (d.plano !== undefined) await page.selectOption('#f-plano', d.plano);
}
