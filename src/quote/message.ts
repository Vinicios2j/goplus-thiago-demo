import { VEHICLES, type QuoteData } from './validate';

export function buildMessage(data: QuoteData, consultant: string): string {
  return [
    `Olá, ${consultant}! Vim pelo site e quero uma cotação de proteção veicular.`,
    '',
    `Nome: ${data.nome}`,
    `Veículo: ${VEHICLES[data.veiculo]}`,
    `Modelo e ano: ${data.modelo}`,
    `Plano de interesse: ${data.plano || 'Ainda não sei'}`,
  ].join('\n');
}

/** Link wa.me com texto codificado. Nunca envia nada: só abre a conversa com a mensagem preenchida. */
export function buildWhatsAppUrl(number: string, message: string): string {
  if (!/^\d{12,13}$/.test(number)) throw new Error('Número de WhatsApp inválido');
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}
