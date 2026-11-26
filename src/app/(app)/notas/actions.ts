'use server';

import { revalidatePath } from 'next/cache';
import { getContext } from '@/lib/empresa';
import { numero, texto } from '@/lib/format';
import { cancelarNfse, consultarNfse, emitirNfse, montarPayload, type RespostaNfse } from '@/lib/nfse/focus';
import type { Cliente } from '@/lib/types';

function camposResposta(r: RespostaNfse) {
  return {
    status: r.status,
    numero: r.numero ?? null,
    chave_acesso: r.chave ?? null,
    url_pdf: r.urlPdf ?? null,
    url_xml: r.urlXml ?? null,
    mensagem_erro: r.status === 'erro' ? r.mensagem ?? 'Erro na emissão' : null,
    resposta_provedor: r.bruto as object,
    ...(r.status === 'autorizada' ? { emitida_em: new Date().toISOString() } : {}),
  };
}

export async function emitirNota(formData: FormData) {
  const { supabase, empresa } = await getContext();

  if (!empresa.cnpj || !empresa.codigo_municipio) {
    throw new Error('Cadastre o CNPJ e o código IBGE do município da empresa antes de emitir notas.');
  }

  const clienteId = texto(formData.get('cliente_id'));
  const contaId = texto(formData.get('conta_receber_id'));
  const descricao = texto(formData.get('descricao'))!;
  const valor = numero(formData.get('valor'));
  const codigoServico = texto(formData.get('codigo_servico'));

  let cliente: Cliente | null = null;
  if (clienteId) {
    const { data } = await supabase.from('clientes').select('*').eq('id', clienteId).single();
    cliente = data as Cliente;
  }

  const referencia = `mei-${empresa.id.slice(0, 8)}-${Date.now()}`;
  const { data: nota, error } = await supabase
    .from('notas_fiscais')
    .insert({
      empresa_id: empresa.id,
      cliente_id: clienteId,
      referencia,
      descricao_servico: descricao,
      codigo_servico: codigoServico,
      valor,
      status: 'processando',
    })
    .select('id')
    .single();
  if (error) throw new Error(error.message);

  if (contaId) {
    await supabase.from('contas_receber').update({ nota_fiscal_id: nota.id }).eq('id', contaId);
  }

  let resposta: RespostaNfse;
  try {
    resposta = await emitirNfse(referencia, montarPayload(empresa, cliente, { descricao, valor, codigoServico }));
  } catch (e) {
    resposta = { status: 'erro', mensagem: (e as Error).message, bruto: null };
  }

  await supabase.from('notas_fiscais').update(camposResposta(resposta)).eq('id', nota.id);
  revalidatePath('/notas');
}

export async function atualizarStatus(formData: FormData) {
  const { supabase } = await getContext();
  const id = String(formData.get('id'));
  const { data: nota } = await supabase.from('notas_fiscais').select('referencia').eq('id', id).single();
  if (!nota) throw new Error('Nota não encontrada');
  const r = await consultarNfse(nota.referencia);
  await supabase.from('notas_fiscais').update(camposResposta(r)).eq('id', id);
  revalidatePath('/notas');
}

export async function cancelarNota(formData: FormData) {
  const { supabase } = await getContext();
  const id = String(formData.get('id'));
  const justificativa = texto(formData.get('justificativa')) ?? 'Emitida por engano';
  const { data: nota } = await supabase.from('notas_fiscais').select('referencia').eq('id', id).single();
  if (!nota) throw new Error('Nota não encontrada');
  const r = await cancelarNfse(nota.referencia, justificativa);
  if (r.status === 'cancelada') {
    await supabase.from('notas_fiscais').update({ status: 'cancelada', resposta_provedor: r.bruto as object }).eq('id', id);
    await supabase.from('contas_receber').update({ nota_fiscal_id: null }).eq('nota_fiscal_id', id);
  } else {
    throw new Error(r.mensagem ?? 'Não foi possível cancelar a nota.');
  }
  revalidatePath('/notas');
}
