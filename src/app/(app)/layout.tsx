import { getContext } from '@/lib/empresa';
import { sair } from '@/app/login/actions';
import { AppShell } from '@/lib/AppShell';
import { Icone, Marca } from '@/lib/Icones';
import { NavLink } from '@/lib/NavLink';
import { TemaBotao } from '@/lib/TemaBotao';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { empresa } = await getContext();
  const inicial = empresa.nome.trim().charAt(0).toUpperCase() || 'M';

  const menu = (
    <aside className="sidebar no-print">
      <div className="sidebar-topo">
        <Marca />
        <div className="empresa-chip" title={empresa.nome}>
          <span className="avatar">{inicial}</span>
          <span className="empresa-nome">{empresa.nome}</span>
        </div>
      </div>

      <nav className="nav" aria-label="Menu principal">
        <div className="nav-grupo">
          <div className="nav-titulo">Visão geral</div>
          <NavLink href="/" icone="painel">Painel</NavLink>
        </div>
        <div className="nav-grupo">
          <div className="nav-titulo">Vendas</div>
          <NavLink href="/clientes" icone="clientes">Clientes</NavLink>
          <NavLink href="/servicos" icone="servicos">Serviços</NavLink>
          <NavLink href="/orcamentos" icone="orcamentos">Orçamentos</NavLink>
          <NavLink href="/notas" icone="notas">Notas fiscais</NavLink>
        </div>
        <div className="nav-grupo">
          <div className="nav-titulo">Financeiro</div>
          <NavLink href="/receber" icone="receber">Contas a receber</NavLink>
          <NavLink href="/pagar" icone="pagar">Contas a pagar</NavLink>
        </div>
      </nav>

      <div className="sidebar-base">
        <NavLink href="/conta" icone="conta">Minha conta</NavLink>
        <TemaBotao comRotulo />
        <form action={sair}>
          <button className="sair"><Icone nome="sair" /> Sair</button>
        </form>
      </div>
    </aside>
  );

  return <AppShell menu={menu}>{children}</AppShell>;
}
