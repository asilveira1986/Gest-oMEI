'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getContext } from '@/lib/empresa';
import { numero, somenteDigitos, texto } from '@/lib/format';

const volta = (k: 'erro' | 'msg', t: string): never => redirect(`/servicos?${k}=${encodeURIComponent(t)}`);

export async function salvarServico(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const id = texto(formData.get('id'));
  const nome = texto(formData.get('nome'));
  if (!nome) return volta('erro', 'Informe o nome do serviço.');

  const bruto = texto(formData.get('valor_padrao'));
  const valor = bruto == null ? null : numero(bruto);
  if (valor != null && (!(valor >= 0) || (valor === 0 && !/^[0,.\s]+$/.test(bruto!)))) {
    return volta('erro', 'O valor padrão precisa ser um número maior ou igual a zero.');
  }

  const codigo = somenteDigitos(formData.get('codigo_servico'));
  if (codigo && codigo.length !== 6) {
    return volta('erro', 'O código de tributação nacional tem 6 dígitos (ex.: 010701).');
  }

  const registro = { nome, descricao: texto(formData.get('descricao')), valor_padrao: valor, codigo_servico: codigo };
  const { error } = id
    ? await supabase.from('servicos').update(registro).eq('id', id).eq('empresa_id', empresa.id)
    : await supabase.from('servicos').insert({ ...registro, empresa_id: empresa.id });
  if (error) return volta('erro', error.code === '23505' ? 'Já existe um serviço com esse nome.' : error.message);

  revalidatePath('/servicos');
  return volta('msg', id ? 'Serviço atualizado.' : 'Serviço cadastrado.');
}

export async function alternarServico(formData: FormData) {
  const { supabase, empresa } = await getContext();
  const ativo = formData.get('ativo') === 'true';
  await supabase.from('servicos').update({ ativo }).eq('id', String(formData.get('id'))).eq('empresa_id', empresa.id);
  revalidatePath('/servicos');
}

export async function excluirServico(formData: FormData) {
  const { supabase, empresa } = await getContext();
  // Seguro: orçamentos e notas guardam uma cópia dos dados, não um vínculo com o serviço
  const { error } = await supabase.from('servicos').delete().eq('id', String(formData.get('id'))).eq('empresa_id', empresa.id);
  if (error) return volta('erro', error.message);
  revalidatePath('/servicos');
  return volta('msg', 'Serviço excluído.');
}
