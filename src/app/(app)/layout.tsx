import Link from 'next/link';
import { getContext } from '@/lib/empresa';
import { sair } from '@/app/login/actions';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { empresa } = await getContext();
  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="marca">Gestão MEI</div>
        <div className="empresa">{empresa.nome}</div>
        <Link href="/">Painel</Link>
        <Link href="/clientes">Clientes</Link>
        <Link href="/orcamentos">Orçamentos</Link>
        <Link href="/receber">Contas a receber</Link>
        <Link href="/pagar">Contas a pagar</Link>
        <Link href="/notas">Notas fiscais</Link>
        <Link href="/conta">Minha conta</Link>
        <form action={sair}><button className="pequeno">Sair</button></form>
      </aside>
      <main className="conteudo">{children}</main>
    </div>
  );
}
