\set ON_ERROR_STOP on

-- Disposable local Supabase only. All records and state changes roll back.
begin;
insert into auth.users(id, created_at)
values ('722a0000-0000-4000-8000-000000000001', now()), ('722a0000-0000-4000-8000-000000000002', now());
insert into auth.sessions(id, user_id)
values ('722a0000-0000-4000-8000-000000000003', '722a0000-0000-4000-8000-000000000001'),
       ('722a0000-0000-4000-8000-000000000004', '722a0000-0000-4000-8000-000000000002');
update public.profiles set role = 'admin' where id = '722a0000-0000-4000-8000-000000000001';
insert into public.predictions (id, user_id, model_id, mode, status, inference_time_ms, image_path)
select '722a0000-0000-4000-8000-000000000005', '722a0000-0000-4000-8000-000000000001',
  id, 'mock', 'completed', 0,
  '722a0000-0000-4000-8000-000000000001/722a0000-0000-4000-8000-000000000005/original.jpg'
from public.ai_models where version = 'mock-0.3';
insert into public.feedbacks (prediction_id, user_id, is_correct)
values ('722a0000-0000-4000-8000-000000000005', '722a0000-0000-4000-8000-000000000001', true);
insert into tomatocare_private.prediction_receipts (id, user_id, expires_at)
values ('722a0000-0000-4000-8000-000000000006', '722a0000-0000-4000-8000-000000000001',
  now() + interval '5 minutes');

set local role tomatocare_runtime;
select set_config('tomatocare.subject', '722a0000-0000-4000-8000-000000000001', true);
do $$
begin
  if not tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000003')
    or tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000004')
    or not tomatocare_private.is_admin() then
    raise exception 'Unexpected access decision for active subject';
  end if;
  if has_column_privilege(current_user, 'public.profiles', 'lifecycle_state', 'UPDATE')
    or has_column_privilege(current_user, 'public.profiles', 'lifecycle_changed_at', 'UPDATE')
    or has_column_privilege(current_user, 'public.profiles', 'role', 'UPDATE')
    or has_function_privilege(current_user, 'tomatocare_private.has_active_account_session(uuid,uuid)', 'EXECUTE') then
    raise exception 'Runtime can change role or state, or run arbitrary session lookup';
  end if;
end $$;
reset role;

update public.profiles
set lifecycle_state = 'deleting', lifecycle_changed_at = now()
where id = '722a0000-0000-4000-8000-000000000001';
set local role tomatocare_runtime;
do $$
begin
  if tomatocare_private.account_session_is_active('722a0000-0000-4000-8000-000000000003')
    or tomatocare_private.is_admin() then
    raise exception 'Deleting account retained access';
  end if;
  update public.profiles set full_name = 'Test'
  where id = '722a0000-0000-4000-8000-000000000001';
  if found then raise exception 'Deleting account updated profile through runtime'; end if;
  update public.predictions set title = 'Test'
  where id = '722a0000-0000-4000-8000-000000000005';
  if found then raise exception 'Deleting account updated prediction through runtime'; end if;
  update public.feedbacks set is_correct = false
  where prediction_id = '722a0000-0000-4000-8000-000000000005';
  if found then raise exception 'Deleting account updated feedback through runtime'; end if;
  if exists (
    select 1 from tomatocare_private.prediction_receipts
    where id = '722a0000-0000-4000-8000-000000000006'
  ) then raise exception 'Deleting account read receipt claim through runtime'; end if;
  begin
    insert into tomatocare_private.prediction_receipts (id, user_id, expires_at)
    values ('722a0000-0000-4000-8000-000000000007', '722a0000-0000-4000-8000-000000000001',
      now() + interval '5 minutes');
    raise exception 'Deleting account inserted receipt claim through runtime';
  exception when insufficient_privilege then
    null;
  end;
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
    or has_column_privilege(current_user, 'public.profiles', 'lifecycle_state', 'SELECT') then
    raise exception 'Browser can inspect private account state';
  end if;
end $$;
reset role;
rollback;
