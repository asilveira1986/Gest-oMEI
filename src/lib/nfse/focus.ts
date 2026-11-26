/**
 * Adaptador de emissão de NFS-e Nacional via Focus NFe.
 *
 * O MEI emite NFS-e pelo Emissor Nacional; por API é preciso certificado digital A1
 * cadastrado no provedor. Toda a integração fica isolada aqui: se trocar de provedor
 * (PlugNotas, NFE.io, API direta do governo), só este arquivo muda.
 *
 * ⚠️ Confira os nomes de campos na documentação oficial da Focus NFe (NFS-e Nacional)
 * antes de ir para produção — teste sempre primeiro em homologação.
 */
import type { Cliente, Empresa } from '@/lib/types';

export type StatusInterno = 'processando' | 'autorizada' | 'erro' | 'cancelada';

export type RespostaNfse = {
  status: StatusInterno;
  numero?: string | null;
  chave?: string | null;
  urlPdf?: string | null;
  urlXml?: string | null;
  mensagem?: string | null;
  bruto: unknown;
};

const base = () =>
  process.env.FOCUS_NFE_AMBIENTE === 'producao'
    ? 'https://api.focusnfe.com.br'
    : 'https://homologacao.focusnfe.com.br';

export const emissaoConfigurada = () => Boolean(process.env.FOCUS_NFE_TOKEN);

function headers() {
  const token = process.env.FOCUS_NFE_TOKEN;
  if (!token) throw new Error('Emissão desativada: configure FOCUS_NFE_TOKEN nas variáveis do Railway.');
  return {
    Authorization: 'Basic ' + Buffer.from(`${token}:`).toString('base64'),
    'Content-Type': 'application/json',
  };
}

export function mapearStatus(status: string | undefined): StatusInterno {
  switch (status) {
    case 'autorizado':
      return 'autorizada';
    case 'cancelado':
      return 'cancelada';
    case 'erro_autorizacao':
    case 'erro':
      return 'erro';
    default:
      return 'processando';
  }
}

function normalizar(json: any): RespostaNfse {
  const urlBase = base();
  const abs = (u?: string | null) => (u ? (u.startsWith('http') ? u : `${urlBase}${u}`) : null);
  return {
    status: mapearStatus(json?.status),
    numero: json?.numero ?? json?.numero_nfse ?? null,
    chave: json?.chave_nfse ?? json?.codigo_verificacao ?? null,
    urlPdf: abs(json?.url_danfse ?? json?.url ?? json?.caminho_pdf),
    urlXml: abs(json?.caminho_xml_nota_fiscal ?? json?.url_xml),
    mensagem:
      json?.mensagem ??
      json?.mensagem_sefaz ??
      (Array.isArray(json?.erros) ? json.erros.map((e: any) => e.mensagem).join('; ') : null),
    bruto: json,
  };
}

export function montarPayload(
  empresa: Empresa,
  cliente: Cliente | null,
  nota: { descricao: string; valor: number; codigoServico: string | null },
) {
  const doc = cliente?.documento ?? '';
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

  return {
    data_emissao: new Date().toISOString(),
    data_competencia: hoje,
    codigo_municipio_emissora: empresa.codigo_municipio,
    cnpj_prestador: empresa.cnpj,
    inscricao_municipal_prestador: empresa.inscricao_municipal ?? undefined,
    codigo_opcao_simples_nacional: 2, // 2 = MEI
    regime_especial_tributacao: 0,
    // Tomador
    ...(doc.length === 14 ? { cnpj_tomador: doc } : doc.length === 11 ? { cpf_tomador: doc } : {}),
    razao_social_tomador: cliente?.nome,
    email_tomador: cliente?.email ?? undefined,
    telefone_tomador: cliente?.telefone ?? undefined,
    codigo_municipio_tomador: cliente?.codigo_municipio ?? undefined,
    cep_tomador: cliente?.cep ?? undefined,
    logradouro_tomador: cliente?.logradouro ?? undefined,
    numero_tomador: cliente?.numero ?? undefined,
    bairro_tomador: cliente?.bairro ?? undefined,
    // Serviço
    codigo_municipio_prestacao: empresa.codigo_municipio,
    codigo_tributacao_nacional_iss: nota.codigoServico,
    descricao_servico: nota.descricao,
    valor_servico: Number(nota.valor.toFixed(2)),
    tributacao_iss: 1,
    tipo_retencao_iss: 1,
  };
}

export async function emitirNfse(referencia: string, payload: object): Promise<RespostaNfse> {
  const res = await fetch(`${base()}/v2/nfsen?ref=${encodeURIComponent(referencia)}`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    return { ...normalizar(json), status: 'erro', mensagem: json?.mensagem ?? `HTTP ${res.status}` };
  }
  return normalizar(json);
}

export async function consultarNfse(referencia: string): Promise<RespostaNfse> {
  const res = await fetch(`${base()}/v2/nfsen/${encodeURIComponent(referencia)}`, {
    headers: headers(),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  return normalizar(json);
}

export async function cancelarNfse(referencia: string, justificativa: string): Promise<RespostaNfse> {
  const res = await fetch(`${base()}/v2/nfsen/${encodeURIComponent(referencia)}`, {
    method: 'DELETE',
    headers: headers(),
    body: JSON.stringify({ justificativa }),
    cache: 'no-store',
  });
  const json = await res.json().catch(() => ({}));
  return normalizar(json);
}
