import { getContext } from '@/lib/empresa';
import { data, moeda } from '@/lib/format';
import { emissaoConfigurada } from '@/lib/nfse/focus';
import type { NotaFiscal } from '@/lib/types';
import { atualizarStatus, cancelarNota, emitirNota } from './actions';

const TAG: Record<NotaFiscal['status'], string> = {
  rascunho: 'alerta', processando: 'alerta', autorizada: 'ok', erro: 'erro', cancelada: 'erro',
};

export default async function NotasPage() {
  const { supabase, empresa } = await getContext();

  const [notas, clientes, contasSemNota] = await Promise.all([
    supabase.from('notas_fiscais').select('*, cliente:clientes(nome)')
      .eq('empresa_id', empresa.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('clientes').select('id, nome, tipo_pessoa').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
    supabase.from('contas_receber').select('id, descricao, valor, cliente:clientes(nome)')
      .eq('empresa_id', empresa.id).is('nota_fiscal_id', null).order('vencimento', { ascending: false }).limit(50),
  ]);
  if (notas.error) throw new Error(notas.error.message);

  return (
    <div className="grid">
      <h1>Notas fiscais (NFS-e)</h1>

      {!emissaoConfigurada() && (
        <div className="aviso">
          Emissão desativada: configure <code>FOCUS_NFE_TOKEN</code> no Railway e cadastre o certificado digital A1 do MEI no provedor.
        </div>
      )}
      {(!empresa.cnpj || !empresa.codigo_municipio) && (
        <div className="aviso">Complete o CNPJ e o código IBGE do município da empresa para emitir notas.</div>
      )}

      <div className="card">
        <h2>Emitir NFS-e</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Para o MEI, a NFS-e é obrigatória em serviços prestados a pessoa jurídica (CNPJ).
        </p>
        <form action={emitirNota} className="inline">
          <label>Tomador (cliente)
            <select name="cliente_id" required defaultValue="">
              <option value="" disabled>Selecione…</option>
              {clientes.data?.map((c) => <option key={c.id} value={c.id}>{c.nome} ({c.tipo_pessoa})</option>)}
            </select>
          </label>
          <label>Vincular a conta a receber
            <select name="conta_receber_id" defaultValue="">
              <option value="">— nenhuma —</option>
              {contasSemNota.data?.map((c: any) => (
                <option key={c.id} value={c.id}>{c.descricao} · {moeda(c.valor)}{c.cliente ? ` · ${c.cliente.nome}` : ''}</option>
              ))}
            </select>
          </label>
          <label>Descrição do serviço<input name="descricao" required /></label>
          <label>Valor (R$)<input name="valor" required inputMode="decimal" /></label>
          <label>Cód. tributação nacional<input name="codigo_servico" placeholder="ex.: 010701" /></label>
          <button>Emitir</button>
        </form>
      </div>

      <div className="card">
        <table>
          <thead>
            <tr><th>Data</th><th>Nº</th><th>Tomador</th><th>Serviço</th><th>Status</th><th className="num">Valor</th><th /></tr>
          </thead>
          <tbody>
            {(notas.data as NotaFiscal[]).map((n) => (
              <tr key={n.id}>
                <td>{data(n.created_at)}</td>
                <td>{n.numero ?? '—'}</td>
                <td>{n.cliente?.nome ?? '—'}</td>
                <td>{n.descricao_servico}{n.mensagem_erro && <div className="muted" style={{ color: 'var(--erro)' }}>{n.mensagem_erro}</div>}</td>
                <td><span className={`tag ${TAG[n.status]}`}>{n.status}</span></td>
                <td className="num">{moeda(n.valor)}</td>
                <td className="num">
                  <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                    {n.url_pdf && <a href={n.url_pdf} target="_blank" rel="noreferrer">PDF</a>}
                    {n.url_xml && <a href={n.url_xml} target="_blank" rel="noreferrer">XML</a>}
                    {n.status === 'processando' && (
                      <form action={atualizarStatus}>
                        <input type="hidden" name="id" value={n.id} />
                        <button className="secundario pequeno">Atualizar</button>
                      </form>
                    )}
                    {n.status === 'autorizada' && (
                      <form action={cancelarNota}>
                        <input type="hidden" name="id" value={n.id} />
                        <button className="secundario pequeno">Cancelar</button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {!notas.data?.length && <tr><td colSpan={7} className="muted">Nenhuma nota emitida.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
