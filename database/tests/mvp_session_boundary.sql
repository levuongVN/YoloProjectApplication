\set ON_ERROR_STOP on

-- Disposable local Supabase only. All records and state changes roll back.
begin;
insert into auth.users(id, created_at)
values ('722a0000-0000-4000-8000-000000000001', now()), ('722a0000-0000-4000-8000-000000000002', now());
insert into auth.sessions(id, user_id)
values ('722a0000-0000-4000-8000-000000000003', '722a0000-0000-4000-8000-000000000001'),
       ('722a0000-0000-4000-8000-000000000004', '722a0000-0000-4000-8000-000000000002');
update public.profiles set role = 'admin' where id = '722a0000-0000-4000-8000-000000000001';
set local role tomatocare_runtime;
select set_config('tomatocare.subject', '722a0000-0000-4000-8000-000000000001', true);
do $$
begin
  if not tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000003')
    or tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000004')
    or not tomatocare_private.is_admin() then
    raise exception 'Unexpected access decision for active subject';
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'role', 'UPDATE')
    or has_function_privilege(current_user, 'tomatocare_private.has_active_account_session(uuid,uuid)', 'EXECUTE') then
    raise exception 'Runtime can change role or run arbitrary account lookup';
  end if;
end $$;
reset role;

update auth.users set banned_until = now() + interval '1 hour' where id = '722a0000-0000-4000-8000-000000000001';
set local role tomatocare_runtime;
do $$
begin
  if tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000003') then
    raise exception 'Banned account retained access';
  end if;
end $$;
reset role;

update auth.users set banned_until = null where id = '722a0000-0000-4000-8000-000000000001';
delete from auth.sessions where id = '722a0000-0000-4000-8000-000000000003';
set local role tomatocare_runtime;
do $$
begin
  if tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000003') then
    raise exception 'Revoked session retained access';
  end if;
end $$;
reset role;

set local role authenticated;
do $$
begin
  if has_schema_privilege(current_user, 'tomatocare_private', 'USAGE')
    or exists (
      select 1 from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'tomatocare_private' and p.proname = 'account_session_is_active'
        and has_function_privilege(current_user, p.oid, 'EXECUTE')
    )
    or has_table_privilege(current_user, 'public.profiles', 'SELECT') then
    raise exception 'Browser can inspect profiles or call the runtime session check';
  end if;
end $$;
reset role;
rollback;
