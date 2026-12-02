import { CONSULTANT_NAME, DEMO, WHATSAPP_NUMBER } from '../config';
import { buildMessage, buildWhatsAppUrl } from './message';
import { validateQuote, type FieldErrors, type QuoteInput } from './validate';

const FIELDS: (keyof QuoteInput)[] = ['nome', 'veiculo', 'modelo', 'plano'];
const LABELS: Record<keyof QuoteInput, string> = { nome: 'Nome', veiculo: 'Tipo de veículo', modelo: 'Modelo e ano', plano: 'Plano' };

/**
 * Formulário de cotação. Regras:
 * - os dados ficam só na memória da página (sem localStorage, URL, analytics ou console);
 * - todo texto digitado é escrito com textContent, nunca innerHTML;
 * - no modo DEMO o link do WhatsApp fica desativado; em produção ele só é aberto por clique.
 */
export function initQuoteForm(): void {
  const form = document.querySelector<HTMLFormElement>('[data-quote-form]');
  const preview = document.querySelector<HTMLElement>('[data-quote-preview]');
  if (!form || !preview) return;
  const summary = form.querySelector<HTMLElement>('#form-errors')!;
  const text = preview.querySelector<HTMLElement>('[data-preview-text]')!;
  const link = preview.querySelector<HTMLAnchorElement>('[data-wa-link]')!;
  const title = preview.querySelector<HTMLElement>('[data-preview-title]')!;
  const control = (name: keyof QuoteInput) => form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement;

  preview.querySelectorAll<HTMLElement>('[data-demo-only]').forEach((el) => (el.hidden = !DEMO));

  /* Pré-seleção vinda dos CTAs de segmentos e planos (sem parâmetros na URL). */
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('[data-preselect-vehicle],[data-preselect-plan]');
    if (!a) return;
    const v = a.dataset.preselectVehicle;
    const p = a.dataset.preselectPlan;
    if (v) control('veiculo').value = v;
    if (p) control('plano').value = p;
    if (!preview.hidden) showForm(false);
    // Depois da rolagem suave, o foco vai para o primeiro campo vazio.
    window.setTimeout(() => {
      const first = FIELDS.map(control).find((c) => c.required && !c.value) ?? control('nome');
      first.focus({ preventScroll: true });
    }, 450);
  });

  const setError = (name: keyof QuoteInput, msg?: string) => {
    const c = control(name);
    const err = form.querySelector<HTMLElement>(`#f-${name}-err`)!;
    c.toggleAttribute('aria-invalid', !!msg);
    if (msg) c.setAttribute('aria-invalid', 'true');
    err.textContent = msg ?? '';
    err.hidden = !msg;
    c.closest('.field')?.classList.toggle('field--invalid', !!msg);
  };

  const renderSummary = (errors: FieldErrors) => {
    summary.replaceChildren();
    const keys = FIELDS.filter((k) => errors[k]);
    if (!keys.length) { summary.hidden = true; return; }
    const p = document.createElement('p');
    p.textContent = keys.length === 1 ? 'Corrija 1 campo para continuar:' : `Corrija ${keys.length} campos para continuar:`;
    const ul = document.createElement('ul');
    for (const k of keys) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#f-${k}`;
      a.textContent = `${LABELS[k]}: ${errors[k]}`;
      a.addEventListener('click', (ev) => { ev.preventDefault(); control(k).focus(); });
      li.append(a);
      ul.append(li);
    }
    summary.append(p, ul);
    summary.hidden = false;
  };

  const read = (): QuoteInput => ({
    nome: control('nome').value,
    veiculo: control('veiculo').value,
    modelo: control('modelo').value,
    plano: control('plano').value,
  });

  // Campo com erro é revalidado enquanto a pessoa corrige. (No blur, a mensagem sumindo deslocava
  // o botão de envio no meio do clique e o envio se perdia: bug QA-001.)
  FIELDS.forEach((name) => {
    const c = control(name);
    const ev = c instanceof HTMLSelectElement ? 'change' : 'input';
    c.addEventListener(ev, () => {
      if (!c.hasAttribute('aria-invalid')) return;
      const r = validateQuote(read());
      setError(name, r.ok ? undefined : r.errors[name]);
    });
  });

  function showForm(focus = true) {
    preview!.hidden = true;
    form!.hidden = false;
    text.textContent = '';
    link.removeAttribute('target');
    link.href = '#cotacao';
    link.setAttribute('aria-disabled', 'true');
    if (focus) control('nome').focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const result = validateQuote(read());
    FIELDS.forEach((k) => setError(k, result.ok ? undefined : result.errors[k]));
    if (!result.ok) {
      renderSummary(result.errors);
      summary.focus();
      return;
    }
    renderSummary({});
    const message = buildMessage(result.data, CONSULTANT_NAME);
    text.textContent = message;
    if (DEMO) {
      link.href = '#cotacao';
      link.setAttribute('aria-disabled', 'true');
      link.removeAttribute('target');
    } else {
      link.href = buildWhatsAppUrl(WHATSAPP_NUMBER, message);
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.removeAttribute('aria-disabled');
    }
    form.hidden = true;
    preview.hidden = false;
    title.focus();
  });

  link.addEventListener('click', (e) => {
    if (link.getAttribute('aria-disabled') === 'true') e.preventDefault();
  });
  preview.querySelector('[data-preview-edit]')!.addEventListener('click', () => showForm(true));
}
