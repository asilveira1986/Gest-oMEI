import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { mapearStatus } from '@/lib/nfse/focus';

/**
 * Webhook de status da NFS-e.
 * Cadastre no provedor a URL: https://SEU-APP.up.railway.app/api/webhooks/nfse?secret=WEBHOOK_SECRET
 */
export async function POST(request: NextRequest) {
  if (request.nextUrl.searchParams.get('secret') !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ erro: 'não autorizado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const ref: string | undefined = body?.ref ?? body?.referencia;
  if (!ref) return NextResponse.json({ erro: 'ref ausente' }, { status: 400 });

  const status = mapearStatus(body.status);
  const supabase = createAdminClient();
  const { error } = await supabase
    .from('notas_fiscais')
    .update({
      status,
      numero: body.numero ?? body.numero_nfse ?? null,
      url_pdf: body.url_danfse ?? body.url ?? null,
      url_xml: body.caminho_xml_nota_fiscal ?? null,
      mensagem_erro: status === 'erro' ? body.mensagem ?? 'Erro na autorização' : null,
      resposta_provedor: body,
      ...(status === 'autorizada' ? { emitida_em: new Date().toISOString() } : {}),
    })
    .eq('referencia', ref);

  if (error) return NextResponse.json({ erro: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
