# Relatório de QA

Data: 01/12/2026 · Ambiente: Linux, Node 24.22.2, Chromium 1255 (Playwright 1.65.1) com WebGL por software (SwiftShader), Lighthouse 13.6.0. URL testada: `http://localhost:4173` (`vite preview` do build, com os cabeçalhos de segurança). Build de produção de teste em `http://localhost:4174` com domínio fictício.

**Resultado: APROVADO COM RESSALVAS** (ressalvas na seção Limitações; nenhuma falha crítica pendente).

## Números

| Etapa | Resultado |
|---|---|
| Typecheck (`tsc --noEmit`) | OK |
| Lint (ESLint + typescript-eslint, regra que proíbe innerHTML) | 0 erros, 0 avisos |
| Testes de unidade (Vitest) | 18/18 aprovados |
| Testes E2E (Playwright) | 27/27 aprovados (25 no build demo, 2 no build de produção) |
| `npm audit` | 0 vulnerabilidades |
| Build | OK; JS inicial da home ~14 kB (main + home); Three.js 556 kB (137 kB gzip) carregado só sob demanda |

Evidência bruta da rodada final: `qa/evidence/rodada-final.txt` e `qa/evidence/playwright-results.json`.

## Cobertura medida (Vitest, v8, só módulos com teste de unidade)

| Arquivo | Linhas | Ramos |
|---|---|---|
| `src/quote/validate.ts` | 100% | 86,8% |
| `src/consent/consent.ts` | 100% | 75,3% |
| `src/quote/form.ts` | 0% em unidade (coberto pelos E2E, cobertura E2E não medida) | — |

Não houve medição de cobertura para `main.ts`, `home.ts` e a cena 3D: são exercitados pelos E2E, mas sem instrumentação.

## O que os E2E cobrem

- **Larguras** 1440, 1920, 768 (tablet), 360, 390 e 430: sem rolagem horizontal, H1 e CTAs visíveis, navegação certa por largura, sem erros de console, sem requisições externas.
- **Menu móvel:** `aria-expanded`, foco no primeiro link, Esc fecha e devolve o foco, link fecha e rola até a seção.
- **CTAs:** segmentos e planos pré-selecionam veículo e plano, foco vai para o campo vazio, nada na URL.
- **Links:** todos os internos de todas as páginas respondem 200; únicos externos são o Instagram (e o WhatsApp na produção).
- **Páginas legais:** acesso direto e recarregamento, `noindex`, pendências visíveis, sem usar "seguro" como sinônimo. **404:** status 404 em caminho inexistente e volta ao início.
- **Cotação:** erros acessíveis (resumo com `role=alert` focado, `aria-invalid`, mensagens por campo, links para os campos), caracteres de controle/bidi e HTML rejeitados sem renderizar, limite de 60 caracteres, prévia exata da mensagem, link desativado no demo (clique forçado não abre nada), dados fora de URL/armazenamento/cookies/console, "Editar dados" mantém os valores. Regressão do QA-001.
- **Produção:** depois da prévia, href `https://wa.me/5511988819512?text=` + `encodeURIComponent(mensagem)`, `target=_blank`, `rel=noopener noreferrer`, nenhuma aba aberta sozinha; canonical, robots e sitemap com o domínio.
- **Reduced-motion e sem WebGL:** sem canvas, Three.js não baixado (reduced-motion), pôster visível, conteúdo revelado, cotação funcionando.
- **GL por software:** pôster mantido e Three.js não baixado; com `?forcar3d=1` a cena carrega sob demanda e fica ativa.
- **Modo econômico:** desliga a cena, lembra a preferência após recarregar, religa.
- **Teclado:** skip link primeiro e visível, foco visível, FAQ por Enter, formulário inteiro por teclado.
- **Segurança:** CSP, nosniff, Referrer-Policy, Permissions-Policy presentes, sem HSTS no demo, zero violações de CSP, zero requisições externas, sem banner de cookies.
- **SEO:** title, description, `lang=pt-BR`, um H1, hierarquia de headings, Open Graph, sem schema.org, robots bloqueando no demo.

## Lighthouse (valores reais desta máquina, `qa/lighthouse/`)

