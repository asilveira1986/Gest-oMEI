import Link from 'next/link';
import { getContext } from '@/lib/empresa';
import { hojeISO } from '@/lib/format';
import { periodo } from '@/lib/filtros';
import { criarConta } from '@/lib/financeiro-actions';
import { ListaContas } from '@/lib/ListaContas';

export default async function ReceberPage({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const p = periodo((await searchParams).mes);
  const { supabase, empresa } = await getContext();

  const [contas, clientes, categorias] = await Promise.all([
    supabase.from('contas_receber')
      .select('*, cliente:clientes(nome), categoria:categorias(nome)')
      .eq('empresa_id', empresa.id).gte('vencimento', p.inicio).lt('vencimento', p.fim).order('vencimento'),
    supabase.from('clientes').select('id, nome').eq('empresa_id', empresa.id).eq('ativo', true).order('nome'),
    supabase.from('categorias').select('id, nome').eq('empresa_id', empresa.id).eq('tipo', 'receita').order('nome'),
  ]);
  if (contas.error) throw new Error(contas.error.message);

  return (
    <div className="grid">
      <h1>Contas a receber</h1>

      <div className="card">
        <h2>Novo lançamento</h2>
        <form action={criarConta} className="inline">
          <input type="hidden" name="tabela" value="contas_receber" />
          <label>Descrição<input name="descricao" required placeholder="ex.: Manutenção de site" /></label>
          <label>Cliente
            <select name="cliente_id" defaultValue="">
              <option value="">— sem cliente —</option>
              {clientes.data?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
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
          <button>Adicionar</button>
        </form>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <Link href={`/receber?mes=${p.anterior}`}>← anterior</Link>
          <strong>{new Date(`${p.inicio}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</strong>
          <Link href={`/receber?mes=${p.proximo}`}>próximo →</Link>
        </div>
        <ListaContas tabela="contas_receber" contas={contas.data ?? []} colunaPessoa={{ titulo: 'Cliente', campo: 'cliente' }} />
      </div>
    </div>
  );
}
