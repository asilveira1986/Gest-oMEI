import { CampoServico } from '@/lib/CampoServico';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getContext } from '@/lib/empresa';
import { data, hojeISO, moeda } from '@/lib/format';
import { ImprimirBotao } from '@/lib/ImprimirBotao';
import { ROTULO, TRANSICOES, editavel, total, valorItem, type StatusOrcamento } from '@/lib/orcamento';
import {
  adicionarItem, atualizarDesconto, converterOrcamento, excluirOrcamento, mudarStatus, removerItem,
} from '../actions';

const ACAO: Partial<Record<StatusOrcamento, string>> = {
  enviado: 'Marcar como enviado', aprovado: 'Aprovar', recusado: 'Recusar', rascunho: 'Voltar para rascunho',
};

export default async function OrcamentoPage({
  params, searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ erro?: string; msg?: string }>;
}) {
  const { id } = await params;
  const { erro, msg } = await searchParams;
  const { supabase, empresa } = await getContext();

  const { data: o } = await supabase.from('orcamentos')
    .select('*, cliente:clientes(nome, documento, email, telefone), itens:orcamento_itens(*)')
    .eq('id', id).eq('empresa_id', empresa.id).single();
  if (!o) notFound();

  const itens = [...(o.itens ?? [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at));
  const status = o.status as StatusOrcamento;
  const r = ROTULO[status];
  const subtotal = total(itens, 0);
  const totalGeral = total(itens, o.desconto);
  const podeEditar = editavel(status);

  const { data: servicos } = podeEditar
    ? await supabase.from('servicos').select('id, nome, descricao, valor_padrao, codigo_servico').eq('empresa_id', empresa.id).eq('ativo', true).order('nome')
    : { data: null };

  const [contas, notas] = status === 'convertido'
    ? await Promise.all([
        supabase.from('contas_receber').select('id, descricao, valor, vencimento').eq('orcamento_id', id).order('vencimento'),
        supabase.from('notas_fiscais').select('id, status, origem').eq('orcamento_id', id),
      ])
    : [null, null];

  return (
    <div className="grid">
      <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <Link href="/orcamentos">← Orçamentos</Link>
        <ImprimirBotao />
      </div>

      {erro && <div className="aviso no-print">{erro}</div>}
      {msg && <div className="aviso no-print" style={{ background: 'var(--ok-bg)', color: 'var(--ok)' }}>{msg}</div>}

      <div className="card pilha">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 style={{ margin: 0 }}>Orçamento #{o.numero}</h1>
            <div className="muted">{empresa.nome}{empresa.cnpj ? ` · CNPJ ${empresa.cnpj}` : ''}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className={`tag ${r.classe} no-print`}>{r.texto}</span>
            <div className="muted">Emitido em {data(o.created_at)}</div>
            <div className="muted">Válido até {data(o.validade)}</div>
          </div>
        </div>

        <div>
          <strong>{o.titulo}</strong>
          <div className="muted">
            Cliente: {o.cliente?.nome ?? '—'}{o.cliente?.documento ? ` (${o.cliente.documento})` : ''}
          </div>
        </div>

        <table>
          <thead>
            <tr><th>Item</th><th className="num">Qtd.</th><th className="num">Valor unit.</th><th className="num">Subtotal</th>{podeEditar && <th className="no-print" />}</tr>
          </thead>
          <tbody>
            {itens.map((i: any) => (
              <tr key={i.id}>
                <td>{i.descricao}</td>
                <td className="num">{Number(i.quantidade).toLocaleString('pt-BR')}</td>
                <td className="num">{moeda(i.valor_unitario)}</td>
                <td className="num">{moeda(valorItem(i))}</td>
                {podeEditar && (
                  <td className="num no-print">
                    <form action={removerItem}>
                      <input type="hidden" name="id" value={id} />
                      <input type="hidden" name="item_id" value={i.id} />
                      <button className="secundario pequeno" aria-label={`Remover ${i.descricao}`}>✕</button>
                    </form>
                  </td>
                )}
              </tr>
            ))}
            {Number(o.desconto) > 0 && (
              <>
                <tr><td colSpan={3} className="num muted">Subtotal</td><td className="num">{moeda(subtotal)}</td>{podeEditar && <td className="no-print" />}</tr>
                <tr><td colSpan={3} className="num muted">Desconto</td><td className="num">− {moeda(o.desconto)}</td>{podeEditar && <td className="no-print" />}</tr>
              </>
            )}
            <tr>
              <td colSpan={3} className="num"><strong>Total</strong></td>
              <td className="num"><strong>{moeda(totalGeral)}</strong></td>
              {podeEditar && <td className="no-print" />}
            </tr>
          </tbody>
        </table>

        {o.observacoes && <div><strong>Condições:</strong> {o.observacoes}</div>}
      </div>

      {podeEditar && (
        <div className="card no-print">
          <h2>Editar itens</h2>
          <form action={adicionarItem} className="inline">
            <input type="hidden" name="id" value={id} />
            {servicos?.length ? <label>Serviço cadastrado<CampoServico servicos={servicos} mapa={{ descricao: 'descricao', valor: 'valor' }} /></label> : null}
            <label>Descrição<input name="descricao" required /></label>
            <label>Qtd.<input name="quantidade" inputMode="decimal" defaultValue="1" /></label>
            <label>Valor unit. (R$)<input name="valor" inputMode="decimal" required /></label>
            <button>Adicionar item</button>
          </form>
          <form action={atualizarDesconto} className="inline" style={{ marginTop: '.75rem' }}>
            <input type="hidden" name="id" value={id} />
            <label>Desconto (R$)<input name="desconto" inputMode="decimal" defaultValue={Number(o.desconto) ? String(o.desconto).replace('.', ',') : ''} /></label>
            <button className="secundario">Salvar desconto</button>
          </form>
        </div>
      )}

      <div className="card no-print">
        <h2>Andamento</h2>
        <div className="acoes" style={{ flexWrap: 'wrap' }}>
          {TRANSICOES[status].map((para) => (
            <form key={para} action={mudarStatus}>
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="para" value={para} />
              <button className={para === 'aprovado' ? '' : 'secundario'}>{ACAO[para]}</button>
            </form>
          ))}
          {status !== 'convertido' && (
            <form action={excluirOrcamento}>
              <input type="hidden" name="id" value={id} />
              <button className="secundario">Excluir</button>
            </form>
          )}
        </div>

        {status === 'aprovado' && (
          <>
            <h2 style={{ marginTop: '1.25rem' }}>Converter em venda</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Cria as contas a receber de {moeda(totalGeral)} e, se marcado, já deixa a nota pronta para emitir.
            </p>
            <form action={converterOrcamento} className="inline">
              <input type="hidden" name="id" value={id} />
              <label>1º vencimento<input name="vencimento" type="date" required defaultValue={hojeISO()} min={hojeISO()} /></label>
              <label>Parcelas<input name="parcelas" type="number" min={1} max={48} defaultValue={1} /></label>
              <label style={{ flexDirection: 'row', gap: '.4rem', alignItems: 'center' }}>
                <input type="checkbox" name="preparar_nota" defaultChecked style={{ width: 'auto' }} /> Preparar nota (gov.br)
              </label>
              <button>Converter em venda</button>
            </form>
          </>
        )}

        {status === 'convertido' && (
          <>
            <h2 style={{ marginTop: '1.25rem' }}>Venda gerada</h2>
            <table>
              <tbody>
                {contas?.data?.map((c: any) => (
                  <tr key={c.id}><td>{c.descricao}</td><td>{data(c.vencimento)}</td><td className="num">{moeda(c.valor)}</td></tr>
                ))}
              </tbody>
            </table>
            <p style={{ marginBottom: 0 }}>
              <Link href="/receber">Ver contas a receber</Link>
              {notas?.data?.length ? <> · <Link href="/notas">Ver nota ({notas.data[0].status})</Link></> : null}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
