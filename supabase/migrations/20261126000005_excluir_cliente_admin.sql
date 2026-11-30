-- Exclusão de cliente com histórico, restrita ao dono da empresa.
--  p_apagar_vinculos = false: o cliente sai; contas, notas e orçamentos ficam sem cliente.
--  p_apagar_vinculos = true : apaga também as contas a receber e os orçamentos do cliente e as notas
--                             em rascunho/erro. Notas autorizadas, em processamento ou canceladas
--                             são documentos fiscais e nunca são apagadas (só ficam sem cliente).
-- Tudo na mesma transação.
create or replace function public.excluir_cliente_admin(p_cliente uuid, p_apagar_vinculos boolean default false)
returns jsonb
language plpgsql security invoker set search_path = public
as $$
declare
  c clientes%rowtype;
  v_contas int := 0;
  v_orcamentos int := 0;
  v_notas_apagadas int := 0;
  v_notas_mantidas int := 0;
  v_contas_mantidas int := 0;
begin
  select * into c from clientes where id = p_cliente for update;
  if not found then raise exception 'Cliente não encontrado'; end if;

  if not exists (
    select 1 from membros m
     where m.empresa_id = c.empresa_id and m.user_id = auth.uid() and m.papel = 'dono'
  ) then
    raise exception 'Apenas o administrador (dono) da empresa pode excluir um cliente com histórico';
  end if;

  if p_apagar_vinculos then
    with d as (delete from contas_receber where cliente_id = c.id returning 1) select count(*) into v_contas from d;
    with d as (delete from orcamentos where cliente_id = c.id returning 1) select count(*) into v_orcamentos from d;
    with d as (delete from notas_fiscais where cliente_id = c.id and status in ('rascunho', 'erro') returning 1)
      select count(*) into v_notas_apagadas from d;
  end if;

  select count(*) into v_notas_mantidas from notas_fiscais where cliente_id = c.id;
  select count(*) into v_contas_mantidas from contas_receber where cliente_id = c.id;

  delete from clientes where id = c.id;

  return jsonb_build_object(
    'nome', c.nome,
    'contas_apagadas', v_contas, 'orcamentos_apagados', v_orcamentos, 'notas_apagadas', v_notas_apagadas,
    'contas_mantidas', v_contas_mantidas, 'notas_mantidas', v_notas_mantidas
  );
end $$;

revoke execute on function public.excluir_cliente_admin(uuid, boolean) from public, anon;
grant  execute on function public.excluir_cliente_admin(uuid, boolean) to authenticated;