| Página | Perf. | Acess. | Boas práticas | SEO | LCP | CLS | TBT |
|---|---|---|---|---|---|---|---|
| Home, mobile | 99 | 100 | 100 | 63* | 2,0 s | 0 | 60 ms |
| Home, desktop | 100 | 100 | 100 | 63* | 0,4 s | 0 | 0 ms |
| Home com 3D forçado, mobile | 59 | 100 | 100 | 63* | 3,7 s | 0 | 7.810 ms |
| Home com 3D forçado, desktop | 68 | 100 | 100 | 63* | 0,9 s | 0 | 2.090 ms |
| Privacidade, mobile | 100 | 100 | 100 | 63* | 0,9 s | 0 | 0 ms |

\* SEO 63 é intencional: o modo DEMO usa `noindex,nofollow` (auditoria "is-crawlable"). No build de produção essa meta muda para `index,follow`.

Leitura honesta: o Chromium desta máquina não tem GPU, então o Lighthouse padrão mede o caminho do pôster estático (o site detecta renderização por software e não carrega o 3D). Forçando o 3D, o TBT alto vem da compilação de shaders na CPU (SwiftShader, com a CPU 4x mais lenta no perfil mobile). **O desempenho da cena com GPU real não foi medido aqui.**

## Bugs

Detalhes em `qa/BUGS.md`. 9 encontrados, 8 corrigidos com reteste, 1 mitigado (limitação de ambiente).

| ID | Título | Gravidade | Status |
|---|---|---|---|
| QA-001 | Clique em "Revisar mensagem" se perdia após corrigir um campo | Alta | Corrigido + teste de regressão |
| QA-002 | Preview servia a 404 em todas as rotas (e de outra pasta no build de produção) | Alta (ambiente de teste) | Corrigido |
| QA-003 | LCP de 6,0 s no mobile (H1 com opacidade 0 na entrada) | Média | Corrigido (0,9 a 2,0 s) |
| QA-004 | CLS 0,106 nas páginas legais (troca de fonte) | Média | Corrigido (0) |
| QA-005 | Nome acessível do logo diferente do texto visível | Baixa | Corrigido |
| QA-006 | Entrada da cena 3D perdida quando ela começava fora da tela | Baixa | Corrigido |
| QA-007 | Avisos de console por recursos não reconhecidos na Permissions-Policy | Baixa | Corrigido |
| QA-008 | Carroceria extrudada com vincos e facetas | Média (visual) | Corrigido (nova geometria loft) |
| QA-009 | TBT alto com WebGL por software | Média | Mitigado (pôster em GL por software) |

Também corrigido em revisão de código: fila do `gtag` usava arrays em vez do objeto `arguments` (não funcionaria com o gtag.js real) e stub do Meta Pixel fora do formato oficial. Teste de unidade adicionado.

## Revisão visual

Screenshots reais em `qa/screenshots/` (do build, com 3D ativo): `home-desktop-hero/full`, `home-mobile-hero/full`, `home-1920-hero`, `home-tablet-hero`, `home-430-hero`, `home-360-hero`, `home-sem-gpu-poster`, `mobile-menu-aberto`, `cotacao-erros`, `cotacao-previa-demo`, `pagina-404`, `privacidade-desktop/mobile`. Revisadas uma a uma; ajustes feitos: enquadramento e escala do carro, piso e reflexo, brilho laranja no capô, título do hero, máscara nas bordas do canvas, faixa demo curta no mobile, rótulo "Até 10 dias".

## Limitações e o que não foi testado

- Sem GPU nesta máquina: a cena foi validada em WebGL por software; fluidez e consumo em celulares reais não foram medidos.
- Sem testes em Safari/iOS e Firefox (só Chromium). `mask-composite` tem prefixo `-webkit-` para Safari, sem verificação real.
- O link real do WhatsApp foi validado só pelo `href` (nenhuma mensagem foi enviada, de propósito).
- A arquitetura de consentimento foi testada em unidade (jsdom) com IDs fictícios, não com contas reais.
- Leitor de tela real (NVDA/VoiceOver) não foi usado; a acessibilidade foi verificada por Lighthouse, atributos ARIA e navegação por teclado.
- Textos legais são minutas: precisam dos dados pendentes e de revisão jurídica.
- No celular, o carro aparece logo abaixo dos botões do hero (decisão: texto e CTA primeiro); na dobra de 360 a 430 px ele começa a aparecer no fim da tela.
