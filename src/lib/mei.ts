import { hojeISO } from './format';

export type Obrigacao = { titulo: string; vencimento: string; descricao: string };

/** Próximas obrigações fiscais do MEI (DAS mensal, relatório mensal, DASN-SIMEI anual). */
export function agendaFiscal(qtd = 4): Obrigacao[] {
  const hoje = hojeISO();
  const [ano, mes] = hoje.split('-').map(Number);
  const itens: Obrigacao[] = [];

  for (let i = 0; i < 3; i++) {
    const d = new Date(Date.UTC(ano, mes - 1 + i, 20));
    const venc = d.toISOString().slice(0, 10);
    const ref = new Date(Date.UTC(ano, mes - 2 + i, 1)).toLocaleDateString('pt-BR', {
      month: 'long', year: 'numeric', timeZone: 'UTC',
    });
    if (venc >= hoje) {
      itens.push({ titulo: 'DAS-MEI', vencimento: venc, descricao: `Guia referente a ${ref}` });
      itens.push({ titulo: 'Relatório mensal de receitas', vencimento: venc, descricao: `Receitas de ${ref}` });
    }
  }

  let anoDasn = ano;
  if (`${ano}-05-31` < hoje) anoDasn = ano + 1;
  itens.push({
    titulo: 'DASN-SIMEI',
    vencimento: `${anoDasn}-05-31`,
    descricao: `Declaração anual do faturamento de ${anoDasn - 1}`,
  });

  return itens.sort((a, b) => a.vencimento.localeCompare(b.vencimento)).slice(0, qtd);
}
