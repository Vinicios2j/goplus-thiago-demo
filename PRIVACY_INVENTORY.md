# Inventário de privacidade (o que o site realmente trata)

Estado: build DEMO e build de produção sem rastreadores (configuração atual). Verificado por testes automatizados (ver `QA_REPORT.md`).

## Dados pessoais

| Dado | Coleta | Onde fica | Sai do navegador? | Base legal sugerida |
|---|---|---|---|---|
| Nome | Formulário (obrigatório) | Memória da página (DOM). Some ao recarregar/fechar. | Só se a pessoa abrir o WhatsApp e enviar (produção). Nunca no modo DEMO. | Procedimentos preliminares de contrato a pedido do titular (art. 7º, V) |
| Tipo de veículo | Formulário (obrigatório) | Idem | Idem | Idem |
| Modelo e ano | Formulário (obrigatório) | Idem | Idem | Idem |
| Plano de interesse | Formulário (opcional) | Idem | Idem | Idem |
| Número e perfil do WhatsApp | Só no app WhatsApp, quando a pessoa envia | WhatsApp/Meta e celular do consultor | n/a (fora do site) | Idem; política do WhatsApp |
| IP, user agent, data/hora | Logs da hospedagem (a definir) | Provedor de hospedagem | n/a | Legítimo interesse / Marco Civil art. 15 (confirmar) |

Não coletado: CPF, placa, RG/CNH, endereço, e-mail, telefone digitado, dados de pagamento, geolocalização, foto. Não há opt-in de marketing (sem backend não haveria onde guardá-lo; se for criado no futuro, deve ser separado e desmarcado).

## Garantias verificadas por teste

- Dados do formulário não vão para a URL (sem parâmetros), `localStorage`, `sessionStorage`, cookies ou console (E2E "prévia da mensagem no modo demo…").
- Nenhuma requisição para fora de `localhost` em todas as páginas e fluxos do modo demo, incluindo a cena 3D (E2E com coleta de todas as requisições).
- CSP sem nenhuma origem de terceiros; nenhuma violação registrada.
- Texto digitado é escrito só com `textContent`; regra de lint proíbe `innerHTML`/`outerHTML`/`insertAdjacentHTML`.
- No modo DEMO o link do WhatsApp fica desativado e nada abre ao clicar.

## Armazenamento no navegador

| Chave | Tipo | Quando | Conteúdo | Necessidade |
|---|---|---|---|---|
| `gp-eco` | localStorage | Só se a pessoa liga o modo econômico | `"1"` | Estritamente necessário (atende pedido do usuário) |
| `gp-consent` | localStorage | Só se houver rastreadores configurados e a pessoa escolher | versão, analytics/marketing (booleanos), data | Registro da escolha de consentimento |

Cookies: nenhum.

## Terceiros

| Terceiro | Situação atual |
|---|---|
| Google Fonts / CDNs | Não usados (fontes locais, Three.js empacotado) |
| WhatsApp (wa.me) | Só link clicável na produção; nenhuma chamada automática |
| Instagram | Só link clicável |
| GA4 / Google Ads / Meta Pixel | Desligados; arquitetura pronta com consentimento prévio |
| Hospedagem | A definir (pendência) |

## Pendências para o controlador

Nome/razão social e documento, endereço, canal de privacidade/encarregado, papel da Gol Plus no tratamento, prazo de guarda das conversas, provedor de hospedagem e prazo dos logs, data de publicação das políticas.
