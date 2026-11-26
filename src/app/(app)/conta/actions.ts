'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { validarNovaSenha } from '@/lib/senha';

export async function trocarSenha(formData: FormData) {
  const atual = String(formData.get('atual') ?? '');
  const nova = String(formData.get('nova') ?? '');
  const voltar = (k: 'erro' | 'msg', t: string) => redirect(`/conta?${k}=${encodeURIComponent(t)}`);

  const invalida = validarNovaSenha(nova, String(formData.get('confirmacao') ?? ''));
  if (invalida) voltar('erro', invalida);
  if (nova === atual) voltar('erro', 'A nova senha precisa ser diferente da atual.');

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) redirect('/login');

  // Confirma a senha atual antes de trocar (protege contra sessão deixada aberta)
  const { error: errAtual } = await supabase.auth.signInWithPassword({ email: user.email, password: atual });
  if (errAtual) voltar('erro', 'A senha atual está incorreta.');

  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) voltar('erro', error.message);
  voltar('msg', 'Senha alterada com sucesso.');
}
