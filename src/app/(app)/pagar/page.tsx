import Link from 'next/link';
import { getContext } from '@/lib/empresa';
import { hojeISO } from '@/lib/format';
import { periodo } from '@/lib/filtros';
import { criarConta, criarFornecedor } from '@/lib/financeiro-actions';
import { ListaContas } from '@/lib/ListaContas';

export default async function PagarPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const p = periodo((await searchParams).mes);
  const { supabase, empresa } = await getContext();

  const [contas, fornecedores, categorias] = await Promise.all([
    supabase.from('contas_pagar')
      .select('*, fornecedor:fornecedores(nome), categoria:categorias(nome)')
      .eq('empresa_id', empresa.id).gte('vencimento', p.inicio).lt('vencimento', p.fim).order('vencimento'),
    supabase.from('fornecedores').select('id, nome').eq('empresa_id', empresa.id).order('nome'),
    supabase.from('categorias').select('id, nome').eq('empresa_id', empresa.id).eq('tipo', 'despesa').order('nome'),
  ]);
  if (contas.error) throw new Error(contas.error.message);

  return (
    <div className="grid">
      <h1>Contas a pagar</h1>

      <div className="grid grid-2">
        <div className="card">
          <h2>Nova despesa</h2>
          <form action={criarConta} className="inline">
            <input type="hidden" name="tabela" value="contas_pagar" />
            <label>Descrição<input name="descricao" required placeholder="ex.: DAS de novembro" /></label>
            <label>Fornecedor
              <select name="fornecedor_id" defaultValue="">
                <option value="">— sem fornecedor —</option>
                {fornecedores.data?.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </label>
            <label>Categoria
              <select name="categoria_id">
                {categorias.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
              </select>
            </label>
            <label>Valor (R$)<input name="valor" required inputMode="decimal" placeholder="0,00" /></label>
            <label>Vencimento<input name="vencimento" type="date" required defaultValue={hojeISO()} /></label>
            <label>Parcelas<input name="parcelas" type="number" min={1} max={48} defaultValue={1} /></label>
            <label>Repetir
              <select name="recorrencia" defaultValue="">
                <option value="">Não repetir</option>
                <option value="mensal">Todo mês</option>
              </select>
            </label>
            <label style={{ flexDirection: 'row', alignItems: 'center' }}>
              <input type="checkbox" name="despesa_pessoal" /> Despesa pessoal (PF)
            </label>
            <button>Adicionar</button>
          </form>
        </div>
        <div className="card">
          <h2>Novo fornecedor</h2>
          <form action={criarFornecedor} className="inline">
            <label>Nome<input name="nome" required /></label>
            <label>CPF / CNPJ<input name="documento" /></label>
            <button className="secundario">Salvar</button>
          </form>
        </div>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <Link href={`/pagar?mes=${p.anterior}`}>← anterior</Link>
          <strong>{new Date(`${p.inicio}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
          <Link href={`/pagar?mes=${p.proximo}`}>próximo →</Link>
        </div>
        <ListaContas tabela="contas_pagar" contas={contas.data ?? []} colunaPessoa={{ titulo: 'Fornecedor', campo: 'fornecedor' }} />
      </div>
    </div>
  );
}
