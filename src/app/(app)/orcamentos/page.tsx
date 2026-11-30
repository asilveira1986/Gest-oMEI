import { CampoServico } from '@/lib/CampoServico';
import Link from 'next/link';
import { getContext } from '@/lib/empresa';
import { data, hojeISO, moeda } from '@/lib/format';
import { ROTULO, total, type StatusOrcamento } from '@/lib/orcamento';
import { criarOrcamento } from './actions';

function validadePadrao() {
  const d = new Date(`${hojeISO()}T12:00:00`);
  d.setDate(d.getDate() + 15);
  return d.toISOString().slice(0, 10);
}

export default async function OrcamentosPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const { supabase, empresa } = await getContext();

  const [orcamentos, clientes, servicos] = await Promise.all([
    supabase.from('orcamentos')
      .select('id, numero, titulo, validade, status, desconto, cliente:clientes(nome), itens:orcamento_itens(quantidade, valor_unitario)')
      .eq('empresa_id', empresa.id).order('numero', { ascending: false }).limit(100),
    supabase.from('clientes').select('id, nome').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
    supabase.from('servicos').select('id, nome, descricao, valor_padrao, codigo_servico').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
  ]);
  if (orcamentos.error) throw new Error(orcamentos.error.message);

  return (
    <div className="grid">
      <h1>Orçamentos</h1>
      {erro && <div className="aviso">{erro}</div>}

      <div className="card">
        <h2>Novo orçamento</h2>
        {!clientes.data?.length && <div className="aviso">Cadastre um cliente antes de criar um orçamento.</div>}
        <form action={criarOrcamento} className="pilha">
          <div className="inline" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.75rem' }}>
            <label>Cliente
              <select name="cliente_id" required defaultValue="">
                <option value="" disabled>Selecione…</option>
                {clientes.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
            <label>Título<input name="titulo" required placeholder="ex.: Criação de site institucional" /></label>
            <label>Válido até<input name="validade" type="date" defaultValue={validadePadrao()} /></label>
            <label>Cód. tributação nacional<input name="codigo_servico" placeholder="ex.: 010701 (opcional)" /></label>
          </div>

          <table>
            <thead><tr>{servicos.data?.length ? <th>Serviço cadastrado</th> : null}<th>Item</th><th className="num">Qtd.</th><th className="num">Valor unit. (R$)</th></tr></thead>
            <tbody>
              {[1, 2, 3, 4, 5].map((n) => (
                <tr key={n}>
                  {servicos.data?.length ? <td><CampoServico servicos={servicos.data} mapa={{ descricao: `descricao_${n}`, valor: `valor_${n}`, codigo: 'codigo_servico' }} /></td> : null}
                  <td><input name={`descricao_${n}`} placeholder={n === 1 ? 'Descrição do item' : 'Outro item (opcional)'} required={n === 1} /></td>
                  <td><input name={`quantidade_${n}`} inputMode="decimal" defaultValue={n === 1 ? '1' : ''} style={{ width: 80, textAlign: 'right' }} /></td>
                  <td><input name={`valor_${n}`} inputMode="decimal" placeholder="0,00" required={n === 1} style={{ width: 130, textAlign: 'right' }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted" style={{ margin: 0 }}>Precisa de mais itens? Adicione-os na tela do orçamento, depois de criá-lo.</p>

          <div className="inline" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '.75rem' }}>
            <label>Desconto (R$)<input name="desconto" inputMode="decimal" placeholder="0,00" /></label>
            <label>Observações / condições<input name="observacoes" placeholder="ex.: 50% na aprovação, 50% na entrega" /></label>
          </div>
          <div><button disabled={!clientes.data?.length}>Criar orçamento</button></div>
        </form>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Nº</th><th>Cliente</th><th>Título</th><th>Validade</th><th>Status</th><th className="num">Total</th></tr>
          </thead>
          <tbody>
            {orcamentos.data?.map((o: any) => {
              const r = ROTULO[o.status as StatusOrcamento];
              const vencido = o.validade && o.validade < hojeISO() && (o.status === 'rascunho' || o.status === 'enviado');
              return (
                <tr key={o.id}>
                  <td><Link href={`/orcamentos/${o.id}`}>#{o.numero}</Link></td>
                  <td>{o.cliente?.nome ?? '—'}</td>
                  <td>{o.titulo}</td>
                  <td>{data(o.validade)}</td>
                  <td>
                    <span className={`tag ${r.classe}`}>{r.texto}</span>
                    {vencido && <span className="tag erro" style={{ marginLeft: '.3rem' }}>validade vencida</span>}
                  </td>
                  <td className="num">{moeda(total(o.itens ?? [], o.desconto))}</td>
                </tr>
              );
            })}
            {!orcamentos.data?.length && <tr><td colSpan={6} className="muted">Nenhum orçamento criado.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
