import './main';
import './styles/home.css';
import { isEco, reduceMotion } from './main';
import { initQuoteForm } from './quote/form';

initQuoteForm();

/* ---------- Cena 3D do hero: carregada sob demanda, com fallback estático ---------- */
const stage = document.querySelector<HTMLElement>('[data-stage]');
const hero = document.querySelector<HTMLElement>('[data-hero]');

/**
 * WebGL com GPU de verdade. Renderização por software (SwiftShader, llvmpipe) consome muita CPU e
 * trava a página; nesses casos fica o pôster estático. `?forcar3d=1` ignora essa checagem
 * (ferramenta de desenvolvimento/testes, não altera dados).
 */
const force3d = new URLSearchParams(location.search).get('forcar3d') === '1';
let glChecked: boolean | null = null;
function webglAvailable(): boolean {
  if (glChecked !== null) return glChecked;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return (glChecked = false);
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    glChecked = force3d || !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
  } catch {
    glChecked = false;
  }
  return glChecked;
}

type SceneHandle = { dispose: () => void };
let handle: SceneHandle | null = null;
let loading = false;

function shouldRun(): boolean {
  return !!stage && !reduceMotion.matches && !isEco() && webglAvailable();
}

let pending: { aborted: boolean } | null = null;
async function start() {
  if (handle || loading || !stage || !hero || !shouldRun()) return;
  loading = true;
  const signal = { aborted: false };
  pending = signal;
  try {
    const { mountHeroScene } = await import('./scene/hero-scene');
    if (!shouldRun() || signal.aborted) return;
    const h = await mountHeroScene(stage, hero, {}, signal);
    if (signal.aborted) h.dispose();
    else handle = h;
  } catch (err) {
    // Sem 3D: o pôster estático continua visível e a cotação funciona normalmente.
    stage.dataset.scene = 'fallback';
    if (import.meta.env.DEV) console.warn('Cena 3D indisponível', err);
  } finally {
    loading = false;
  }
}
function stop() {
  if (pending) pending.aborted = true;
  handle?.dispose();
  handle = null;
}

if (stage) {
  stage.dataset.scene = 'poster';
  if (!webglAvailable()) stage.dataset.gpu = 'none';
  const kick = () => {
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(() => void start(), { timeout: 1500 });
    else setTimeout(() => void start(), 300);
  };
  if (document.readyState === 'complete') kick();
  else window.addEventListener('load', kick, { once: true });
  window.addEventListener('gp:eco', () => (isEco() ? stop() : void start()));
  reduceMotion.addEventListener('change', () => (reduceMotion.matches ? stop() : void start()));
}
