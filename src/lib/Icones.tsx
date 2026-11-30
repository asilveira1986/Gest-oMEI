import { useId, type ReactNode } from 'react';

export type NomeIcone =
  | 'painel' | 'clientes' | 'orcamentos' | 'notas' | 'receber' | 'pagar' | 'conta'
  | 'servicos' | 'sol' | 'lua' | 'sair' | 'menu' | 'fechar' | 'carteira' | 'relogio';

const D: Record<NomeIcone, ReactNode> = {
  painel: <><rect x="3" y="3" width="7" height="9" rx="1" /><rect x="14" y="3" width="7" height="5" rx="1" /><rect x="14" y="12" width="7" height="9" rx="1" /><rect x="3" y="16" width="7" height="5" rx="1" /></>,
  clientes: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  orcamentos: <><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><path d="M14 2v6h6" /><path d="M16 13H8" /><path d="M16 17H8" /><path d="M10 9H8" /></>,
  notas: <><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" /><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" /><path d="M12 17.5v-11" /></>,
  receber: <><circle cx="12" cy="12" r="10" /><path d="m16 8-8 8" /><path d="M16 16H8V8" /></>,
  pagar: <><circle cx="12" cy="12" r="10" /><path d="m8 16 8-8" /><path d="M8 8h8v8" /></>,
  conta: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="10" r="3" /><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662" /></>,
  servicos: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
  sol: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></>,
  lua: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />,
  sair: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></>,
  menu: <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></>,
  fechar: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  carteira: <><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" /><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" /></>,
  relogio: <><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></>,
};

export function Icone({ nome, tamanho = 18 }: { nome: NomeIcone; tamanho?: number }) {
  return (
    <svg
      width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="icone"
    >
      {D[nome]}
    </svg>
  );
}

export function Logo({ tamanho = 36 }: { tamanho?: number }) {
  // id único: várias logos na página (uma pode estar oculta) quebrariam o gradiente se compartilhassem o id
  const gid = `logo-${useId().replace(/:/g, '')}`;
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6366f1" /><stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${gid})`} />
      <g fill="#fff">
        <rect x="14" y="34" width="9" height="16" rx="2.5" opacity=".75" />
        <rect x="27.5" y="24" width="9" height="26" rx="2.5" opacity=".9" />
        <rect x="41" y="13" width="9" height="37" rx="2.5" />
      </g>
    </svg>
  );
}

/** Logo + nome, usado no menu e nas telas de acesso. */
export function Marca({ tamanho = 36 }: { tamanho?: number }) {
  return (
    <div className="marca">
      <Logo tamanho={tamanho} />
      <span>Gestão <strong>MEI</strong></span>
    </div>
  );
}
