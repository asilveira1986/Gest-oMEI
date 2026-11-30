'use client';

import { Icone } from './Icones';

/**
 * Alterna entre tema claro e escuro. A escolha fica no navegador (localStorage); sem escolha,
 * vale a preferência do sistema. O script em layout.tsx aplica o tema antes da página aparecer.
 * Os dois ícones sempre existem no HTML e o CSS mostra o certo, para não haver divergência na hidratação.
 */
export function TemaBotao({ comRotulo = false }: { comRotulo?: boolean }) {
  function alternar() {
    const atual = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const novo = atual === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = novo;
    try { localStorage.setItem('tema', novo); } catch { /* modo privado: vale só nesta visita */ }
  }
  return (
    <button type="button" className="tema-botao" onClick={alternar} aria-label="Alternar tema claro e escuro" title="Alternar tema">
      <span className="so-escuro"><Icone nome="sol" /></span>
      <span className="so-claro"><Icone nome="lua" /></span>
      {comRotulo && (
        <>
          <span className="so-escuro">Tema claro</span>
          <span className="so-claro">Tema escuro</span>
        </>
      )}
    </button>
  );
}
