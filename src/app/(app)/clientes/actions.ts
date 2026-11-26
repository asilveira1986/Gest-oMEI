'use server';

import { revalidatePath } from 'next/cache';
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
