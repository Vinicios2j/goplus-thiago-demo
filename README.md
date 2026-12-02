# Site demonstrativo · Thiago Azevedo, consultor Gol Plus

Proposta comercial independente: um site de divulgação e pedido de cotação de proteção veicular, com hero 3D em tempo real. **Não é o site oficial**, não está publicado e, no modo padrão (DEMO), não envia mensagens.

## Stack e por quê

| Peça | Escolha | Motivo |
|---|---|---|
| Build | Vite 7 + TypeScript 6 (multi-page) | HTML estático por página (SEO, acesso direto e recarregamento em qualquer hospedagem), bundle dividido, sem framework. |
| 3D | Three.js 0.187 | Carro modelado em código (superfície "loft" própria), sem ativo de terceiros. O chunk do Three (~137 kB gzip) só baixa sob demanda. |
| UI | HTML + CSS + TS puro | React não traria ganho para uma landing estática. |
| Fontes | Archivo e Manrope (Fontsource, OFL), locais | Sem requisição a Google Fonts. Só os subconjuntos latinos são pré-carregados. |
| Testes | Vitest + jsdom, Playwright 1.65, Lighthouse 13 | Unidade (validação, mensagem, consentimento), E2E em 6 larguras, desempenho. |
| Backend | nenhum | O formulário monta a mensagem no navegador. |

Dependências de execução: `three`, `@fontsource-variable/archivo`, `@fontsource-variable/manrope`. O resto é ferramenta de desenvolvimento.

## Comandos

```bash
npm install
npm run dev          # http://localhost:5173 (desenvolvimento)
npm run build        # typecheck + build estático em dist/ (MODO DEMO)
npm run preview      # http://localhost:4173, com os mesmos cabeçalhos de segurança da produção
npm run lint
npm run typecheck
npm test             # testes de unidade (Vitest)
npm run test:e2e     # Playwright (faz o build demo e um build de produção de teste sozinho)
npm run assets       # regenera pôster AVIF/WebP, imagem OG e ícones a partir da própria cena (precisa do npm run dev rodando)
```

## Como apresentar a demonstração

1. `npm run build && npm run preview`
2. Abra **http://localhost:4173** em tela cheia (Chrome ou Edge com aceleração de hardware).
3. Roteiro sugerido: hero 3D (mova o mouse e role devagar) → segmentos ("Cotar para moto" já preenche o formulário) → benefícios com ressalva → planos ("Cotar o plano Plus") → cotação: envie vazio para mostrar os erros acessíveis, depois preencha e mostre a **prévia da mensagem** e o aviso de modo demonstração → rodapé, páginas legais e 404.
4. Se a máquina não tiver GPU (VM, área remota, aceleração desligada), o site mostra o pôster estático de propósito. Para forçar o 3D mesmo assim: `http://localhost:4173/?forcar3d=1` (pode ficar lento sem GPU).
5. Para mostrar o fallback: modo econômico no rodapé, ou ative "reduzir movimento" no sistema.

## Modo DEMO e integração real com o WhatsApp

- **Padrão (DEMO):** `.env` tem `VITE_DEMO=true`. A faixa "Proposta demonstrativa" aparece, o site sai com `noindex,nofollow` e `robots.txt` bloqueia tudo. O formulário mostra só a prévia; o botão "Abrir no WhatsApp" fica desativado e os links de contato levam ao formulário.
- **Real:** preencha `VITE_SITE_URL` em `.env.production-real` (https, sem barra final) e rode `npm run build:prod`. Sem o domínio, o build para com erro (de propósito).
  - Depois da prévia, o botão vira um link `https://wa.me/5511988819512?text=…` (texto com `encodeURIComponent`), que abre em nova aba e **só preenche** a conversa: a pessoa ainda precisa tocar em enviar no WhatsApp.
  - Saem também `canonical`, `og:url`, `og:image` absolutos, `robots.txt` liberado e `sitemap.xml`.
- Número e nome do consultor: `src/config.ts` (`WHATSAPP_NUMBER`, só dígitos com DDI; `WHATSAPP_DISPLAY`; `CONSULTANT_NAME`). O número também aparece em texto no rodapé (`partials/footer.html`) e nas páginas legais.

## Integrações opcionais (GA4, Google Ads, Meta Pixel)

Desligadas por padrão. Com `TRACKERS` vazio em `src/config.ts`, nenhum script de terceiros carrega, não há banner nem cookies.

Para ligar (somente com contas reais e base legal definida):
1. Preencha os IDs em `TRACKERS` (formato validado; ID inválido é ignorado).
2. Amplie a CSP em `vite.config.ts` (`CSP`) **e** em `public/_headers`:
   - GA4/Ads: `script-src https://www.googletagmanager.com`; `connect-src https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://*.g.doubleclick.net`; `img-src https://*.google-analytics.com https://www.googletagmanager.com https://*.g.doubleclick.net`.
   - Meta: `script-src https://connect.facebook.net`; `connect-src https://www.facebook.com`; `img-src https://www.facebook.com`.
