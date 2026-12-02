import { beforeEach, describe, expect, it } from 'vitest';
import { activeTrackers, neededCategories, readConsent, scriptsFor, writeConsent, initConsent, CONSENT_KEY } from '../../src/consent/consent';
import { TRACKERS } from '../../src/config';

// IDs fictícios usados SOMENTE no teste (formato válido, não pertencem a ninguém).
const FAKE = { ga4: 'G-TEST0000', googleAds: 'AW-000000000', metaPixel: '0000000000' };

describe('consentimento', () => {
  beforeEach(() => { localStorage.clear(); document.body.replaceChildren(); document.head.querySelectorAll('script').forEach((s) => s.remove()); });

  it('configuração do site não tem rastreadores ativos', () => {
    expect(neededCategories(TRACKERS)).toEqual([]);
  });
  it('sem rastreadores, não cria banner nem grava nada', () => {
    initConsent({ ga4: '', googleAds: '', metaPixel: '' }, localStorage);
    expect(document.querySelector('.consent')).toBeNull();
    expect(localStorage.length).toBe(0);
  });
  it('ignora IDs mal formatados', () => {
    expect(activeTrackers({ ga4: 'UA-123', googleAds: 'xx', metaPixel: 'abc' })).toEqual({ ga4: '', googleAds: '', metaPixel: '' });
  });
  it('com rastreador, mostra banner e não carrega script antes do aceite', () => {
    initConsent(FAKE, localStorage);
    const dlg = document.querySelector('.consent')!;
    expect(dlg).not.toBeNull();
    expect(document.head.querySelector('script[src*="googletagmanager"]')).toBeNull();
    const buttons = [...dlg.querySelectorAll('button')].map((b) => b.textContent);
    expect(buttons).toContain('Rejeitar opcionais');
    expect(buttons).toContain('Aceitar todos');
    // Aceitar e rejeitar com o mesmo estilo
    const [rej, acc] = [...dlg.querySelectorAll('button')];
    expect(rej.className).toBe(acc.className);
  });
  it('rejeitar grava escolha negativa e não carrega scripts', () => {
    initConsent(FAKE, localStorage);
    (document.querySelector('.consent button') as HTMLButtonElement).click();
    expect(readConsent(localStorage)).toMatchObject({ analytics: false, marketing: false });
    expect(document.head.querySelector('script[src^="https://"]')).toBeNull();
  });
  it('aceitar carrega só depois do clique', () => {
    initConsent(FAKE, localStorage);
    const acc = [...document.querySelectorAll('.consent button')].find((b) => b.textContent === 'Aceitar todos') as HTMLButtonElement;
    acc.click();
    expect(document.head.querySelector('script[src*="googletagmanager"]')).not.toBeNull();
    // Fila do gtag usa o objeto arguments (não array) e consentimento vem antes do config.
    const dl = window.dataLayer as unknown[];
    expect(Array.isArray(dl[0])).toBe(false);
    expect(Array.from(dl[0] as ArrayLike<unknown>)[0]).toBe('consent');
    expect((window.fbq as unknown as { queue: unknown[] }).queue.length).toBe(2);
  });
  it('escolha granular', () => {
    const s = writeConsent(localStorage, { analytics: true, marketing: false });
    expect(scriptsFor(FAKE, s)).toEqual(['https://www.googletagmanager.com/gtag/js?id=G-TEST0000']);
    expect(JSON.parse(localStorage.getItem(CONSENT_KEY)!).v).toBe(1);
  });
  it('estado corrompido é ignorado', () => {
    localStorage.setItem(CONSENT_KEY, '{nope');
    expect(readConsent(localStorage)).toBeNull();
  });
});
