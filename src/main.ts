import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/manrope/wght.css';
import './styles/base.css';
import { DEMO, TRACKERS, WHATSAPP_NUMBER } from './config';
import { initConsent } from './consent/consent';

const root = document.documentElement;
export const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------- Modo econômico (preferência local, sem dados pessoais) ---------- */
const ECO_KEY = 'gp-eco';
type NavConn = { saveData?: boolean };
export function isEco(): boolean {
  try {
    if (localStorage.getItem(ECO_KEY) === '1') return true;
  } catch { /* armazenamento bloqueado */ }
  return !!(navigator as Navigator & { connection?: NavConn }).connection?.saveData;
}
function syncEcoButtons() {
  const on = isEco();
  root.classList.toggle('eco', on);
  document.querySelectorAll<HTMLButtonElement>('[data-eco-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(on));
    b.textContent = `Modo econômico: ${on ? 'ligado' : 'desligado'}`;
  });
}
document.querySelectorAll('[data-eco-toggle]').forEach((b) =>
  b.addEventListener('click', () => {
    try {
      if (isEco()) localStorage.removeItem(ECO_KEY);
      else localStorage.setItem(ECO_KEY, '1');
    } catch { /* ignora */ }
    syncEcoButtons();
    window.dispatchEvent(new CustomEvent('gp:eco', { detail: isEco() }));
  }),
);
syncEcoButtons();

/* ---------- Cabeçalho: estado ao rolar e menu móvel acessível ---------- */
const header = document.querySelector<HTMLElement>('[data-header]');
const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
const menu = document.querySelector<HTMLElement>('[data-menu]');
const mobileMq = window.matchMedia('(max-width: 899px)');
function setMenu(open: boolean, focusToggle = false) {
  if (!toggle || !menu) return;
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('.nav__toggle-label')!.textContent = open ? 'Fechar' : 'Menu';
  if (open && header) menu.style.setProperty('--menu-top', `${Math.max(0, header.getBoundingClientRect().bottom)}px`);
  menu.classList.toggle('is-open', open);
  root.classList.toggle('menu-open', open);
  if (mobileMq.matches) menu.inert = !open;
  if (open) menu.querySelector<HTMLElement>('a')?.focus();
  else if (focusToggle) toggle.focus();
}
if (toggle && menu) {
  const syncMq = () => { menu.inert = mobileMq.matches && toggle.getAttribute('aria-expanded') !== 'true'; if (!mobileMq.matches) setMenu(false); };
  mobileMq.addEventListener('change', syncMq);
  syncMq();
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  // Foco preso no menu aberto (botão + links), sem bloquear leitores de tela.
  document.addEventListener('focusin', (e) => {
    if (toggle.getAttribute('aria-expanded') !== 'true') return;
    const t = e.target as Node;
    if (!menu.contains(t) && t !== toggle) setMenu(false);
  });
}

/* ---------- Revelação suave no scroll (reaproveita a técnica do motion.js, MIT) ---------- */
const REVEAL = '[data-reveal]';
if (reduceMotion.matches || !('IntersectionObserver' in window)) {
  document.querySelectorAll(REVEAL).forEach((el) => el.classList.add('is-visible'));
} else {
  const io = new IntersectionObserver(
    (entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      io.unobserve(entry.target);
    }),
    { threshold: 0.15, rootMargin: '0px 0px -5% 0px' },
  );
  document.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('is-visible');
    else io.observe(el);
  });
  root.classList.add('motion-ready');
}
// Entrada do hero: uma vez, no carregamento.
requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

/* ---------- Brilho que segue o ponteiro nos cartões ---------- */
if (finePointer && !reduceMotion.matches) {
  document.querySelectorAll<HTMLElement>('[data-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      card.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });
}

/* ---------- Contato direto: no modo demo, leva ao formulário; em produção, abre o WhatsApp ---------- */
if (!DEMO) {
  document.querySelectorAll<HTMLAnchorElement>('[data-wa-direct]').forEach((a) => {
    a.href = `https://wa.me/${WHATSAPP_NUMBER}`;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
}

initConsent(TRACKERS);
