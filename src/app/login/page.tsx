import Link from 'next/link';
import { Marca } from '@/lib/Icones';
import { TemaBotao } from '@/lib/TemaBotao';
import { cadastrar, entrar } from './actions';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string; msg?: string }>;
}) {
  const { erro, msg } = await searchParams;
  return (
    <main className="centro">
      <div className="auth-tema no-print"><TemaBotao /></div>
      <div className="card pilha">
        <div className="auth-topo">
          <Marca tamanho={44} />
          <p className="muted">Clientes, contas e notas fiscais em um só lugar.</p>
        </div>
        {erro && <div className="aviso">{erro}</div>}
        {msg && <div className="aviso" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</div>}
        <form className="pilha">
          <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
          <label>Senha<input name="senha" type="password" required minLength={6} autoComplete="current-password" /></label>
          <button formAction={entrar}>Entrar</button>
          <button formAction={cadastrar} className="secundario">Criar conta</button>
        </form>
        <div className="auth-links"><Link href="/esqueci-senha">Esqueci minha senha</Link></div>
      </div>
    </main>
  );
}
