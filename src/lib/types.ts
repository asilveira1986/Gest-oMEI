export type Empresa = {
  id: string;
  nome: string;
  cnpj: string | null;
  atividade: 'servico' | 'comercio' | 'ambos';
  codigo_municipio: string | null;
  inscricao_municipal: string | null;
  data_abertura: string | null;
  email: string | null;
  telefone: string | null;
};

export type Cliente = {
  id: string;
  tipo_pessoa: 'PF' | 'PJ';
  nome: string;
  documento: string | null;
  email: string | null;
  telefone: string | null;
  codigo_municipio: string | null;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cep: string | null;
  uf: string | null;
};

export type NotaFiscal = {
  id: string;
  referencia: string;
  status: 'rascunho' | 'processando' | 'autorizada' | 'erro' | 'cancelada';
  descricao_servico: string;
  codigo_servico: string | null;
  valor: number;
  numero: string | null;
  origem: 'focus' | 'govbr';
  chave_acesso: string | null;
  url_pdf: string | null;
  url_xml: string | null;
  mensagem_erro: string | null;
  created_at: string;
  cliente: { nome: string; documento: string | null } | null;
};
