import { Marca } from '@/lib/Icones';
import { TemaBotao } from '@/lib/TemaBotao';
import { redefinirSenha } from './actions';
import { SENHA_MIN } from '@/lib/senha';

export default async function RedefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  return (
    <main className="centro">
      <div className="auth-tema no-print"><TemaBotao /></div>
      <div className="card pilha">
        <div className="auth-topo">
          <Marca tamanho={44} />
          <h1>Nova senha</h1>
          <p className="muted">Escolha uma senha com pelo menos {SENHA_MIN} caracteres.</p>
        </div>
        {erro && <div className="aviso">{erro}</div>}
        <form className="pilha" action={redefinirSenha}>
          <label>Nova senha<input name="nova" type="password" required minLength={SENHA_MIN} autoComplete="new-password" /></label>
          <label>Confirmar nova senha<input name="confirmacao" type="password" required minLength={SENHA_MIN} autoComplete="new-password" /></label>
          <button>Salvar nova senha</button>
        </form>
      </div>
    </main>
  );
}