3. Atualize a Política de Cookies (tabela com cada cookie) e o `PRIVACY_INVENTORY.md`.

O que a arquitetura já garante (`src/consent/consent.ts`, testado em `tests/unit/consent.test.ts`): nada carrega antes do aceite; "Aceitar todos" e "Rejeitar opcionais" têm o mesmo estilo; escolha por categoria (medição e marketing); Consent Mode do Google com padrão negado; revogação pelo link "Preferências de cookies" no rodapé (recarrega a página para descarregar scripts); só a escolha fica guardada (`gp-consent`), nunca dados do formulário.

## Deploy (não feito)

Saída 100% estática em `dist/`. Cada página é `pasta/index.html`, então `/privacidade/`, `/cookies/` e `/termos/` funcionam com acesso direto e F5. Caminhos inexistentes devem servir `404.html` com status 404 (padrão em Netlify, Cloudflare Pages, GitHub Pages).

- Netlify e Cloudflare Pages leem `public/_headers` (copiado para `dist/`). Em outras hospedagens, replique os cabeçalhos de `SECURITY_HEADERS` em `vite.config.ts`.
- `X-Frame-Options`, `frame-ancestors` e HSTS só funcionam como cabeçalho HTTP (não por meta tag). Ligue o HSTS (linha comentada em `_headers`) só depois que o HTTPS do domínio definitivo estiver funcionando.
- O site assume hospedagem na raiz do domínio (`base: '/'`). Para subpasta (ex.: GitHub Pages de projeto), ajuste `base` e os links absolutos dos parciais.

## Estrutura

```
index.html, privacidade/, cookies/, termos/, 404.html   páginas
partials/            cabeçalho, rodapé e faixa demo (injetados no build pelo plugin em vite.config.ts)
src/main.ts          camada comum: menu móvel, revelação no scroll, modo econômico, consentimento
src/home.ts          home: formulário + carregamento sob demanda da cena 3D
src/scene/           car.ts (modelo procedural) e hero-scene.ts (luz, piso, escudo, câmera, animação)
src/quote/           validação, montagem da mensagem e formulário
src/consent/         arquitetura opcional de consentimento
src/styles/          base.css (tokens e componentes) e home.css
public/              favicon, manifest, _headers, imagens geradas (pôster, OG)
tools/               páginas só de desenvolvimento para gerar o pôster e a imagem OG
scripts/             geração de assets e screenshots de QA
tests/               unit/ e e2e/
qa/                  relatórios, evidências, screenshots e Lighthouse
```

## Checklist de aprovação antes de publicar

- [ ] Thiago aprova textos, tom e a ideia do wordmark provisório.
- [ ] Logotipo autorizado (Gol Plus e/ou do consultor) e autorização de uso da marca "Gol Plus".
- [ ] Foto autorizada do consultor (hoje há um monograma "TA").
- [ ] Gol Plus confirma a lista de benefícios, o limite de R$ 70 mil para terceiros e a descrição de cada plano.
- [ ] Dados do responsável preenchidos nas páginas legais (todos os `pendente`), revisão jurídica.
- [ ] Domínio definido, `VITE_SITE_URL` preenchido e `npm run build:prod`.
- [ ] Teste real do link do WhatsApp em um celular (abrir e conferir a mensagem, sem enviar).
- [ ] Hospedagem com os cabeçalhos de segurança; HSTS depois do HTTPS.
- [ ] Se houver analytics/anúncios: IDs reais, CSP ampliada, Política de Cookies atualizada.
- [ ] Rodar `npm run test:e2e` e o Lighthouse na URL final.

Veja também: `CONTENT_VALIDATION.md`, `PRIVACY_INVENTORY.md`, `ASSET_LICENSES.md` e `QA_REPORT.md`.

## Publicação no GitHub Pages (demonstração)

- Endereço: https://vinicios2j.github.io/goplus-thiago-demo/
- O Pages é servido pelo branch `gh-pages` (Settings → Pages → Deploy from a branch → `gh-pages` / root). O `main` tem só o código-fonte.
- Para republicar depois de alterar o site: `npm run deploy:pages`. O comando gera o build em modo demonstração no subcaminho `/goplus-thiago-demo/` e envia esse build para o `gh-pages`.
- Os cabeçalhos de segurança de `public/_headers` não valem no GitHub Pages, porque ele não aceita cabeçalhos personalizados. Valem na hospedagem definitiva (Netlify, Cloudflare Pages e similares).
