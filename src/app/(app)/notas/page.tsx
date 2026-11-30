import { CampoServico } from '@/lib/CampoServico';
import { getContext } from '@/lib/empresa';
import { data, moeda } from '@/lib/format';
import { emissaoConfigurada } from '@/lib/nfse/focus';
import { PORTAL_EMISSOR_URL, dadosParaPortal } from '@/lib/nfse/govbr';
import type { NotaFiscal } from '@/lib/types';
import {
  atualizarStatus, cancelarNota, descartarRascunho, emitirNota, prepararNotaGovbr, registrarNotaGovbr,
} from './actions';

const TAG: Record<NotaFiscal['status'], string> = {
  rascunho: 'alerta', processando: 'alerta', autorizada: 'ok', erro: 'erro', cancelada: 'erro',
};

export default async function NotasPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  const { supabase, empresa } = await getContext();

  const [notas, clientes, contasSemNota, servicos] = await Promise.all([
    supabase.from('notas_fiscais').select('*, cliente:clientes(nome, documento)')
      .eq('empresa_id', empresa.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('clientes').select('id, nome, tipo_pessoa').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
    supabase.from('contas_receber').select('id, descricao, valor, cliente:clientes(nome)')
      .eq('empresa_id', empresa.id).is('nota_fiscal_id', null).order('vencimento', { ascending: false }).limit(50),
    supabase.from('servicos').select('id, nome, descricao, valor_padrao, codigo_servico').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
  ]);
  if (notas.error) throw new Error(notas.error.message);

  return (
    <div className="grid">
      <h1>Notas fiscais (NFS-e)</h1>

      {erro && <div className="aviso">{erro}</div>}
      {(!empresa.cnpj || !empresa.codigo_municipio) && (
        <div className="aviso">Complete o CNPJ e o código IBGE do município da empresa para emitir notas.</div>
      )}

      <div className="card">
        <h2>Emitir pelo gov.br (Emissor Nacional)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Sem certificado digital e sem provedor: você emite no portal com o seu login gov.br e registra a nota aqui,
          para ela entrar no controle de contas e na emissão por cliente.
        </p>
        <ol className="muted" style={{ margin: '0 0 1rem', paddingLeft: '1.2rem' }}>
          <li>Preencha os dados abaixo e clique em <strong>Preparar nota</strong>.</li>
          <li>Em <strong>Abrir portal</strong>, entre com o gov.br e emita a nota usando os dados da linha.</li>
          <li>Volte e clique em <strong>Registrar emissão</strong> com a chave de acesso da nota.</li>
        </ol>
        <form action={prepararNotaGovbr} className="inline">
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
{servicos.data?.length ? (
          <label>Serviço cadastrado<CampoServico servicos={servicos.data ?? []} mapa={{ descricao: 'descricao', valor: 'valor', codigo: 'codigo_servico' }} /></label>
          ) : null}
          <label>Descrição do serviço<input name="descricao" required /></label>
          <label>Valor (R$)<input name="valor" required inputMode="decimal" /></label>
          <label>Cód. tributação nacional<input name="codigo_servico" placeholder="ex.: 010701" /></label>
          <button>Preparar nota</button>
        </form>
        <p style={{ marginBottom: 0 }}>
          <a href={PORTAL_EMISSOR_URL} target="_blank" rel="noreferrer">Abrir portal do Emissor Nacional ↗</a>
        </p>
      </div>

      {emissaoConfigurada() ? (
        <div className="card">
          <h2>Emitir automaticamente (Focus NFe)</h2>
          <p className="muted" style={{ marginTop: 0 }}>
            Exige certificado digital A1 cadastrado no provedor. Para o MEI, a NFS-e é obrigatória em serviços a pessoa jurídica (CNPJ).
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
{servicos.data?.length ? (
          <label>Serviço cadastrado<CampoServico servicos={servicos.data ?? []} mapa={{ descricao: 'descricao', valor: 'valor', codigo: 'codigo_servico' }} /></label>
            ) : null}
            <label>Descrição do serviço<input name="descricao" required /></label>
            <label>Valor (R$)<input name="valor" required inputMode="decimal" /></label>
            <label>Cód. tributação nacional<input name="codigo_servico" placeholder="ex.: 010701" /></label>
            <button>Emitir</button>
          </form>
        </div>
      ) : (
        <p className="muted">
          Emissão automática (Focus NFe) desativada: defina <code>FOCUS_NFE_TOKEN</code> no Railway para habilitá-la.
        </p>
      )}

      <div className="card">
        <table>
          <thead>
            <tr><th>Data</th><th>Origem</th><th>Nº</th><th>Tomador</th><th>Serviço</th><th>Status</th><th className="num">Valor</th><th /></tr>
          </thead>
          <tbody>
            {(notas.data as NotaFiscal[]).map((n) => (
              <tr key={n.id}>
                <td>{data(n.created_at)}</td>
                <td><span className="tag">{n.origem === 'govbr' ? 'gov.br' : 'Focus'}</span></td>
                <td>{n.numero ?? '—'}</td>
                <td>{n.cliente?.nome ?? '—'}</td>
                <td>{n.descricao_servico}{n.mensagem_erro && <div className="muted" style={{ color: 'var(--erro)' }}>{n.mensagem_erro}</div>}
                  {n.origem === 'govbr' && n.status === 'rascunho' && (
                    <details style={{ marginTop: '.5rem' }}>
                      <summary>Dados para o portal e registro</summary>
                      <pre style={{ whiteSpace: 'pre-wrap', background: 'var(--bg)', padding: '.5rem', borderRadius: 8 }}>
                        {dadosParaPortal({
                          tomador: n.cliente?.nome ?? '—', documento: n.cliente?.documento ?? null,
                          descricao: n.descricao_servico, valor: Number(n.valor), codigo: n.codigo_servico,
                        })}
                      </pre>
                      <form action={registrarNotaGovbr} className="pilha">
                        <input type="hidden" name="id" value={n.id} />
                        <label>Chave de acesso (50 dígitos)<input name="chave_acesso" inputMode="numeric" /></label>
                        <label>Número da nota (se não informou a chave)<input name="numero" inputMode="numeric" /></label>
                        <label>Data de emissão<input name="data_emissao" type="date" required /></label>
                        <label>Link do PDF (opcional)<input name="url_pdf" type="url" placeholder="https://" /></label>
                        <button>Registrar emissão</button>
                      </form>
                    </details>
                  )}</td>
                <td><span className={`tag ${TAG[n.status]}`}>{n.status}</span></td>
                <td className="num">{moeda(n.valor)}</td>
                <td className="num">
                  <div className="acoes" style={{ justifyContent: 'flex-end' }}>
                    {n.url_pdf && <a href={n.url_pdf} target="_blank" rel="noreferrer">PDF</a>}
                    {n.url_xml && <a href={n.url_xml} target="_blank" rel="noreferrer">XML</a>}
                    {n.origem === 'govbr' && n.status === 'rascunho' && (
                      <form action={descartarRascunho}>
                        <input type="hidden" name="id" value={n.id} />
                        <button className="secundario pequeno">Descartar</button>
                      </form>
                    )}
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
            {!notas.data?.length && <tr><td colSpan={8} className="muted">Nenhuma nota emitida.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
