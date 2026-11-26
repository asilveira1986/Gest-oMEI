-- =====================================================================
-- Gestão MEI - schema inicial
-- Multiempresa com RLS: cada usuário só enxerga as empresas onde é membro
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Empresas e membros
-- ---------------------------------------------------------------------
create table public.empresas (
  id                  uuid primary key default gen_random_uuid(),
  nome                text not null,
  cnpj                text unique,
  atividade           text not null default 'servico'
                      check (atividade in ('servico', 'comercio', 'ambos')),
  codigo_municipio    text,            -- código IBGE (7 dígitos), exigido na NFS-e
  inscricao_municipal text,
  data_abertura       date,            -- usado no limite proporcional do 1º ano
  email               text,
  telefone            text,
  created_at          timestamptz not null default now()
);

create table public.membros (
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  papel      text not null default 'dono' check (papel in ('dono', 'contador', 'operador')),
  created_at timestamptz not null default now(),
  primary key (empresa_id, user_id)
);
create index on public.membros (user_id);

create or replace function public.is_membro(p_empresa uuid)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.membros m
    where m.empresa_id = p_empresa and m.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- Limite de faturamento do MEI por ano (LC 238/2026)
-- ---------------------------------------------------------------------
create table public.limites_mei (
  ano    int primary key,
  limite numeric(12,2) not null
);
insert into public.limites_mei (ano, limite) values
  (2018, 81000), (2026, 81000), (2027, 110000), (2028, 140000);

-- ---------------------------------------------------------------------
-- Cadastros
-- ---------------------------------------------------------------------
create table public.clientes (
  id           uuid primary key default gen_random_uuid(),
  empresa_id   uuid not null references public.empresas(id) on delete cascade,
  tipo_pessoa  text not null default 'PF' check (tipo_pessoa in ('PF', 'PJ')),
  nome         text not null,
  documento    text,               -- CPF ou CNPJ (só dígitos)
  email        text,
  telefone     text,
  codigo_municipio text,
  logradouro   text,
  numero       text,
  bairro       text,
  cep          text,
  uf           text,
  observacoes  text,
  ativo        boolean not null default true,
  created_at   timestamptz not null default now()
);
create index on public.clientes (empresa_id, nome);

create table public.fornecedores (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas(id) on delete cascade,
  nome        text not null,
  documento   text,
  telefone    text,
  email       text,
  created_at  timestamptz not null default now()
);
create index on public.fornecedores (empresa_id, nome);

create table public.categorias (
  id          uuid primary key default gen_random_uuid(),
  empresa_id  uuid not null references public.empresas(id) on delete cascade,
  nome        text not null,
  tipo        text not null check (tipo in ('receita', 'despesa')),
  unique (empresa_id, nome, tipo)
);

-- ---------------------------------------------------------------------
-- Notas fiscais
-- ---------------------------------------------------------------------
create table public.notas_fiscais (
  id                uuid primary key default gen_random_uuid(),
  empresa_id        uuid not null references public.empresas(id) on delete cascade,
  cliente_id        uuid references public.clientes(id) on delete set null,
  tipo              text not null default 'NFSE' check (tipo in ('NFSE', 'NFE', 'NFCE')),
  status            text not null default 'rascunho'
                    check (status in ('rascunho', 'processando', 'autorizada', 'erro', 'cancelada')),
  referencia        text not null unique,   -- "ref" enviada ao provedor de emissão
  descricao_servico text not null,
  codigo_servico    text,                    -- código de tributação nacional (cTribNac)
  valor             numeric(12,2) not null check (valor > 0),
  numero            text,
  chave_acesso      text,
  url_pdf           text,
  url_xml           text,
  mensagem_erro     text,
  resposta_provedor jsonb,
  emitida_em        timestamptz,
  created_at        timestamptz not null default now()
);
create index on public.notas_fiscais (empresa_id, created_at desc);

-- ---------------------------------------------------------------------
-- Financeiro
-- ---------------------------------------------------------------------
create table public.contas_receber (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references public.empresas(id) on delete cascade,
  cliente_id       uuid references public.clientes(id) on delete set null,
  categoria_id     uuid references public.categorias(id) on delete set null,
  nota_fiscal_id   uuid references public.notas_fiscais(id) on delete set null,
  descricao        text not null,
  valor            numeric(12,2) not null check (valor > 0),
  vencimento       date not null,
  pago_em          date,
  valor_pago       numeric(12,2),
  forma_pagamento  text check (forma_pagamento in ('pix', 'boleto', 'dinheiro', 'cartao', 'transferencia', 'outro')),
  recorrencia      text check (recorrencia in ('mensal')),
  created_at       timestamptz not null default now()
);
create index on public.contas_receber (empresa_id, vencimento);
create index on public.contas_receber (empresa_id, pago_em);

create table public.contas_pagar (
  id               uuid primary key default gen_random_uuid(),
  empresa_id       uuid not null references public.empresas(id) on delete cascade,
  fornecedor_id    uuid references public.fornecedores(id) on delete set null,
  categoria_id     uuid references public.categorias(id) on delete set null,
  descricao        text not null,
  valor            numeric(12,2) not null check (valor > 0),
  vencimento       date not null,
  pago_em          date,
  valor_pago       numeric(12,2),
  recorrencia      text check (recorrencia in ('mensal')),
  despesa_pessoal  boolean not null default false,  -- ajuda a separar PF x PJ
  created_at       timestamptz not null default now()
);
create index on public.contas_pagar (empresa_id, vencimento);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.empresas       enable row level security;
alter table public.membros        enable row level security;
alter table public.limites_mei    enable row level security;
alter table public.clientes       enable row level security;
alter table public.fornecedores   enable row level security;
alter table public.categorias     enable row level security;
alter table public.notas_fiscais  enable row level security;
alter table public.contas_receber enable row level security;
alter table public.contas_pagar   enable row level security;

