'use client';

export type ServicoOpcao = {
  id: string;
  nome: string;
  descricao: string | null;
  valor_padrao: number | string | null;
  codigo_servico: string | null;
};

/** Nomes dos campos do formulário a preencher quando um serviço é escolhido. */
export type MapaCampos = { descricao?: string; valor?: string; codigo?: string };

/**
 * Lista de serviços cadastrados que preenche os campos do formulário em volta.
 * Os dados são copiados (o documento não fica preso ao serviço). O código de tributação
 * só é preenchido se o campo estiver vazio. O select não tem `name`, então não é enviado.
 */
export function CampoServico({ servicos, mapa }: { servicos: ServicoOpcao[]; mapa: MapaCampos }) {
  if (!servicos.length) return null;

  function aoEscolher(e: React.ChangeEvent<HTMLSelectElement>) {
    const s = servicos.find((x) => x.id === e.target.value);
    const form = e.target.form;
    if (!s || !form) return;
    const preencher = (nome: string | undefined, valor: string, soSeVazio = false) => {
      if (!nome) return;
      const el = form.elements.namedItem(nome) as HTMLInputElement | null;
      if (!el || (soSeVazio && el.value)) return;
      el.value = valor;
    };
    preencher(mapa.descricao, s.descricao || s.nome);
    if (s.valor_padrao != null && s.valor_padrao !== '') preencher(mapa.valor, Number(s.valor_padrao).toFixed(2).replace('.', ','));
    if (s.codigo_servico) preencher(mapa.codigo, s.codigo_servico, true);
    e.target.value = ''; // volta ao título, para poder escolher outro
  }

  return (
    <select aria-label="Preencher com um serviço cadastrado" defaultValue="" onChange={aoEscolher}>
      <option value="">Serviço cadastrado…</option>
      {servicos.map((s) => (
        <option key={s.id} value={s.id}>
          {s.nome}{s.valor_padrao != null && s.valor_padrao !== '' ? ` — R$ ${Number(s.valor_padrao).toFixed(2).replace('.', ',')}` : ''}
        </option>
      ))}
    </select>
  );
}
