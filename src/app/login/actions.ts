'use server';

import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export async function entrar(formData: FormData) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get('email')),
    password: String(formData.get('senha')),
  });
  if (error) redirect(`/login?erro=${encodeURIComponent('E-mail ou senha inválidos')}`);
  redirect('/');
}

export async function cadastrar(formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: String(formData.get('email')),
    password: String(formData.get('senha')),
    options: { emailRedirectTo: `${process.env.APP_URL ?? ''}/auth/callback` },
  });
  if (error) redirect(`/login?erro=${encodeURIComponent(error.message)}`);
  if (!data.session) redirect(`/login?msg=${encodeURIComponent('Confira seu e-mail para confirmar o cadastro.')}`);
  redirect('/onboarding');
}

export async function sair() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/login');
}
