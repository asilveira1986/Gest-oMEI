'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/empresa';
import { hojeISO, numero, texto } from '@/lib/format';
import { TRANSICOES, editavel, type StatusOrcamento } from '@/lib/orcamento';

const LINHAS = 5;
const falha = (rota: string, msg: string): never => redirect(`${rota}?erro=${encodeURIComponent(msg)}`);

function lerItem(fd: FormData, sufixo: string) {
  const descricao = texto(fd.get(`descricao${sufixo}`));
  if (!descricao) return null;
  const quantidade = numero(fd.get(`quantidade${sufixo}`)) || 1;
  const valor = numero(fd.get(`valor${sufixo}`));
  return { descricao, quantidade, valor_unitario: valor };
}

function validarItem(i: { quantidade: number; valor_unitario: number }) {
  if (!(i.quantidade > 0)) return 'A quantidade precisa ser maior que zero.';
  if (!(i.valor_unitario >= 0)) return 'O valor do item não pode ser negativo.';
  return null;
}

export async function criarOrcamento(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const titulo = texto(formData.get('titulo'));
  const clienteId = texto(formData.get('cliente_id'));
  if (!titulo) return falha('/orcamentos', 'Informe o título do orçamento.');
  if (!clienteId) return falha('/orcamentos', 'Selecione o cliente.');

  const itens = Array.from({ length: LINHAS }, (_, n) => lerItem(formData, `_${n + 1}`)).filter((i) => i !== null);
  if (!itens.length) return falha('/orcamentos', 'Adicione pelo menos um item.');
  for (const i of itens) {
    const e = validarItem(i);
    if (e) return falha('/orcamentos', e);
  }

  const { data: orc, error } = await supabase.from('orcamentos').insert({
    empresa_id: empresa.id,
    cliente_id: clienteId,
    titulo,
    observacoes: texto(formData.get('observacoes')),
    validade: texto(formData.get('validade')),
    desconto: numero(formData.get('desconto')),
    codigo_servico: texto(formData.get('codigo_servico')),
  }).select('id').single();
  if (error) return falha('/orcamentos', error.message);

  const { error: eItens } = await supabase.from('orcamento_itens')
    .insert(itens.map((i) => ({ ...i, orcamento_id: orc.id, empresa_id: empresa.id })));
  if (eItens) {
    await supabase.from('orcamentos').delete().eq('id', orc.id); // não deixa orçamento sem itens
    return falha('/orcamentos', eItens.message);
  }
  revalidatePath('/orcamentos');
  redirect(`/orcamentos/${orc.id}`);
}

async function carregar(id: string) {
  const { supabase, empresa } = await getContext();
  const { data: orc } = await supabase.from('orcamentos').select('id, status').eq('id', id).single();
  if (!orc) return falha('/orcamentos', 'Orçamento não encontrado.');
  return { supabase, empresa, orc: orc as { id: string; status: StatusOrcamento } };
}

export async function adicionarItem(formData: FormData) {
  const id = String(formData.get('id'));
  const rota = `/orcamentos/${id}`;
  const { supabase, empresa, orc } = await carregar(id);
  if (!editavel(orc.status)) return falha(rota, 'Este orçamento não pode mais ser editado.');

  const item = lerItem(formData, '');
  if (!item) return falha(rota, 'Informe a descrição do item.');
  const e = validarItem(item);
  if (e) return falha(rota, e);

  const { error } = await supabase.from('orcamento_itens').insert({ ...item, orcamento_id: id, empresa_id: empresa.id });
  if (error) return falha(rota, error.message);
  revalidatePath(rota);
}

export async function removerItem(formData: FormData) {
  const id = String(formData.get('id'));
  const rota = `/orcamentos/${id}`;
  const { supabase, orc } = await carregar(id);
  if (!editavel(orc.status)) return falha(rota, 'Este orçamento não pode mais ser editado.');
  await supabase.from('orcamento_itens').delete().eq('id', String(formData.get('item_id'))).eq('orcamento_id', id);
  revalidatePath(rota);
}

export async function atualizarDesconto(formData: FormData) {
  const id = String(formData.get('id'));
  const rota = `/orcamentos/${id}`;
  const { supabase, orc } = await carregar(id);
  if (!editavel(orc.status)) return falha(rota, 'Este orçamento não pode mais ser editado.');
  const desconto = numero(formData.get('desconto'));
  if (desconto < 0) return falha(rota, 'O desconto não pode ser negativo.');
  await supabase.from('orcamentos').update({ desconto }).eq('id', id);
  revalidatePath(rota);
}

export async function mudarStatus(formData: FormData) {
  const id = String(formData.get('id'));
  const para = String(formData.get('para')) as StatusOrcamento;
  const rota = `/orcamentos/${id}`;
  const { supabase, orc } = await carregar(id);
  if (!TRANSICOES[orc.status].includes(para)) return falha(rota, 'Essa mudança de status não é permitida.');
  // Só muda se o status ainda for o que a tela mostrava (evita corrida entre abas)
  await supabase.from('orcamentos').update({ status: para }).eq('id', id).eq('status', orc.status);
  revalidatePath(rota);
  revalidatePath('/orcamentos');
}

export async function converterOrcamento(formData: FormData) {
  const id = String(formData.get('id'));
  const rota = `/orcamentos/${id}`;
  const { supabase } = await carregar(id);

  const vencimento = texto(formData.get('vencimento'));
  if (!vencimento) return falha(rota, 'Informe o primeiro vencimento.');
  if (vencimento < hojeISO()) return falha(rota, 'O vencimento não pode estar no passado.');

  const { error } = await supabase.rpc('converter_orcamento', {
    p_orcamento: id,
    p_vencimento: vencimento,
    p_parcelas: Math.max(1, Math.min(48, Number(formData.get('parcelas') || 1))),
    p_preparar_nota: formData.get('preparar_nota') === 'on',
  });
  if (error) return falha(rota, error.message);
  revalidatePath(rota);
  revalidatePath('/orcamentos');
  revalidatePath('/receber');
  revalidatePath('/notas');
  redirect(`${rota}?msg=${encodeURIComponent('Orçamento convertido em venda.')}`);
}

export async function excluirOrcamento(formData: FormData) {
  const id = String(formData.get('id'));
  const { supabase, orc } = await carregar(id);
  if (orc.status === 'convertido') return falha(`/orcamentos/${id}`, 'Um orçamento já convertido em venda não pode ser excluído.');
  await supabase.from('orcamentos').delete().eq('id', id);
  revalidatePath('/orcamentos');
  redirect('/orcamentos');
}
