-- Origem da nota: 'focus' (emissão automática via provedor) ou 'govbr'
-- (emitida manualmente no Emissor Nacional com login gov.br e registrada aqui).
alter table public.notas_fiscais
  add column origem text not null default 'focus' check (origem in ('focus', 'govbr'));

-- Impede registrar duas vezes a mesma nota na mesma empresa
create unique index notas_fiscais_chave_unica
  on public.notas_fiscais (empresa_id, chave_acesso) where chave_acesso is not null;
