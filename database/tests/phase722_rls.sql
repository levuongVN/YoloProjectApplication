-- Disposable local database only. End state is a rollback.
begin;
insert into auth.users (id, created_at) values
 ('72200000-0000-4000-8000-000000000001', now()), ('72200000-0000-4000-8000-000000000002', now());
insert into public.predictions (id, user_id, model_id, mode, status, inference_time_ms, image_path)
select '72200000-0000-4000-8000-000000000003', '72200000-0000-4000-8000-000000000001', id, 'mock', 'completed', 0,
  '72200000-0000-4000-8000-000000000001/72200000-0000-4000-8000-000000000003/original.jpg'
from public.ai_models where version = 'mock-0.3';
set local role tomatocare_runtime;
select set_config('tomatocare.subject','72200000-0000-4000-8000-000000000001',true);
do $$
begin
  update public.predictions set title = 'Lá tầng dưới', personal_note = 'Fixture'
    where id = '72200000-0000-4000-8000-000000000003';
  if not found then raise exception 'owner metadata update denied'; end if;
  if has_column_privilege(current_user,'public.predictions','confidence','update') then
    raise exception 'runtime can update original confidence';
  end if;
end $$;
select set_config('tomatocare.subject','72200000-0000-4000-8000-000000000002',true);
do $$
begin
  update public.predictions set title = 'Denied' where id = '72200000-0000-4000-8000-000000000003';
  if found then raise exception 'foreign metadata update succeeded'; end if;
  if exists (select 1 from public.predictions where id = '72200000-0000-4000-8000-000000000003')
    then raise exception 'foreign metadata visible'; end if;
end $$;
reset role;
set local role authenticated;
do $$
begin
  if has_column_privilege(current_user,'public.predictions','personal_note','select')
    then raise exception 'browser role can read business metadata'; end if;
end $$;
reset role;
rollback;
