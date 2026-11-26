'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { validarNovaSenha } from '@/lib/senha';

export async function redefinirSenha(formData: FormData) {
  const nova = String(formData.get('nova') ?? '');
  const erro = validarNovaSenha(nova, String(formData.get('confirmacao') ?? ''));
  if (erro) redirect(`/redefinir-senha?erro=${encodeURIComponent(erro)}`);

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) redirect(`/redefinir-senha?erro=${encodeURIComponent(error.message)}`);

  await supabase.auth.signOut();
  redirect(`/login?msg=${encodeURIComponent('Senha alterada. Entre com a nova senha.')}`);
}
