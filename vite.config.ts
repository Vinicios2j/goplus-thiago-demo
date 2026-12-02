import { defineConfig, loadEnv, type Plugin } from 'vite';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = __dirname;

/** Páginas públicas do site (multi-page, funcionam em hospedagem estática com acesso direto). */
const PAGES: Record<string, { file: string; path: string; sitemap: boolean }> = {
  home: { file: 'index.html', path: '/', sitemap: true },
  privacidade: { file: 'privacidade/index.html', path: '/privacidade/', sitemap: true },
  cookies: { file: 'cookies/index.html', path: '/cookies/', sitemap: true },
  termos: { file: 'termos/index.html', path: '/termos/', sitemap: true },
  notFound: { file: '404.html', path: '/404.html', sitemap: false },
};

/** Cabeçalhos de segurança. O mesmo conjunto vai para `vite preview` e para `public/_headers`. */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  "worker-src 'none'",
].join('; ');

export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy': CSP,
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy':
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

/** Subcaminho de publicação (ex.: GitHub Pages em /nome-do-repo/). Padrão: raiz. */
const BASE = (() => {
  const b = process.env.BASE_PATH || '/';
  return ('/' + b + '/').replace(/\/{2,}/g, '/');
})();

function partial(name: string): string {
  return readFileSync(resolve(root, 'partials', `${name}.html`), 'utf8');
}

/** Pré-carrega só os subconjuntos latinos das fontes (evita troca tardia de fonte e deslocamento de layout). */
function fontPreloadPlugin(): Plugin {
  return {
    name: 'goplus-font-preload',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const files = Object.keys(ctx.bundle ?? {}).filter((f) => /(archivo-latin-wdth|manrope-latin-wght)-normal-[\w-]+\.woff2$/.test(f));
        const tags = files.map((f) => `<link rel="preload" href="${BASE}${f}" as="font" type="font/woff2" crossorigin>`).join('\n    ');
        return html.replace('</title>', `</title>\n    ${tags}`);
      },
    },
  };
}

function pagesPlugin(env: Record<string, string>): Plugin {
  const demo = env.VITE_DEMO !== 'false';
  const siteUrl = (env.VITE_SITE_URL || '').replace(/\/+$/, '');
  return {
    name: 'goplus-pages',
    config(_, { command }) {
      if (command === 'build' && !demo && !/^https:\/\/[^/]+$/.test(siteUrl)) {
        throw new Error(
          'Build de produção (VITE_DEMO=false) exige VITE_SITE_URL com https e sem barra final. Veja README > Produção.',
        );
      }
    },
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const rel = ctx.path.replace(/^\//, '');
        const page = Object.values(PAGES).find((p) => p.file === rel || p.file === rel + 'index.html');
        const pagePath = page?.path ?? '/';
        const meta: string[] = [];
        if (demo) {
          meta.push('<meta name="robots" content="noindex,nofollow">');
        } else {
          meta.push('<meta name="robots" content="index,follow">');
          if (page && page.sitemap) meta.push(`<link rel="canonical" href="${siteUrl}${pagePath}">`);
          meta.push(`<meta property="og:url" content="${siteUrl}${pagePath}">`);
          meta.push(`<meta property="og:image" content="${siteUrl}/images/og-cover.jpg">`);
        }
        const demoBar = demo
          ? partial('demo-bar')
          : '';
        return html
          .replace('<!--@meta-->', meta.join('\n    '))
          .replace('<!--@demo-bar-->', demoBar)
          .replace('<!--@header-->', partial('header'))
          .replace('<!--@footer-->', partial('footer'))
          .replaceAll('%YEAR%', String(new Date().getFullYear()))
          // Links internos (<a href="/...">) não são reescritos pelo Vite: aplica o subcaminho aqui.
          .replace(/(<a\b[^>]*?\shref=")\/(?!\/)/g, `$1${BASE}`);
      },
    },
    generateBundle() {
      // robots.txt e sitemap.xml: bloqueio total no modo demo, versão de produção com o domínio definido.
      const robots = demo
        ? 'User-agent: *\nDisallow: /\n'
        : `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots });
      if (!demo) {
        const today = new Date().toISOString().slice(0, 10);
        const urls = Object.values(PAGES)
          .filter((p) => p.sitemap)
          .map((p) => `  <url><loc>${siteUrl}${p.path}</loc><lastmod>${today}</lastmod></url>`)
          .join('\n');
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
        });
      }
    },
    configurePreviewServer(server) {
      // Hospedagens estáticas servem 404.html para caminhos inexistentes; o preview imita isso.
      const outDir = resolve(root, server.config.build.outDir);
      server.middlewares.use((req, res, next) => {
        if (req.method !== 'GET' || !req.url) return next();
        const path = decodeURIComponent(req.url.split('?')[0]);
        const file = resolve(outDir, '.' + path);
        const exists = file.startsWith(outDir) && (path.endsWith('/') ? existsSync(resolve(file, 'index.html')) : existsSync(file) || existsSync(resolve(file, 'index.html')));
        const notFound = resolve(outDir, '404.html');
        if (exists || !existsSync(notFound)) return next();
        res.statusCode = 404;
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
        res.end(readFileSync(notFound));
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, root, 'VITE_');
  return {
    appType: 'mpa',
    base: BASE,
    plugins: [pagesPlugin(env), fontPreloadPlugin()],
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      assetsInlineLimit: 0,
      // O chunk do Three.js (~137 kB gzip) só é baixado sob demanda, depois do carregamento da página.
      chunkSizeWarningLimit: 600,
      modulePreload: { polyfill: false },
      rollupOptions: {
        input: Object.fromEntries(Object.entries(PAGES).map(([k, p]) => [k, resolve(root, p.file)])),
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
          },
        },
      },
    },
    preview: { headers: SECURITY_HEADERS },
    server: { headers: { 'Referrer-Policy': SECURITY_HEADERS['Referrer-Policy'] } },
  };
});
