import { hojeISO, somarMeses } from './format';

/** Período (mês) e situação vindos da URL: ?mes=2026-11&sit=aberto */
export function periodo(mes?: string) {
  const m = mes && /^\d{4}-\d{2}$/.test(mes) ? mes : hojeISO().slice(0, 7);
  const inicio = `${m}-01`;
  return { mes: m, inicio, fim: somarMeses(inicio, 1), anterior: somarMeses(inicio, -1).slice(0, 7), proximo: somarMeses(inicio, 1).slice(0, 7) };
}
