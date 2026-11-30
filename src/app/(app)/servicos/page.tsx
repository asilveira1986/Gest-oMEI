import { getContext } from '@/lib/empresa';
import { moeda } from '@/lib/format';
import { alternarServico, excluirServico, salvarServico } from './actions';

type Servico = {
  id: string; nome: string; descricao: string | null; valor_padrao: number | null; codigo_servico: string | null; ativo: boolean;
};

function Campos({ s }: { s?: Servico }) {
  return (
    <>
      {s && <input type="hidden" name="id" value={s.id} />}
      <label>Nome<input name="nome" required defaultValue={s?.nome} placeholder="ex.: Manutenção de site" /></label>
      <label>Valor padrão (R$)<input name="valor_padrao" inputMode="decimal" defaultValue={s?.valor_padrao != null ? String(s.valor_padrao).replace('.', ',') : ''} placeholder="0,00" /></label>
      <label>Cód. tributação nacional<input name="codigo_servico" inputMode="numeric" defaultValue={s?.codigo_servico ?? ''} placeholder="6 dígitos, ex.: 010701" /></label>
      <label style={{ gridColumn: '1 / -1' }}>Descrição para a nota e o orçamento
        <textarea name="descricao" rows={3} defaultValue={s?.descricao ?? ''} placeholder="Texto padrão que vai na nota. Se vazio, usa o nome." />
      </label>
    </>
  );
}

export default async function ServicosPage({ searchParams }: { searchParams: Promise<{ erro?: string; msg?: string }> }) {
  const { erro, msg } = await searchParams;
  const { supabase, empresa } = await getContext();
  const { data, error } = await supabase.from('servicos').select('*').eq('empresa_id', empresa.id).order('ativo', { ascending: false }).order('nome');
  if (error) throw new Error(error.message);
  const servicos = (data ?? []) as Servico[];

  return (
    <div className="grid">
      <div>
        <h1 style={{ marginBottom: 0 }}>Serviços</h1>
        <div className="muted">Cadastre o que você vende uma vez e reaproveite em orçamentos e notas.</div>
      </div>
      {erro && <div className="aviso">{erro}</div>}
      {msg && <div className="aviso" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</div>}

      <div className="card">
        <h2>Novo serviço</h2>
        <form action={salvarServico} className="inline">
          <Campos />
          <button>Cadastrar serviço</button>
        </form>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Serviço</th><th>Cód. tributação</th><th className="num">Valor padrão</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {servicos.map((s) => (
              <tr key={s.id} style={s.ativo ? undefined : { opacity: 0.6 }}>
                <td>
                  <strong>{s.nome}</strong>
                  {s.descricao && <div className="muted" style={{ maxWidth: 460 }}>{s.descricao.length > 140 ? `${s.descricao.slice(0, 140)}…` : s.descricao}</div>}
                  <details style={{ marginTop: '.4rem' }}>
                    <summary>Editar</summary>
                    <form action={salvarServico} className="inline" style={{ marginTop: '.6rem' }}>
                      <Campos s={s} />
                      <button>Salvar alterações</button>
                    </form>
                  </details>
                </td>
                <td>{s.codigo_servico ?? '—'}</td>
                <td className="num">{s.valor_padrao != null ? moeda(s.valor_padrao) : '—'}</td>
                <td><span className={`tag ${s.ativo ? 'ok' : 'alerta'}`}>{s.ativo ? 'Ativo' : 'Inativo'}</span></td>
                <td className="num">
                  <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                    <form action={alternarServico}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="ativo" value={String(!s.ativo)} />
                      <button className="secundario pequeno">{s.ativo ? 'Desativar' : 'Reativar'}</button>
                    </form>
                    <details className="confirmar">
                      <summary className="botao-perigo">Excluir</summary>
                      <form action={excluirServico} className="confirmar-caixa">
                        <span>Excluir {s.nome}? Orçamentos e notas já criados não mudam.</span>
                        <input type="hidden" name="id" value={s.id} />
                        <button className="perigo pequeno">Sim, excluir</button>
                      </form>
                    </details>
                  </div>
                </td>
              </tr>
            ))}
            {!servicos.length && <tr><td colSpan={5} className="muted">Nenhum serviço cadastrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
