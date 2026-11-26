import { data, moeda, situacao } from '@/lib/format';
import { estornar, excluirConta, marcarPago } from '@/lib/financeiro-actions';

type Props = {
  tabela: 'contas_receber' | 'contas_pagar';
  contas: any[];
  colunaPessoa: { titulo: string; campo: 'cliente' | 'fornecedor' };
};

export function ListaContas({ tabela, contas, colunaPessoa }: Props) {
  const total = contas.reduce((s, c) => s + Number(c.valor), 0);
  return (
    <table>
      <thead>
        <tr>
          <th>Vencimento</th><th>Descrição</th><th>{colunaPessoa.titulo}</th>
          <th>Categoria</th><th>Situação</th><th className="num">Valor</th><th />
        </tr>
      </thead>
      <tbody>
        {contas.map((c) => {
          const s = situacao(c);
          return (
            <tr key={c.id}>
              <td>{data(c.vencimento)}</td>
              <td>
                {c.descricao}
                {c.recorrencia && <span className="muted"> · mensal</span>}
                {c.despesa_pessoal && <span className="tag alerta" style={{ marginLeft: 6 }}>Pessoal</span>}
              </td>
              <td>{c[colunaPessoa.campo]?.nome ?? '—'}</td>
              <td className="muted">{c.categoria?.nome ?? '—'}</td>
              <td>
                <span className={`tag ${s.classe}`}>{s.rotulo}</span>
                {c.pago_em && <div className="muted">{data(c.pago_em)}</div>}
              </td>
              <td className="num">{moeda(c.valor)}</td>
              <td className="num">
                <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                  {c.pago_em ? (
                    <form action={estornar}>
                      <input type="hidden" name="tabela" value={tabela} />
                      <input type="hidden" name="id" value={c.id} />
                      <button className="secundario pequeno">Estornar</button>
                    </form>
                  ) : (
                    <form action={marcarPago}>
                      <input type="hidden" name="tabela" value={tabela} />
                      <input type="hidden" name="id" value={c.id} />
                      <button className="pequeno">{tabela === 'contas_receber' ? 'Recebido' : 'Pago'}</button>
                    </form>
                  )}
                  <form action={excluirConta}>
                    <input type="hidden" name="tabela" value={tabela} />
                    <input type="hidden" name="id" value={c.id} />
                    <button className="secundario pequeno" title="Excluir">✕</button>
                  </form>
                </div>
              </td>
            </tr>
          );
        })}
        {!contas.length && <tr><td colSpan={7} className="muted">Nenhum lançamento no período.</td></tr>}
      </tbody>
      {contas.length > 0 && (
        <tfoot><tr><td colSpan={5}><strong>Total</strong></td><td className="num"><strong>{moeda(total)}</strong></td><td /></tr></tfoot>
      )}
    </table>
  );
}
