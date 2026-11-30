import Link from 'next/link';
import { getContext } from '@/lib/empresa';
import { data, hojeISO, moeda, somarMeses } from '@/lib/format';
import { Icone } from '@/lib/Icones';
import { agendaFiscal } from '@/lib/mei';

type Termometro = {
  ano: number;
  faturado: number;
  limite: number;
  limite_proporcional: number;
  limite_tolerancia: number;
  percentual: number | null;
};

export default async function Painel() {
  const { supabase, empresa } = await getContext();
  const hoje = hojeISO();
  const inicioMes = `${hoje.slice(0, 7)}-01`;
  const fimMes = somarMeses(inicioMes, 1);
  const em7dias = new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  const [term, receber, pagar, proxReceber, proxPagar, mensal] = await Promise.all([
    supabase.rpc('faturamento_mei', { p_empresa: empresa.id }).single<Termometro>(),
    supabase.from('contas_receber').select('valor, valor_pago, pago_em')
      .eq('empresa_id', empresa.id).gte('vencimento', inicioMes).lt('vencimento', fimMes),
    supabase.from('contas_pagar').select('valor, valor_pago, pago_em')
      .eq('empresa_id', empresa.id).gte('vencimento', inicioMes).lt('vencimento', fimMes),
    supabase.from('contas_receber').select('id, descricao, valor, vencimento, cliente:clientes(nome)')
      .eq('empresa_id', empresa.id).is('pago_em', null).lte('vencimento', em7dias).order('vencimento').limit(6),
    supabase.from('contas_pagar').select('id, descricao, valor, vencimento')
      .eq('empresa_id', empresa.id).is('pago_em', null).lte('vencimento', em7dias).order('vencimento').limit(6),
    supabase.rpc('receitas_mensais', { p_empresa: empresa.id }),
  ]);

  const t = term.data;
  const soma = (rows: any[] | null, pagos: boolean) =>
    (rows ?? []).filter((r) => Boolean(r.pago_em) === pagos)
      .reduce((s, r) => s + Number(pagos ? r.valor_pago ?? r.valor : r.valor), 0);

  const recebido = soma(receber.data, true);
  const aReceber = soma(receber.data, false);
  const pago = soma(pagar.data, true);
  const aPagar = soma(pagar.data, false);

  const pct = Number(t?.percentual ?? 0);
  const cor = pct >= 100 ? 'var(--erro)' : pct >= 80 ? 'var(--alerta)' : 'var(--ok)';
  const mesAtual = Number(hoje.slice(5, 7));
  const projecao = t ? (Number(t.faturado) / mesAtual) * 12 : 0;

  return (
    <div className="grid">
      <div>
        <h1 style={{ marginBottom: 0 }}>Painel</h1>
        <div className="muted">{empresa.nome}</div>
      </div>

      <div className="card">
        <h2>Limite do MEI em {t?.ano}</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '.5rem' }}>
          <strong style={{ fontSize: '1.4rem' }}>{moeda(t?.faturado)}</strong>
          <span className="muted">de {moeda(t?.limite_proporcional)} ({pct.toFixed(1)}%)</span>
        </div>
        <div className="barra"><div style={{ width: `${Math.min(pct, 100)}%`, background: cor }} /></div>
        <p className="muted">
          No ritmo atual, você fecha o ano com cerca de <strong>{moeda(projecao)}</strong>.
          {pct >= 100
            ? ` Limite ultrapassado: até ${moeda(t?.limite_tolerancia)} (20% acima) você segue MEI até dezembro pagando DAS complementar; acima disso, há desenquadramento. Procure seu contador.`
            : pct >= 80
              ? ' Atenção: você está perto do limite anual.'
              : ''}
        </p>
      </div>

      <div className="grid grid-4">
        <div className="card kpi"><div className="kpi-icone ok"><Icone nome="carteira" tamanho={22} /></div><div className="rotulo">Recebido no mês</div><div className="valor">{moeda(recebido)}</div></div>
        <div className="card kpi"><div className="kpi-icone"><Icone nome="receber" tamanho={22} /></div><div className="rotulo">A receber no mês</div><div className="valor">{moeda(aReceber)}</div></div>
        <div className="card kpi"><div className="kpi-icone alerta"><Icone nome="pagar" tamanho={22} /></div><div className="rotulo">Pago no mês</div><div className="valor">{moeda(pago)}</div></div>
        <div className="card kpi"><div className="kpi-icone erro"><Icone nome="relogio" tamanho={22} /></div><div className="rotulo">A pagar no mês</div><div className="valor">{moeda(aPagar)}</div></div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <h2>Vencendo nos próximos 7 dias</h2>
          <table>
            <tbody>
              {(proxReceber.data ?? []).map((c: any) => (
                <tr key={c.id}>
                  <td><span className="tag ok">Receber</span></td>
                  <td>{c.descricao}<div className="muted">{c.cliente?.nome}</div></td>
                  <td>{data(c.vencimento)}</td>
                  <td className="num">{moeda(c.valor)}</td>
                </tr>
              ))}
              {(proxPagar.data ?? []).map((c: any) => (
                <tr key={c.id}>
                  <td><span className="tag erro">Pagar</span></td>
                  <td>{c.descricao}</td>
                  <td>{data(c.vencimento)}</td>
                  <td className="num">{moeda(c.valor)}</td>
                </tr>
              ))}
              {!proxReceber.data?.length && !proxPagar.data?.length && (
                <tr><td className="muted">Nada vencendo. 🎉</td></tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="card">
          <h2>Agenda fiscal</h2>
          <table>
            <tbody>
              {agendaFiscal(5).map((o) => (
                <tr key={o.titulo + o.vencimento}>
                  <td><strong>{o.titulo}</strong><div className="muted">{o.descricao}</div></td>
                  <td className="num">{data(o.vencimento)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Relatório mensal de receitas brutas ({t?.ano})</h2>
        <table>
          <thead><tr><th>Mês</th><th className="num">Com nota</th><th className="num">Sem nota</th><th className="num">Total</th></tr></thead>
          <tbody>
            {(mensal.data ?? []).map((m: any) => (
              <tr key={m.mes}>
                <td>{new Date(2000, m.mes - 1).toLocaleDateString('pt-BR', { month: 'long' })}</td>
                <td className="num">{moeda(m.com_nota)}</td>
                <td className="num">{moeda(m.sem_nota)}</td>
                <td className="num"><strong>{moeda(m.total)}</strong></td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted" style={{ marginTop: '.75rem' }}>
          Para lançar receitas, use <Link href="/receber">Contas a receber</Link> e marque como pago.
        </p>
      </div>
    </div>
  );
}
