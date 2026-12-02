# Validação de conteúdo

Fonte de referência: briefing do projeto e o site atual (golplus-thiago.netlify.app), lido em 01/12/2026 só como referência de conteúdo, sem copiar código ou textos.

Legenda: ✅ veio do briefing ou do site atual · ✍️ redação nova sem afirmação factual · ⚠️ precisa de confirmação do cliente · ⛔ omitido de propósito

## Fatos usados no site

| Conteúdo | Onde aparece | Origem | Status |
|---|---|---|---|
| Thiago Azevedo, consultor da Gol Plus Proteção Veicular | Cabeçalho, hero, sobre, rodapé | Briefing / site atual | ✅ ⚠️ confirmar autorização de uso da marca |
| WhatsApp (11) 98881-9512 | Rodapé, prévia, `src/config.ts` | Briefing | ✅ |
| Instagram @thiago.golplus | Sobre, rodapé | Briefing | ✅ |
| Itaquaquecetuba e Alto Tietê (SP) | Hero, sobre, FAQ, rodapé | Briefing | ✅ |
| Público: carros, motos, motoristas de aplicativo, frotas | Segmentos, FAQ, formulário | Briefing | ✅ |
| Planos Plus (mais completo), Confort (completo), Pop (básico), Roubo e Furto (proteção direcionada) | Planos, formulário | Briefing | ✅ descrições em uma linha, sem coberturas |
| Assistência 24 h | Hero, benefícios | Briefing | ✅ com ressalva |
| Reboque ilimitado em caso de colisão | Hero, benefícios | Briefing | ✅ com ressalva |
| Proteção contra roubo e furto qualificado | Benefícios | Briefing | ✅ com ressalva |
| Danos a terceiros até R$ 70 mil | Benefícios | Briefing | ✅ ⚠️ confirmar se o limite vale para todos os planos que o incluem |
| Fenômenos da natureza e incêndio | Benefícios | Briefing | ✅ sem exemplos de eventos (evita prometer cobertura específica) |
| Carro reserva por até 10 dias | Hero, benefícios | Briefing | ✅ com ressalva |

Ressalva visível em todos os pontos: "sujeitos às regras, limites e condições do plano contratado; nem todo benefício está presente em todos os planos" (bloco destacado em Benefícios, nota sob os números do hero, FAQ e rodapé).

## Afirmações evitadas (⛔)

- Preços, mensalidades, "cabe no bolso", cálculo de valor.
- CNPJ, razão social, endereço físico, SUSEP ou qualquer registro.
- "Empresa legalizada", "consultor autorizado", certificações, vínculo regulatório (o site atual usa os dois primeiros; não há documento que comprove, então ficaram de fora).
- Avaliações, depoimentos, número de clientes, anos de experiência, nota.
- Tabela de coberturas por plano.
- Aprovação imediata ou garantida.
- A palavra "seguro" como sinônimo: só aparece em "proteção veicular não é seguro" / "não é a mesma coisa que seguro". Um teste E2E varre o texto da home e das páginas legais para garantir isso.
- schema.org (não há dados verificáveis para LocalBusiness/Organization).
- Biografia ou foto do consultor.

## Textos novos (✍️)

Títulos, chamadas, os quatro passos de "Como funciona", as oito perguntas do FAQ e as descrições curtas dos planos foram escritos para esta proposta e não trazem fatos novos além dos listados acima. Revisar com o cliente:

- ⚠️ "Do primeiro contato à explicação do plano, quem responde é ele" (pressupõe atendimento pessoal pelo próprio Thiago).
- ⚠️ "A adesão passa pela análise e pelas regras da Gol Plus" (pressupõe existência de análise).
- ⚠️ FAQ "Quais veículos": menciona utilitários "mediante verificação". Confirmar se frotas/utilitários são atendidos.

## Pendências de identidade visual

- Wordmark provisório ("Thiago Azevedo / Consultor Gol Plus" com escudo abstrato) criado para a proposta. Não imita o logotipo da Gol Plus. Substituir pelo logo autorizado.
- Monograma "TA" no lugar da foto.
- Carro 3D genérico, sem marca de montadora.
