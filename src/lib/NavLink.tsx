'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icone, type NomeIcone } from './Icones';

export function NavLink({ href, icone, children }: { href: string; icone: NomeIcone; children: React.ReactNode }) {
  const path = usePathname();
  const ativo = href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`);
  return (
    <Link href={href} className="nav-link" aria-current={ativo ? 'page' : undefined}>
      <Icone nome={icone} />
      <span>{children}</span>
    </Link>
  );
}
