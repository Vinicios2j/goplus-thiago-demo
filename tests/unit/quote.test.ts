import { describe, expect, it } from 'vitest';
import { validateQuote, normalize } from '../../src/quote/validate';
import { buildMessage, buildWhatsAppUrl } from '../../src/quote/message';

const ok = { nome: 'Maria José', veiculo: 'carro', modelo: 'Onix 2020', plano: '' };

describe('validateQuote', () => {
  it('aceita dados válidos e normaliza espaços', () => {
    const r = validateQuote({ ...ok, nome: '  Maria   José  ' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.nome).toBe('Maria José');
  });
  it('exige nome, veículo e modelo', () => {
    const r = validateQuote({ nome: '', veiculo: '', modelo: '', plano: '' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(['modelo', 'nome', 'veiculo']);
  });
  it('rejeita caracteres de controle e invisíveis', () => {
    for (const bad of ['Ana\u0000', 'Ana\nSilva', 'An‮a', 'Ana​', 'Ana\u0085']) {
      const r = validateQuote({ ...ok, nome: bad });
      expect(r.ok, JSON.stringify(bad)).toBe(false);
    }
    expect(validateQuote({ ...ok, modelo: 'Onix\t2020' }).ok).toBe(false);
  });
  it('aplica limites de tamanho', () => {
    expect(validateQuote({ ...ok, nome: 'A' }).ok).toBe(false);
    expect(validateQuote({ ...ok, nome: 'A'.repeat(61) }).ok).toBe(false);
    expect(validateQuote({ ...ok, nome: 'A'.repeat(60) }).ok).toBe(true);
    expect(validateQuote({ ...ok, modelo: 'x'.repeat(61) }).ok).toBe(false);
  });
  it('rejeita HTML/símbolos no nome e valores fora da lista', () => {
    expect(validateQuote({ ...ok, nome: '<script>alert(1)</script>' }).ok).toBe(false);
    expect(validateQuote({ ...ok, modelo: '<img src=x>' }).ok).toBe(false);
    expect(validateQuote({ ...ok, veiculo: 'aviao' }).ok).toBe(false);
    expect(validateQuote({ ...ok, veiculo: 'toString' }).ok).toBe(false);
    expect(validateQuote({ ...ok, plano: 'Ouro' }).ok).toBe(false);
  });
  it('aceita nomes com acentos, apóstrofo e hífen', () => {
    expect(validateQuote({ ...ok, nome: "João D'Ávila-Souza" }).ok).toBe(true);
  });
  it('normalize junta espaços', () => expect(normalize('  a   b ')).toBe('a b'));
});

describe('mensagem e link', () => {
  it('monta a mensagem com todos os campos', () => {
    const msg = buildMessage({ nome: 'Ana', veiculo: 'moto', modelo: 'CG 160 2022', plano: 'Pop' }, 'Thiago');
    expect(msg).toContain('Olá, Thiago!');
    expect(msg).toContain('Veículo: Moto');
    expect(msg).toContain('Modelo e ano: CG 160 2022');
    expect(msg).toContain('Plano de interesse: Pop');
    expect(buildMessage({ nome: 'Ana', veiculo: 'frota', modelo: '3 Fiorino', plano: '' }, 'Thiago')).toContain('Ainda não sei');
  });
  it('codifica com encodeURIComponent para wa.me', () => {
    const url = buildWhatsAppUrl('5511988819512', 'Olá & até já\nNome: Ana');
    expect(url).toBe('https://wa.me/5511988819512?text=' + encodeURIComponent('Olá & até já\nNome: Ana'));
    expect(url).not.toContain(' ');
    expect(url).toContain('%0A');
  });
  it('recusa número inválido', () => {
    expect(() => buildWhatsAppUrl('+55 11 9888', 'x')).toThrow();
  });
});
