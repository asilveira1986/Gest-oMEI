'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Icone, Logo } from './Icones';

/** Moldura do app: menu lateral fixo no desktop e gaveta com botão no celular. */
export function AppShell({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const path = usePathname();
  useEffect(() => setAberto(false), [path]); // fecha a gaveta ao navegar

  return (
    <div className={`shell${aberto ? ' menu-aberto' : ''}`}>
      <header className="topbar no-print">
        <button type="button" className="icone-botao" onClick={() => setAberto((v) => !v)} aria-label={aberto ? 'Fechar menu' : 'Abrir menu'} aria-expanded={aberto}>
          <Icone nome={aberto ? 'fechar' : 'menu'} tamanho={22} />
        </button>
        <Logo tamanho={28} /><strong>Gestão MEI</strong>
      </header>
      {menu}
      <div className="sombra no-print" onClick={() => setAberto(false)} />
      <main className="conteudo">{children}</main>
    </div>
  );
}
