import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Empresa } from '@/lib/types';

/** Usuário logado + empresa ativa. Redireciona para login/onboarding se faltar algo. */
export async function getContext() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: membro } = await supabase
    .from('membros')
    .select('papel, empresa:empresas(*)')
    .eq('user_id', user.id)
    .order('created_at')
    .limit(1)
    .maybeSingle();

  const empresa = membro?.empresa as unknown as Empresa | null;
  if (!empresa) redirect('/onboarding');

  return { supabase, user, empresa, papel: membro!.papel as string };
}
