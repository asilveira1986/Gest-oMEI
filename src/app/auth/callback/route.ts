import { NextResponse, type NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Só aceita caminhos internos (evita redirecionamento para outro site). */
function destinoSeguro(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

// Links de confirmação de e-mail e de recuperação de senha do Supabase caem aqui
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const next = destinoSeguro(request.nextUrl.searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }

  const aviso = 'Link inválido ou expirado. Solicite um novo.';
  const destino = next === '/redefinir-senha' ? '/esqueci-senha' : '/login';
  return NextResponse.redirect(new URL(`${destino}?erro=${encodeURIComponent(aviso)}`, request.url));
}
