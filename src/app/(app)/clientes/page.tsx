import { getContext } from '@/lib/empresa';
import { moeda } from '@/lib/format';
import { arquivarCliente, salvarCliente } from './actions';

export default async function ClientesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { supabase, empresa } = await getContext();

  let query = supabase
    .from('clientes')
    .select('id, nome, tipo_pessoa, documento, email, telefone, contas_receber(valor, valor_pago, pago_em)')
    .eq('empresa_id', empresa.id)
    .eq('ativo', true)
    .order('nome');
  if (q) query = query.ilike('nome', `%${q}%`);
  const { data: clientes, error } = await query;
  if (error) throw new Error(error.message);

  return (
    <div className="grid">
      <h1>Clientes</h1>

      <div className="card">
        <h2>Novo cliente</h2>
        <form action={salvarCliente} className="inline">
          <label>Nome<input name="nome" required /></label>
          <label>CPF / CNPJ<input name="documento" inputMode="numeric" /></label>
          <label>E-mail<input name="email" type="email" /></label>
          <label>Telefone / WhatsApp<input name="telefone" inputMode="tel" /></label>
          <label>CEP<input name="cep" inputMode="numeric" /></label>
          <label>Endereço<input name="logradouro" /></label>
          <label>Número<input name="numero" /></label>
          <label>Bairro<input name="bairro" /></label>
          <label>UF<input name="uf" maxLength={2} /></label>
          <label>Cód. IBGE município<input name="codigo_municipio" inputMode="numeric" /></label>
          <button>Salvar</button>
        </form>
      </div>

      <div className="card">
        <form className="inline" style={{ marginBottom: '1rem' }}>
          <label>Buscar<input name="q" defaultValue={q} placeholder="Nome do cliente" /></label>
          <button className="secundario">Filtrar</button>
        </form>
        <table>
          <thead>
            <tr><th>Nome</th><th>Documento</th><th>Contato</th><th className="num">Total recebido</th><th /></tr>
          </thead>
          <tbody>
            {clientes!.map((c: any) => {
              const total = (c.contas_receber ?? [])
                .filter((r: any) => r.pago_em)
                .reduce((s: number, r: any) => s + Number(r.valor_pago ?? r.valor), 0);
              return (
                <tr key={c.id}>
                  <td>{c.nome} <span className="tag ok">{c.tipo_pessoa}</span></td>
                  <td>{c.documento ?? '—'}</td>
                  <td>{c.email ?? ''}<div className="muted">{c.telefone ?? ''}</div></td>
                  <td className="num">{moeda(total)}</td>
                  <td className="num">
                    <form action={arquivarCliente}>
                      <input type="hidden" name="id" value={c.id} />
                      <button className="secundario pequeno">Arquivar</button>
                    </form>
                  </td>
                </tr>
              );
            })}
            {!clientes!.length && <tr><td className="muted" colSpan={5}>Nenhum cliente cadastrado.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
