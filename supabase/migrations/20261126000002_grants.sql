-- Privilégios explícitos para os papéis da API (PostgREST).
-- Sem isso, o Supabase novo nega acesso às tabelas (42501) mesmo com RLS correta,
-- e anon/authenticated ficam com TRUNCATE/REFERENCES/TRIGGER, que ignoram a RLS.

revoke all on all tables in schema public from anon, authenticated;

-- App autenticado: só o que as políticas já permitem
grant select, update on public.empresas to authenticated;
grant select         on public.membros  to authenticated;
grant select         on public.limites_mei to authenticated;
grant select, insert, update, delete on
  public.clientes, public.fornecedores, public.categorias,
  public.notas_fiscais, public.contas_receber, public.contas_pagar
  to authenticated;

-- Servidor (webhook com a service role)
grant all on all tables in schema public to service_role;

-- Tabelas futuras não herdam privilégios abertos
alter default privileges in schema public revoke all on tables from anon, authenticated;
