export const VEHICLES = {
  carro: 'Carro',
  moto: 'Moto',
  aplicativo: 'Carro de aplicativo',
  frota: 'Frota ou utilitário',
} as const;
export type VehicleKey = keyof typeof VEHICLES;

export const PLANS = ['Plus', 'Confort', 'Pop', 'Roubo e Furto'] as const;
export type Plan = (typeof PLANS)[number];

export interface QuoteInput {
  nome: string;
  veiculo: string;
  modelo: string;
  plano: string;
}
export interface QuoteData {
  nome: string;
  veiculo: VehicleKey;
  modelo: string;
  plano: Plan | '';
}
export type FieldErrors = Partial<Record<keyof QuoteInput, string>>;

export const LIMITS = { nome: { min: 2, max: 60 }, modelo: { min: 2, max: 60 } } as const;

// Caracteres de controle (C0, DEL, C1) e caracteres invisíveis/bidirecionais usados para disfarçar texto.
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]/u;
const NAME_RE = /^[\p{L}\p{M}][\p{L}\p{M}' .-]*$/u;
const MODEL_RE = /^[\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N} .,'/()+&-]*$/u;

/** Tira espaços das pontas e junta espaços repetidos. Não altera caracteres de controle (são rejeitados). */
export function normalize(value: string): string {
  return value.replace(/ {2,}/g, ' ').trim();
}

function len(value: string): number {
  return [...value].length;
}

export function validateQuote(input: QuoteInput): { ok: true; data: QuoteData } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const nome = normalize(input.nome ?? '');
  const modelo = normalize(input.modelo ?? '');
  const veiculo = (input.veiculo ?? '').trim();
  const plano = (input.plano ?? '').trim();

  if (!nome) errors.nome = 'Informe o seu nome.';
  else if (CONTROL.test(nome)) errors.nome = 'O nome tem caracteres inválidos. Digite novamente, sem colar símbolos especiais.';
  else if (len(nome) < LIMITS.nome.min) errors.nome = `O nome precisa ter pelo menos ${LIMITS.nome.min} letras.`;
  else if (len(nome) > LIMITS.nome.max) errors.nome = `Use no máximo ${LIMITS.nome.max} caracteres no nome.`;
  else if (!NAME_RE.test(nome)) errors.nome = 'Use apenas letras, espaços, apóstrofo ou hífen no nome.';

  if (!veiculo) errors.veiculo = 'Escolha o tipo de veículo.';
  else if (!Object.hasOwn(VEHICLES, veiculo)) errors.veiculo = 'Escolha uma das opções da lista.';

  if (!modelo) errors.modelo = 'Informe o modelo e o ano do veículo.';
  else if (CONTROL.test(modelo)) errors.modelo = 'O modelo tem caracteres inválidos. Digite novamente, sem colar símbolos especiais.';
  else if (len(modelo) < LIMITS.modelo.min) errors.modelo = `Descreva o modelo com pelo menos ${LIMITS.modelo.min} caracteres.`;
  else if (len(modelo) > LIMITS.modelo.max) errors.modelo = `Use no máximo ${LIMITS.modelo.max} caracteres no modelo.`;
  else if (!MODEL_RE.test(modelo)) errors.modelo = 'Use letras, números e pontuação simples no modelo.';

  if (plano && !(PLANS as readonly string[]).includes(plano)) errors.plano = 'Escolha um plano da lista ou deixe "Ainda não sei".';

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, data: { nome, veiculo: veiculo as VehicleKey, modelo, plano: plano as Plan | '' } };
}
