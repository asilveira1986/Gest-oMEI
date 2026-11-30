'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/empresa';
import { somenteDigitos, texto } from '@/lib/format';

export async function salvarCliente(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const doc = somenteDigitos(formData.get('documento'));
  const registro = {
    empresa_id: empresa.id,
    tipo_pessoa: doc && doc.length === 14 ? 'PJ' : 'PF',
    nome: texto(formData.get('nome'))!,
    documento: doc,
    email: texto(formData.get('email')),
    telefone: somenteDigitos(formData.get('telefone')),
    cep: somenteDigitos(formData.get('cep')),
    logradouro: texto(formData.get('logradouro')),
    numero: texto(formData.get('numero')),
    bairro: texto(formData.get('bairro')),
    uf: texto(formData.get('uf'))?.toUpperCase() ?? null,
    codigo_municipio: somenteDigitos(formData.get('codigo_municipio')),
  };
  const id = texto(formData.get('id'));
  const { error } = id
    ? await supabase.from('clientes').update(registro).eq('id', id)
    : await supabase.from('clientes').insert(registro);
  if (error) throw new Error(error.message);
  revalidatePath('/clientes');
}

export async function arquivarCliente(formData: FormData) {
  const { supabase } = await getContext();
  const { error } = await supabase.from('clientes').update({ ativo: false }).eq('id', String(formData.get('id')));
  if (error) throw new Error(error.message);
  revalidatePath('/clientes');
}

/**
 * Exclui o cliente apenas se não houver histórico. Com histórico, o banco só desvincularia
 * o nome de contas, notas e orçamentos (uma nota emitida perderia o tomador); nesse caso, arquive.
 */
export async function excluirCliente(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const id = String(formData.get('id'));
  const volta = (k: 'erro' | 'msg', t: string): never => redirect(`/clientes?${k}=${encodeURIComponent(t)}`);

  const { data: cliente } = await supabase.from('clientes').select('id, nome').eq('id', id).eq('empresa_id', empresa.id).maybeSingle();
  if (!cliente) return volta('erro', 'Cliente não encontrado.');

  const uso = await Promise.all(
    ['contas_receber', 'notas_fiscais', 'orcamentos'].map((t) =>
      supabase.from(t).select('id', { count: 'exact', head: true }).eq('cliente_id', id)),
  );
  if (uso.some((r) => r.error)) return volta('erro', 'Não foi possível verificar o histórico do cliente. Nada foi excluído.');
  if (uso.some((r) => (r.count ?? 0) > 0)) {
    return volta('erro', `${cliente.nome} tem contas, notas ou orçamentos e não pode ser excluído. Use "Arquivar" para tirá-lo da lista sem perder o histórico.`);
  }

  const { error } = await supabase.from('clientes').delete().eq('id', id);
  if (error) return volta('erro', error.message);
  revalidatePath('/clientes');
  return volta('msg', `${cliente.nome} foi excluído.`);
}

/** Exclusão de cliente com histórico: só o dono (conferido também no banco) e com confirmação digitada. */
export async function excluirClienteAdmin(formData: FormData) {
  const { supabase, papel } = await getContext();
  const id = String(formData.get('id'));
  const volta = (k: 'erro' | 'msg', t: string): never => redirect(`/clientes?${k}=${encodeURIComponent(t)}`);

  if (papel !== 'dono') return volta('erro', 'Apenas o administrador (dono) da empresa pode excluir um cliente com histórico.');
  if (String(formData.get('confirmacao') ?? '').trim().toUpperCase() !== 'EXCLUIR') {
    return volta('erro', 'Para excluir, digite EXCLUIR no campo de confirmação. Nada foi excluído.');
  }

  const { data, error } = await supabase.rpc('excluir_cliente_admin', {
    p_cliente: id,
    p_apagar_vinculos: formData.get('vinculos') === 'apagar',
  });
  if (error) return volta('erro', error.message);

  const r = data as Record<string, number | string>;
  const partes = [
    Number(r.contas_apagadas) && `${r.contas_apagadas} conta(s) a receber apagada(s)`,
    Number(r.orcamentos_apagados) && `${r.orcamentos_apagados} orçamento(s) apagado(s)`,
    Number(r.notas_apagadas) && `${r.notas_apagadas} nota(s) em rascunho apagada(s)`,
    Number(r.contas_mantidas) && `${r.contas_mantidas} conta(s) mantida(s) sem cliente`,
    Number(r.notas_mantidas) && `${r.notas_mantidas} nota(s) mantida(s) sem cliente`,
  ].filter(Boolean);
  revalidatePath('/clientes');
  revalidatePath('/receber');
  revalidatePath('/notas');
  revalidatePath('/orcamentos');
  return volta('msg', `${r.nome} foi excluído.${partes.length ? ` ${partes.join('; ')}.` : ''}`);
}