create policy "empresa: membros leem"      on public.empresas for select using (public.is_membro(id));
create policy "empresa: membros atualizam" on public.empresas for update using (public.is_membro(id)) with check (public.is_membro(id));

create policy "membros: ver os da minha empresa" on public.membros
  for select using (user_id = auth.uid() or public.is_membro(empresa_id));

create policy "limites: leitura pública" on public.limites_mei for select using (true);

do $$
declare t text;
begin
  foreach t in array array['clientes','fornecedores','categorias','notas_fiscais','contas_receber','contas_pagar']
  loop
    execute format(
      'create policy "%1$s: acesso por empresa" on public.%1$I for all
         using (public.is_membro(empresa_id)) with check (public.is_membro(empresa_id))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- Funções de negócio
-- ---------------------------------------------------------------------

-- Cria a empresa + vínculo do usuário como dono + categorias padrão
create or replace function public.criar_empresa(
  p_nome text,
  p_cnpj text default null,
  p_atividade text default 'servico',
  p_data_abertura date default null,
  p_codigo_municipio text default null
) returns uuid
language plpgsql security definer set search_path = public
as $$
declare v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Usuário não autenticado';
  end if;

  insert into empresas (nome, cnpj, atividade, data_abertura, codigo_municipio)
  values (p_nome, nullif(regexp_replace(coalesce(p_cnpj, ''), '\D', '', 'g'), ''),
          coalesce(p_atividade, 'servico'), p_data_abertura, nullif(p_codigo_municipio, ''))
  returning id into v_id;

  insert into membros (empresa_id, user_id, papel) values (v_id, auth.uid(), 'dono');

  insert into categorias (empresa_id, nome, tipo)
  select v_id, n, t from (values
    ('Prestação de serviço', 'receita'),
    ('Venda de produto',     'receita'),
    ('Outras receitas',      'receita'),
    ('DAS-MEI',              'despesa'),
    ('Aluguel',              'despesa'),
    ('Internet e telefone',  'despesa'),
    ('Material / insumos',   'despesa'),
    ('Transporte',           'despesa'),
    ('Marketing',            'despesa'),
    ('Outras despesas',      'despesa')
  ) as x(n, t);

  return v_id;
end $$;

revoke execute on function public.criar_empresa(text, text, text, date, text) from public, anon;
grant  execute on function public.criar_empresa(text, text, text, date, text) to authenticated;

-- Termômetro do limite do MEI (regime de caixa: considera o que foi recebido no ano)
create or replace function public.faturamento_mei(p_empresa uuid, p_ano int default null)
returns table (
  ano int,
  faturado numeric,
  limite numeric,
  limite_proporcional numeric,
  limite_tolerancia numeric,   -- até 20% acima: segue MEI até dezembro, com DAS complementar
  percentual numeric
)
language sql stable security invoker set search_path = public
as $$
  with params as (
    select coalesce(p_ano, extract(year from current_date)::int) as a
  ),
  emp as (
    select e.data_abertura from empresas e where e.id = p_empresa
  ),
  lim as (
    select coalesce(
      (select l.limite from limites_mei l, params where l.ano = params.a),
      (select l.limite from limites_mei l, params where l.ano <= params.a order by l.ano desc limit 1)
    ) as valor
  ),
  meses as (
    select case
      when emp.data_abertura is not null and extract(year from emp.data_abertura)::int = params.a
        then 13 - extract(month from emp.data_abertura)::int   -- fração de mês conta como mês inteiro
      else 12 end as m
    from emp, params
  ),
  fat as (
    select coalesce(sum(coalesce(cr.valor_pago, cr.valor)), 0) as total
    from contas_receber cr, params
    where cr.empresa_id = p_empresa
      and cr.pago_em is not null
      and extract(year from cr.pago_em)::int = params.a
  )
  select
    params.a,
    fat.total,
    lim.valor,
    round(lim.valor / 12 * meses.m, 2),
    round(lim.valor / 12 * meses.m * 1.2, 2),
    round(fat.total / nullif(lim.valor / 12 * meses.m, 0) * 100, 1)
  from params, lim, meses, fat;
$$;

-- Relatório Mensal de Receitas Brutas (com e sem nota fiscal)
create or replace function public.receitas_mensais(p_empresa uuid, p_ano int default null)
returns table (mes int, com_nota numeric, sem_nota numeric, total numeric)
language sql stable security invoker set search_path = public
as $$
  select
    m.mes,
    coalesce(sum(coalesce(cr.valor_pago, cr.valor)) filter (where nf.status = 'autorizada'), 0),
    coalesce(sum(coalesce(cr.valor_pago, cr.valor)) filter (where nf.status is distinct from 'autorizada'), 0),
    coalesce(sum(coalesce(cr.valor_pago, cr.valor)), 0)
  from generate_series(1, 12) as m(mes)
  left join contas_receber cr
    on cr.empresa_id = p_empresa
   and cr.pago_em is not null
   and extract(year from cr.pago_em)::int = coalesce(p_ano, extract(year from current_date)::int)
   and extract(month from cr.pago_em)::int = m.mes
  left join notas_fiscais nf on nf.id = cr.nota_fiscal_id
  group by m.mes
  order by m.mes;
$$;
