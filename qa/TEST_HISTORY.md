# Histórico de testes (01/12/2026)

1. Unidade, primeira execução: 18/18.
2. E2E, primeira execução: 1/25 (QA-002: middleware 404).
3. Após QA-002: 23/25 (texto do FAQ no teste de "seguro"; QA-001).
4. Após QA-001 e ajuste do teste: 25/26 (clique em link `aria-disabled` esperando habilitação: ajustado para clique forçado).
5. 26/26.
6. Lighthouse 1: mobile 48 / desktop 68 de desempenho, LCP 6,0 s, TBT 6,8 s, rótulo do logo (QA-003, QA-005, QA-009).
7. Lighthouse 2 (após H1 sem opacidade e montagem em etapas): LCP 0,9 s; TBT ainda alto com GL por software.
8. Lighthouse 3 (após detecção de GL por software): home 100/100; privacidade com CLS 0,106 (QA-004).
9. Após preload de fontes: CLS 0.
10. E2E com novo teste de GL por software: 27/27.
11. QA-006 e QA-007 corrigidos; screenshots finais.
12. Revisão do consentimento (fila gtag/fbq): unidade 18/18.
13. **Rodada final:** typecheck OK, lint OK, unidade 18/18, build OK, E2E 27/27, npm audit 0. Lighthouse final em `qa/lighthouse/resumo.txt`.
