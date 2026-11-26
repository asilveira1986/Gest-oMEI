import { getContext } from '@/lib/empresa';
import { SENHA_MIN } from '@/lib/senha';
import { trocarSenha } from './actions';

export default async function ContaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; msg?: string }>;
}) {
  const { erro, msg } = await searchParams;
  const { supabase } = await getContext();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <div className="grid">
      <h1>Minha conta</h1>
      <div className="card pilha" style={{ maxWidth: 480 }}>
        <p className="muted">Conectado como <strong>{user?.email}</strong></p>
        <h2>Trocar senha</h2>
        {erro && <div className="aviso">{erro}</div>}
        {msg && <div className="aviso" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</div>}
        <form className="pilha" action={trocarSenha}>
          <label>Senha atual<input name="atual" type="password" required autoComplete="current-password" /></label>
          <label>Nova senha<input name="nova" type="password" required minLength={SENHA_MIN} autoComplete="new-password" /></label>
          <label>Confirmar nova senha<input name="confirmacao" type="password" required minLength={SENHA_MIN} autoComplete="new-password" /></label>
          <button>Salvar nova senha</button>
        </form>
      </div>
    </div>
  );
}
