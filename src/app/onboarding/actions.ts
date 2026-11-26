'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { texto } from '@/lib/format';

export async function criarEmpresa(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.rpc('criar_empresa', {
    p_nome: texto(formData.get('nome')),
    p_cnpj: texto(formData.get('cnpj')),
    p_atividade: texto(formData.get('atividade')) ?? 'servico',
    p_data_abertura: texto(formData.get('data_abertura')),
    p_codigo_municipio: texto(formData.get('codigo_municipio')),
  });
  if (error) redirect(`/onboarding?erro=${encodeURIComponent(error.message)}`);
  redirect('/');
}
