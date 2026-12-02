/**
 * Arquitetura opcional de consentimento (LGPD + Guia de Cookies da ANPD).
 *
 * - Sem IDs configurados em TRACKERS: nada acontece (sem banner, sem scripts, sem armazenamento).
 * - Com IDs: nenhum script de terceiros carrega antes do aceite; "Aceitar" e "Rejeitar" têm o mesmo
 *   destaque; há escolha por categoria; a escolha pode ser revista pelo rodapé a qualquer momento.
 * - Só a escolha de consentimento é guardada (localStorage), nunca dados do formulário.
 */
export type Category = 'analytics' | 'marketing';
export interface Trackers { ga4: string; googleAds: string; metaPixel: string }
export interface ConsentState { v: number; analytics: boolean; marketing: boolean; ts: string }

export const CONSENT_KEY = 'gp-consent';
export const CONSENT_VERSION = 1;

const ID = {
  ga4: /^G-[A-Z0-9]{4,12}$/,
  googleAds: /^AW-\d{6,12}$/,
  metaPixel: /^\d{10,20}$/,
};

export function activeTrackers(t: Trackers): { ga4: string; googleAds: string; metaPixel: string } {
  return {
    ga4: ID.ga4.test(t.ga4) ? t.ga4 : '',
    googleAds: ID.googleAds.test(t.googleAds) ? t.googleAds : '',
    metaPixel: ID.metaPixel.test(t.metaPixel) ? t.metaPixel : '',
  };
}

export function neededCategories(t: Trackers): Category[] {
  const a = activeTrackers(t);
  const cats: Category[] = [];
  if (a.ga4) cats.push('analytics');
  if (a.googleAds || a.metaPixel) cats.push('marketing');
  return cats;
}

export function readConsent(storage: Storage): ConsentState | null {
  try {
    const raw = storage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as ConsentState;
    if (s.v !== CONSENT_VERSION || typeof s.analytics !== 'boolean' || typeof s.marketing !== 'boolean') return null;
    return s;
  } catch {
    return null;
  }
}

export function writeConsent(storage: Storage, choice: { analytics: boolean; marketing: boolean }): ConsentState {
  const s: ConsentState = { v: CONSENT_VERSION, analytics: choice.analytics, marketing: choice.marketing, ts: new Date().toISOString() };
  storage.setItem(CONSENT_KEY, JSON.stringify(s));
  return s;
}

/** Scripts que seriam carregados após o aceite. Retorna URLs; quem injeta é `loadAllowed`. */
export function scriptsFor(t: Trackers, s: ConsentState): string[] {
  const a = activeTrackers(t);
  const urls: string[] = [];
  if (s.analytics && a.ga4) urls.push(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(a.ga4)}`);
  if (s.marketing && a.googleAds && !urls.length) urls.push(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(a.googleAds)}`);
  if (s.marketing && a.metaPixel) urls.push('https://connect.facebook.net/en_US/fbevents.js');
  return urls;
}

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window { dataLayer?: unknown[]; gtag?: Gtag; fbq?: ((...args: unknown[]) => void) & { queue?: unknown[] } }
}

function loadAllowed(t: Trackers, s: ConsentState): void {
  const a = activeTrackers(t);
  for (const src of scriptsFor(t, s)) {
    if (document.querySelector(`script[src="${CSS.escape(src)}"]`)) continue;
    const el = document.createElement('script');
    el.async = true;
    el.src = src;
    document.head.append(el);
  }
  if ((s.analytics && a.ga4) || (s.marketing && a.googleAds)) {
    window.dataLayer = window.dataLayer || [];
    // O gtag.js só reconhece o objeto `arguments` (não arrays) na fila.
    const gtag: Gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag = gtag;
    gtag('consent', 'default', {
      analytics_storage: s.analytics ? 'granted' : 'denied',
      ad_storage: s.marketing ? 'granted' : 'denied',
      ad_user_data: s.marketing ? 'granted' : 'denied',
      ad_personalization: s.marketing ? 'granted' : 'denied',
    });
    gtag('js', new Date());
    // Sem envio de dados do formulário: apenas page_view padrão.
    if (s.analytics && a.ga4) gtag('config', a.ga4, { anonymize_ip: true });
    if (s.marketing && a.googleAds) gtag('config', a.googleAds);
  }
  if (s.marketing && a.metaPixel && !window.fbq) {
    // Fila no formato do snippet oficial; o fbevents.js processa ao carregar.
    const fbq = function (this: unknown) {
      // eslint-disable-next-line prefer-rest-params
      const args = arguments;
      const f = window.fbq as unknown as { callMethod?: (...a: unknown[]) => void; queue: unknown[] };
      if (f.callMethod) f.callMethod(...Array.from(args));
      else f.queue.push(args);
    } as unknown as NonNullable<Window['fbq']> & { push?: unknown; loaded?: boolean; version?: string };
    Object.assign(fbq, { queue: [], loaded: true, version: '2.0' });
    fbq.push = fbq;
    window.fbq = fbq;
    fbq('init', a.metaPixel);
    fbq('track', 'PageView');
  }
}

