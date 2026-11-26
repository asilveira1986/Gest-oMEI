-- Orçamentos -> venda (contas a receber) -> nota

create table public.orcamentos (
  id             uuid primary key default gen_random_uuid(),
  empresa_id     uuid not null references public.empresas(id) on delete cascade,
  cliente_id     uuid references public.clientes(id) on delete set null,
  numero         int not null,
  titulo         text not null,
  observacoes    text,
  validade       date,
  desconto       numeric(12,2) not null default 0 check (desconto >= 0),
  codigo_servico text,  -- código de tributação nacional, usado ao preparar a nota
  status         text not null default 'rascunho'
                 check (status in ('rascunho', 'enviado', 'aprovado', 'recusado', 'convertido')),
  created_at     timestamptz not null default now(),
  unique (empresa_id, numero)
);

create table public.orcamento_itens (
  id             uuid primary key default gen_random_uuid(),
  orcamento_id   uuid not null references public.orcamentos(id) on delete cascade,
  empresa_id     uuid not null references public.empresas(id) on delete cascade,
  descricao      text not null,
  quantidade     numeric(12,3) not null default 1 check (quantidade > 0),
  valor_unitario numeric(12,2) not null check (valor_unitario >= 0),
  created_at     timestamptz not null default now()
);
create index on public.orcamento_itens (orcamento_id);

alter table public.contas_receber add column orcamento_id uuid references public.orcamentos(id) on delete set null;
alter table public.notas_fiscais  add column orcamento_id uuid references public.orcamentos(id) on delete set null;

-- Numeração sequencial por empresa
create or replace function public.orcamentos_numerar() returns trigger
language plpgsql set search_path = public as $$
begin
  new.numero := coalesce((select max(numero) from orcamentos where empresa_id = new.empresa_id), 0) + 1;
  return new;
end $$;
create trigger orcamentos_numerar before insert on public.orcamentos
  for each row execute function public.orcamentos_numerar();

-- RLS
alter table public.orcamentos      enable row level security;
alter table public.orcamento_itens enable row level security;

create policy "orcamentos: acesso por empresa" on public.orcamentos for all
  using (public.is_membro(empresa_id)) with check (public.is_membro(empresa_id));

-- O item só pode apontar para um orçamento da mesma empresa
create policy "orcamento_itens: acesso por empresa" on public.orcamento_itens for all
  using (public.is_membro(empresa_id))
  with check (
    public.is_membro(empresa_id)
    and exists (select 1 from public.orcamentos o where o.id = orcamento_id and o.empresa_id = orcamento_itens.empresa_id)
  );

grant select, insert, update, delete on public.orcamentos, public.orcamento_itens to authenticated;
grant all on public.orcamentos, public.orcamento_itens to service_role;

-- Converte um orçamento aprovado em venda: cria as parcelas a receber e,
-- opcionalmente, o rascunho da nota (gov.br). Tudo na mesma transação.
create or replace function public.converter_orcamento(
  p_orcamento uuid,
  p_vencimento date,
  p_parcelas int default 1,
  p_preparar_nota boolean default false
) returns uuid
language plpgsql security invoker set search_path = public
as $$
declare
  o orcamentos%rowtype;
  v_total numeric;
  v_parcela numeric;
  v_categoria uuid;
  v_nota uuid;
  i int;
begin
  select * into o from orcamentos where id = p_orcamento for update;
  if not found then raise exception 'Orçamento não encontrado'; end if;
  if o.status <> 'aprovado' then raise exception 'Só é possível converter um orçamento aprovado'; end if;
  if o.cliente_id is null then raise exception 'Informe o cliente do orçamento antes de converter'; end if;
  if p_parcelas < 1 or p_parcelas > 48 then raise exception 'Parcelas deve ficar entre 1 e 48'; end if;

  select coalesce(sum(round(quantidade * valor_unitario, 2)), 0) - o.desconto into v_total
    from orcamento_itens where orcamento_id = o.id;
  if v_total <= 0 then raise exception 'O total do orçamento precisa ser maior que zero'; end if;

  select id into v_categoria from categorias
   where empresa_id = o.empresa_id and tipo = 'receita' and nome = 'Prestação de serviço' limit 1;

  v_parcela := floor(v_total / p_parcelas * 100) / 100;
  for i in 1..p_parcelas loop
    insert into contas_receber (empresa_id, cliente_id, categoria_id, descricao, valor, vencimento, orcamento_id)
    values (
      o.empresa_id, o.cliente_id, v_categoria,
      'Orçamento #' || o.numero || ' - ' || o.titulo || case when p_parcelas > 1 then ' (' || i || '/' || p_parcelas || ')' else '' end,
      case when i = p_parcelas then v_total - v_parcela * (p_parcelas - 1) else v_parcela end,
      (p_vencimento + ((i - 1) * interval '1 month'))::date,
      o.id
    );
  end loop;

  if p_preparar_nota then
    insert into notas_fiscais (empresa_id, cliente_id, origem, referencia, descricao_servico, codigo_servico, valor, status, orcamento_id)
    values (o.empresa_id, o.cliente_id, 'govbr',
            'govbr-' || left(o.empresa_id::text, 8) || '-orc' || o.numero || '-' || (extract(epoch from clock_timestamp()) * 1000)::bigint,
            o.titulo, o.codigo_servico, v_total, 'rascunho', o.id)
    returning id into v_nota;
    update contas_receber set nota_fiscal_id = v_nota where orcamento_id = o.id;
  end if;

  update orcamentos set status = 'convertido' where id = o.id;
  return o.id;
end $$;

revoke execute on function public.converter_orcamento(uuid, date, int, boolean) from public, anon;
grant  execute on function public.converter_orcamento(uuid, date, int, boolean) to authenticated;
