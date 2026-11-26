'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function solicitarRecuperacao(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim();
  if (email) {
    const supabase = await createClient();
    // O resultado é ignorado de propósito: a resposta é a mesma exista ou não a conta,
    // para não revelar quais e-mails estão cadastrados.
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.APP_URL ?? ''}/auth/callback?next=/redefinir-senha`,
    });
  }
  redirect(
    `/esqueci-senha?msg=${encodeURIComponent('Se o e-mail estiver cadastrado, enviamos um link para redefinir a senha.')}`,
  );
}