/** Monta banner e painel com DOM seguro (sem innerHTML). Só roda se houver algum rastreador válido. */
export function initConsent(t: Trackers, storage: Storage = window.localStorage): void {
  const cats = neededCategories(t);
  if (!cats.length) return;
  document.querySelectorAll<HTMLElement>('[data-consent-only]').forEach((el) => (el.hidden = false));

  const existing = readConsent(storage);
  if (existing) loadAllowed(t, existing);

  const el = (tag: string, cls?: string, text?: string) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  const dialog = el('div', 'consent') as HTMLDivElement;
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'false');
  dialog.setAttribute('aria-labelledby', 'consent-title');
  const title = el('h2', 'consent__title', 'Cookies e privacidade');
  title.id = 'consent-title';
  const text = el('p', 'consent__text', 'Usamos cookies opcionais apenas se você permitir. Os essenciais não precisam de consentimento. Você pode mudar a escolha quando quiser no rodapé.');
  const link = el('a', 'consent__link', 'Política de Cookies') as HTMLAnchorElement;
  link.href = `${import.meta.env.BASE_URL}cookies/`;
  text.append(' ', link, '.');

  const form = el('fieldset', 'consent__opts');
  form.append(el('legend', 'sr-only', 'Categorias opcionais'));
  const boxes: Partial<Record<Category, HTMLInputElement>> = {};
  const labels: Record<Category, string> = { analytics: 'Medição de audiência (Google Analytics)', marketing: 'Marketing e anúncios (Google Ads, Meta)' };
  for (const c of cats) {
    const lab = el('label', 'consent__opt') as HTMLLabelElement;
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.name = c;
    box.checked = existing ? existing[c] : false;
    boxes[c] = box;
    lab.append(box, ' ', labels[c]);
    form.append(lab);
  }
  form.hidden = true;

  const actions = el('div', 'consent__actions');
  const reject = el('button', 'btn btn--outline btn--sm', 'Rejeitar opcionais') as HTMLButtonElement;
  const accept = el('button', 'btn btn--outline btn--sm', 'Aceitar todos') as HTMLButtonElement;
  const custom = el('button', 'link-btn', 'Escolher por categoria') as HTMLButtonElement;
  const save = el('button', 'btn btn--outline btn--sm', 'Salvar escolha') as HTMLButtonElement;
  [reject, accept, custom, save].forEach((b) => (b.type = 'button'));
  save.hidden = true;
  actions.append(reject, accept, save, custom);
  dialog.append(title, text, form, actions);

  const close = () => dialog.remove();
  const decide = (choice: { analytics: boolean; marketing: boolean }) => {
    const prev = readConsent(storage);
    const s = writeConsent(storage, choice);
    close();
    // Revogação: scripts já carregados não podem ser descarregados com segurança; recarrega a página.
    if (prev && ((prev.analytics && !s.analytics) || (prev.marketing && !s.marketing))) window.location.reload();
    else loadAllowed(t, s);
  };
  reject.addEventListener('click', () => decide({ analytics: false, marketing: false }));
  accept.addEventListener('click', () => decide({ analytics: cats.includes('analytics'), marketing: cats.includes('marketing') }));
  custom.addEventListener('click', () => { form.hidden = false; save.hidden = false; custom.hidden = true; boxes[cats[0]]?.focus(); });
  save.addEventListener('click', () => decide({ analytics: !!boxes.analytics?.checked, marketing: !!boxes.marketing?.checked }));

  const open = () => { if (!dialog.isConnected) document.body.append(dialog); reject.focus(); };
  document.querySelectorAll('[data-consent-open]').forEach((b) => b.addEventListener('click', open));
  if (!existing) document.body.append(dialog);
}
