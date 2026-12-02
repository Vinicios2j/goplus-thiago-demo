# Cobertura

Medida com `npx vitest run --coverage` (v8), restrita aos módulos com teste de unidade:

| Arquivo | Statements | Branches | Funções | Linhas |
|---|---|---|---|---|
| `src/quote/validate.ts` | 97,6% | 86,8% | 100% | 100% |
| `src/consent/consent.ts` | 88,9% | 75,3% | 75% | 100% |
| `src/quote/form.ts` | 0% (unidade) | 0% | 0% | 0% |

`form.ts`, `main.ts`, `home.ts` e a cena 3D são exercitados pelos 27 testes E2E, mas **a cobertura E2E não foi instrumentada nem medida**.
