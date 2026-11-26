'use server';

import { revalidatePath } from 'next/cache';
import { getContext } from '@/lib/empresa';
import { hojeISO, numero, somarMeses, texto } from '@/lib/format';

type Tabela = 'contas_receber' | 'contas_pagar';
const tabela = (fd: FormData): Tabela => {
  const t = String(fd.get('tabela'));
  if (t !== 'contas_receber' && t !== 'contas_pagar') throw new Error('Tabela inválida');
  return t;
};
const rota = (t: Tabela) => (t === 'contas_receber' ? '/receber' : '/pagar');

export async function criarConta(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const t = tabela(formData);
  const parcelas = Math.max(1, Math.min(48, Number(formData.get('parcelas') || 1)));
  const vencimento = String(formData.get('vencimento'));
  const valor = numero(formData.get('valor'));
  const descricao = texto(formData.get('descricao'))!;
  const recorrencia = formData.get('recorrencia') === 'mensal' && parcelas === 1 ? 'mensal' : null;

  const base: Record<string, unknown> = {
    empresa_id: empresa.id,
    categoria_id: texto(formData.get('categoria_id')),
    recorrencia,
  };
  if (t === 'contas_receber') {
    base.cliente_id = texto(formData.get('cliente_id'));
  } else {
    base.fornecedor_id = texto(formData.get('fornecedor_id'));
    base.despesa_pessoal = formData.get('despesa_pessoal') === 'on';
  }

  // Parcelamento: divide o valor e ajusta os centavos na última parcela
  const valorParcela = Math.floor((valor / parcelas) * 100) / 100;
  const linhas = Array.from({ length: parcelas }, (_, i) => ({
    ...base,
    descricao: parcelas > 1 ? `${descricao} (${i + 1}/${parcelas})` : descricao,
    vencimento: somarMeses(vencimento, i),
    valor: i === parcelas - 1 ? Number((valor - valorParcela * (parcelas - 1)).toFixed(2)) : valorParcela,
  }));

  const { error } = await supabase.from(t).insert(linhas);
  if (error) throw new Error(error.message);
  revalidatePath(rota(t));
}

export async function marcarPago(formData: FormData) {
  const { supabase } = await getContext();
  const t = tabela(formData);
  const id = String(formData.get('id'));

  const { data: conta, error: e1 } = await supabase.from(t).select('*').eq('id', id).single();
  if (e1) throw new Error(e1.message);

  const update: Record<string, unknown> = { pago_em: hojeISO(), valor_pago: conta.valor };
  if (t === 'contas_receber') update.forma_pagamento = texto(formData.get('forma_pagamento')) ?? 'pix';
  const { error } = await supabase.from(t).update(update).eq('id', id);
  if (error) throw new Error(error.message);

  // Recorrência mensal: gera o lançamento do próximo mês
  if (conta.recorrencia === 'mensal') {
    const { id: _id, created_at, pago_em, valor_pago, forma_pagamento, nota_fiscal_id, ...resto } = conta;
    await supabase.from(t).insert({ ...resto, vencimento: somarMeses(conta.vencimento, 1) });
  }
  revalidatePath(rota(t));
  revalidatePath('/');
}

export async function estornar(formData: FormData) {
  const { supabase } = await getContext();
  const t = tabela(formData);
  const { error } = await supabase.from(t).update({ pago_em: null, valor_pago: null }).eq('id', String(formData.get('id')));
  if (error) throw new Error(error.message);
  revalidatePath(rota(t));
  revalidatePath('/');
}

export async function excluirConta(formData: FormData) {
  const { supabase } = await getContext();
  const t = tabela(formData);
  const { error } = await supabase.from(t).delete().eq('id', String(formData.get('id')));
  if (error) throw new Error(error.message);
  revalidatePath(rota(t));
}

export async function criarFornecedor(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const { error } = await supabase.from('fornecedores').insert({
    empresa_id: empresa.id,
    nome: texto(formData.get('nome'))!,
    documento: texto(formData.get('documento')),
  });
  if (error) throw new Error(error.message);
  revalidatePath('/pagar');
}
