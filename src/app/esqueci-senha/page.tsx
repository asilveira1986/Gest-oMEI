import { Marca } from '@/lib/Icones';
import { TemaBotao } from '@/lib/TemaBotao';
import Link from 'next/link';
import { solicitarRecuperacao } from './actions';

export default async function EsqueciSenhaPage({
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
          <h1>Esqueci minha senha</h1>
          <p className="muted">Informe seu e-mail e enviaremos um link para criar uma nova senha.</p>
        </div>
        {erro && <div className="aviso">{erro}</div>}
        {msg && <div className="aviso" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</div>}
        <form className="pilha" action={solicitarRecuperacao}>
          <label>E-mail<input name="email" type="email" required autoComplete="email" /></label>
          <button>Enviar link</button>
        </form>
        <div className="auth-links"><Link href="/login">← Voltar ao login</Link></div>
      </div>
    </main>
  );
}
