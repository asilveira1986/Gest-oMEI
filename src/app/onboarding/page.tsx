import { Marca } from '@/lib/Icones';
import { TemaBotao } from '@/lib/TemaBotao';
import { criarEmpresa } from './actions';

export default async function OnboardingPage({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  return (
    <main className="centro">
      <div className="auth-tema no-print"><TemaBotao /></div>
      <div className="card pilha">
        <div className="auth-topo">
          <Marca tamanho={44} />
          <h1>Dados do seu MEI</h1>
          <p className="muted">Usamos esses dados no controle do limite e na emissão de notas.</p>
        </div>
        {erro && <div className="aviso">{erro}</div>}
        <form action={criarEmpresa} className="pilha">
          <label>Nome / razão social<input name="nome" required /></label>
          <label>CNPJ<input name="cnpj" inputMode="numeric" placeholder="00.000.000/0001-00" /></label>
          <label>
            Atividade
            <select name="atividade" defaultValue="servico">
              <option value="servico">Prestação de serviço</option>
              <option value="comercio">Comércio / indústria</option>
              <option value="ambos">Serviço e comércio</option>
            </select>
          </label>
          <label>Data de abertura do CNPJ<input name="data_abertura" type="date" /></label>
          <label>Código IBGE do município<input name="codigo_municipio" inputMode="numeric" placeholder="ex.: 4314902" /></label>
          <button>Começar</button>
        </form>
      </div>
    </main>
  );
}
