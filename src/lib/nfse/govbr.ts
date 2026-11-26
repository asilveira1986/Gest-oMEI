/**
 * Emissão assistida pelo Emissor Nacional (login gov.br).
 * O gov.br não oferece emissão por API para sistemas de terceiros: a nota é emitida
 * no portal pelo próprio MEI e registrada aqui com a chave de acesso.
 */
export const PORTAL_EMISSOR_URL = 'https://www.nfse.gov.br/EmissorNacional';

const so_digitos = (s: string) => s.replace(/\D/g, '');

/**
 * Chave de acesso da NFS-e Nacional: 50 dígitos
 * cLocEmi(7) + ambGer(1) + tpInsc(1) + inscFed(14) + nNFSe(13) + AAMM(4) + código(9) + DV(1).
 */
export type LeituraChave = { erro: string } | { chave: string; numero: string };

export function lerChave(entrada: string, cnpjEmpresa?: string | null): LeituraChave {
  // Aceita a chave colada com o prefixo "NFS" do Id do XML, espaços ou pontuação
  const chave = so_digitos(entrada.replace(/^\s*NFS/i, ''));
  if (chave.length !== 50) return { erro: 'A chave de acesso deve ter 50 dígitos.' };

  const cnpj = chave.slice(9, 23);
  const emp = cnpjEmpresa ? so_digitos(cnpjEmpresa) : '';
  if (emp && cnpj !== emp) {
    return { erro: 'Esta chave pertence a outro CNPJ, não ao da sua empresa.' };
  }
  const numero = String(Number(chave.slice(23, 36)));
  return { chave, numero };
}

type Dados = { tomador: string; documento: string | null; descricao: string; valor: number; codigo: string | null };

/** Texto para o usuário copiar para os campos do portal. */
export function dadosParaPortal(d: Dados) {
  return [
    `Tomador: ${d.tomador}${d.documento ? ` (${d.documento})` : ''}`,
    `Descrição do serviço: ${d.descricao}`,
    `Valor: R$ ${d.valor.toFixed(2).replace('.', ',')}`,
    d.codigo ? `Código de tributação nacional: ${d.codigo}` : null,
  ].filter(Boolean).join('\n');
}
