# Plano de testes

Escopo: site estático (Vite multi-page), cena 3D, formulário de cotação, páginas legais, consentimento opcional, build de produção.

| Área | Tipo | Ferramenta | Arquivo |
|---|---|---|---|
| Validação de entrada, mensagem, link wa.me | Unidade | Vitest | `tests/unit/quote.test.ts` |
| Consentimento (bloqueio prévio, aceitar/rejeitar, granular, estado corrompido, fila gtag/fbq) | Unidade | Vitest + jsdom | `tests/unit/consent.test.ts` |
| Responsividade (6 larguras) | E2E | Playwright | `tests/e2e/site.spec.ts` |
| Menu, CTAs, links, legais, 404 | E2E | Playwright | idem |
| Formulário: erros, sanitização, prévia, privacidade | E2E | Playwright | idem |
| Reduced-motion, sem WebGL, GL por software, modo econômico | E2E | Playwright | idem |
| Teclado e foco | E2E | Playwright | idem |
| Segurança (cabeçalhos, CSP, requisições externas) | E2E | Playwright | idem |
| SEO demo / produção | E2E | Playwright | `site.spec.ts`, `prod.spec.ts` |
| Desempenho e acessibilidade | Auditoria | Lighthouse 13 | `qa/lighthouse/` |
| Dependências | Auditoria | npm audit | `qa/evidence/rodada-final.txt` |
| Visual | Manual com screenshots reais | Playwright + revisão | `qa/screenshots/` |

Riscos considerados: vazamento de dados do formulário (URL, storage, logs), envio automático de mensagem, XSS pelo texto digitado, scripts de terceiros sem consentimento, afirmações comerciais sem respaldo, cena 3D pesada travando a página, falta de fallback.
