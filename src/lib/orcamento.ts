export type StatusOrcamento = 'rascunho' | 'enviado' | 'aprovado' | 'recusado' | 'convertido';

export type ItemOrcamento = { id?: string; descricao?: string; quantidade: number | string; valor_unitario: number | string };

/** Total em centavos. Aritmética inteira, igual ao round(quantidade * valor, 2) do banco. */
export function totalCentavos(itens: ItemOrcamento[], desconto: number | string = 0) {
  const soma = itens.reduce((s, i) => {
    const milesimos = Math.round(Number(i.quantidade) * 1000);
    const centavos = Math.round(Number(i.valor_unitario) * 100);
    return s + Math.floor((milesimos * centavos + 500) / 1000);
  }, 0);
  return soma - Math.round(Number(desconto) * 100);
}

export const total = (itens: ItemOrcamento[], desconto: number | string = 0) => totalCentavos(itens, desconto) / 100;

export const valorItem = (i: ItemOrcamento) => totalCentavos([i]) / 100;

/** Transições permitidas pelo usuário. 'convertido' só acontece pela conversão. */
export const TRANSICOES: Record<StatusOrcamento, StatusOrcamento[]> = {
  rascunho: ['enviado', 'aprovado', 'recusado'],
  enviado: ['aprovado', 'recusado', 'rascunho'],
  aprovado: ['enviado'],
  recusado: ['rascunho'],
  convertido: [],
};

export const editavel = (s: StatusOrcamento) => s === 'rascunho' || s === 'enviado';

export const ROTULO: Record<StatusOrcamento, { texto: string; classe: string }> = {
  rascunho: { texto: 'Rascunho', classe: 'alerta' },
  enviado: { texto: 'Enviado', classe: 'alerta' },
  aprovado: { texto: 'Aprovado', classe: 'ok' },
  recusado: { texto: 'Recusado', classe: 'erro' },
  convertido: { texto: 'Convertido em venda', classe: 'ok' },
};
