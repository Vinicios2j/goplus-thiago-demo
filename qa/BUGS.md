# Registro de bugs

Formato: ID · título · gravidade · data · arquivo · funcionalidade · reprodução · esperado · encontrado · evidência · causa raiz · correção · reteste · status.

## QA-001 · Envio se perdia após corrigir um campo
- Gravidade: alta · Data: 01/12/2026 · Arquivo: `src/quote/form.ts` (revalidação dos campos)
- Funcionalidade: formulário de cotação
- Reprodução: enviar com modelo inválido (`Spin 2021 <b>`), corrigir o campo, clicar em "Revisar mensagem".
- Esperado: prévia aparece. Encontrado: nada acontece no primeiro clique.
- Evidência: falha do E2E "prévia da mensagem…" (snapshot com o campo já corrigido e o resumo de erro ainda visível).
- Causa raiz: revalidação no `blur`; a mensagem de erro sumia no mousedown, o botão subia e o mouseup caía fora dele (clique não disparava).
- Correção: revalidar no `input` (texto) e `change` (select) enquanto o campo tem erro.
- Reteste: E2E específico "regressão QA-001" + suíte completa aprovados. Status: **corrigido**.

## QA-002 · Preview servia a 404 em todas as rotas
- Gravidade: alta (ambiente de teste/preview) · Arquivo: `vite.config.ts` (`configurePreviewServer`)
- Reprodução: `npm run preview`, abrir `/`. Esperado: home. Encontrado: título "Página não encontrada"; no build de produção servia o 404 da pasta `dist` (com a faixa demo).
- Evidência: 24 falhas na primeira execução do Playwright.
- Causa raiz: middleware respondia 404 sem checar se o arquivo existia e usava `dist/` fixo.
- Correção: só responde 404 quando o arquivo ou `index.html` não existe no `outDir` configurado.
- Reteste: suíte completa aprovada. Status: **corrigido**.

## QA-003 · LCP de 6,0 s no mobile
- Gravidade: média · Arquivo: `src/styles/home.css` (entrada do hero)
- Reprodução: Lighthouse mobile na home. Encontrado: LCP 6,0 s, "element render delay" de 3,2 s no H1.
- Causa raiz: o H1 (elemento LCP) começava com `opacity: 0` até a classe `is-loaded`, com a thread principal ocupada.
- Correção: título entra só com transform; demais elementos mantêm o fade.
- Reteste: LCP 0,9 a 2,0 s (mobile) e 0,4 s (desktop). Status: **corrigido**.

## QA-004 · CLS 0,106 nas páginas legais
- Gravidade: média · Arquivo: `vite.config.ts`
- Causa raiz: troca tardia das fontes web (Manrope/Archivo) deslocava o bloco "Minuta para revisão".
- Correção: plugin que injeta `<link rel=preload>` só para os subconjuntos latinos das duas fontes.
- Reteste: CLS 0 (privacidade mobile e home). Status: **corrigido**.

## QA-005 · Nome acessível do logo diferente do texto visível
- Gravidade: baixa · Arquivos: `partials/header.html`, `partials/footer.html`
- Evidência: Lighthouse "label-content-name-mismatch". Causa: `aria-label` diferente do texto exibido.
- Correção: removido o `aria-label`; o texto visível é o nome. Reteste: Acessibilidade 100. Status: **corrigido**.

## QA-006 · Entrada 3D perdida quando a cena começa fora da tela
- Gravidade: baixa · Arquivo: `src/scene/hero-scene.ts`
- Reprodução: largura 360 px (cena abaixo da dobra), rolar até ela depois de alguns segundos. Encontrado: cena já na pose final.
- Causa raiz: relógio da animação iniciava na montagem. Correção: inicia no primeiro quadro visível.
- Reteste: screenshot e E2E aprovados. Status: **corrigido**.

## QA-007 · Avisos da Permissions-Policy no console
- Gravidade: baixa · Arquivos: `vite.config.ts`, `public/_headers`
- Causa: `interest-cohort` e `browsing-topics` não reconhecidos pelo Chromium atual. Correção: removidos. Status: **corrigido**.

## QA-008 · Carroceria com vincos e facetas
- Gravidade: média (visual) · Arquivo: `src/scene/car.ts`
- Evidência: primeira renderização (vincos diagonais na lateral, bordas serrilhadas nos arcos).
- Causa raiz: extrusão com tampas triangulares grandes deformadas e normais suavizadas entre tampa e chanfro.
- Correção: nova geometria por seções transversais ("loft") com arcos de roda, normais contínuas e faróis projetados por raycast.
- Reteste: screenshots revisadas. Status: **corrigido**.

## QA-009 · TBT alto com WebGL por software
- Gravidade: média · Arquivos: `src/home.ts`, `src/scene/hero-scene.ts`
- Evidência: Lighthouse com TBT 6,8 a 9,0 s no mobile; tarefa longa de compilação de shaders.
- Causa raiz: SwiftShader compila e renderiza na CPU.
- Correção/mitigação: montagem em etapas que cedem a thread, `compileAsync`, materiais sem verniz no perfil leve, remoção do filtro de ruído SVG e detecção de renderização por software (fica o pôster). `?forcar3d=1` para demonstrações.
- Reteste: home 99/100 no Lighthouse; com 3D forçado ainda 59/68 (sem GPU). Status: **mitigado**, desempenho com GPU real não medido.
