const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const moeda = (v: number | string | null | undefined) => brl.format(Number(v ?? 0));

export const data = (iso: string | null | undefined) =>
  iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR') : '—';

export const hojeISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

export const somenteDigitos = (v: FormDataEntryValue | null) => String(v ?? '').replace(/\D/g, '') || null;

export const texto = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim();
  return s.length ? s : null;
};

export const numero = (v: FormDataEntryValue | null) => {
  const s = String(v ?? '').trim().replace(/\./g, '').replace(',', '.');
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

export function somarMeses(iso: string, meses: number) {
  const [a, m, d] = iso.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimoDia = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimoDia));
  return alvo.toISOString().slice(0, 10);
}

export function situacao(c: { pago_em: string | null; vencimento: string }) {
  if (c.pago_em) return { rotulo: 'Pago', classe: 'ok' };
  if (c.vencimento < hojeISO()) return { rotulo: 'Vencido', classe: 'erro' };
  return { rotulo: 'Em aberto', classe: 'alerta' };
}
