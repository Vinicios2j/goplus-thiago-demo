/**
 * Configuração central do site.
 *
 * MODO DEMO (padrão): o formulário só mostra a prévia da mensagem; nenhum link do WhatsApp fica ativo
 * e o site sai com noindex,nofollow. Para ligar a integração real, gere o build com
 * `npm run build:prod` (VITE_DEMO=false em .env.production-real). Veja o README.
 */
export const DEMO: boolean = import.meta.env.VITE_DEMO !== 'false';

/** Número do consultor no formato internacional, só dígitos (wa.me não aceita +, espaços ou traços). */
export const WHATSAPP_NUMBER = '5511988819512';
export const WHATSAPP_DISPLAY = '(11) 98881-9512';
export const CONSULTANT_NAME = 'Thiago';

/**
 * Rastreadores opcionais. Deixe vazio enquanto não houver contas reais e base legal definida.
 * Com todos vazios, nenhum script de terceiros é carregado e nenhum banner aparece.
 * Ao preencher, ajuste também a CSP (README > Integrações).
 */
export const TRACKERS = {
  /** Google Analytics 4, ex.: "G-XXXXXXXXXX" */
  ga4: '',
  /** Google Ads, ex.: "AW-XXXXXXXXXX" */
  googleAds: '',
  /** Meta Pixel, só dígitos */
  metaPixel: '',
};
