-- Catálogo de serviços. Funciona como modelo: ao usar um serviço em orçamento ou nota, os dados
-- são copiados para o documento (sem vínculo), então editar ou excluir o serviço não altera o que já foi emitido.
create table public.servicos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.empresas(id) on delete cascade,
  nome           text not null,
  descricao      text,             -- texto padrão para a nota/orçamento (se vazio, usa o nome)
  valor_padrao   numeric(12,2) check (valor_padrao is null or valor_padrao >= 0),
  codigo_servico text,             -- código de tributação nacional (6 dígitos)
  ativo          boolean not null default true,
  created_at     timestamptz not null default now()
);
create unique index servicos_nome_unico on public.servicos (empresa_id, lower(nome));

alter table public.servicos enable row level security;
create policy "servicos: acesso por empresa" on public.servicos for all
  using (public.is_membro(empresa_id)) with check (public.is_membro(empresa_id));

grant select, insert, update, delete on public.servicos to authenticated;
grant all on public.servicos to service_role;
