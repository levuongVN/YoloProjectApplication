-- Run with psql on the isolated test database as the migration owner.
begin;
insert into auth.users (id, raw_user_meta_data, created_at) values
  ('0645fd2b-9089-4368-a6a7-d92c9b2b9e81', '{"full_name":"A","role":"admin"}', now()),
  ('0645fd2b-9089-4368-a6a7-d92c9b2b9e82', '{"full_name":"B"}', now()),
  ('0645fd2b-9089-4368-a6a7-d92c9b2b9e83', '{"full_name":"Admin test"}', now());
update public.profiles set role = 'admin' where id = '0645fd2b-9089-4368-a6a7-d92c9b2b9e83';

set local role anon;
do $$
begin
  if has_table_privilege(current_user, 'public.diseases', 'select') then
    raise exception 'anon unexpectedly has direct read permission';
  end if;
end $$;
reset role;

set local role authenticated;
do $$
begin
  if has_table_privilege(current_user, 'public.profiles', 'select,insert,update,delete') then
    raise exception 'authenticated unexpectedly has direct table permissions';
  end if;
end $$;
reset role;

set local role tomatocare_runtime;
select set_config('tomatocare.subject', '0645fd2b-9089-4368-a6a7-d92c9b2b9e81', true);
do $$
declare
  model uuid;
begin
  if (select count(*) from public.profiles) <> 1 or
     (select role from public.profiles) <> 'user' then
    raise exception 'user sees another profile or signup metadata changed role';
  end if;
  begin
    update public.profiles set role = 'admin';
    raise exception 'role update should have been denied';
  exception when insufficient_privilege then null;
  end;
  update public.profiles set full_name = 'Updated A' where id = tomatocare_private.subject();
  select id into strict model from public.ai_models where model_name = 'Mock Tomato Leaf';
  begin
    insert into public.predictions (id,user_id,model_id,image_path,inference_time_ms,mode)
      values ('0645fd2b-9089-4368-a6a7-d92c9b2b9e90','0645fd2b-9089-4368-a6a7-d92c9b2b9e82',model,
      '0645fd2b-9089-4368-a6a7-d92c9b2b9e82/0645fd2b-9089-4368-a6a7-d92c9b2b9e90/original.jpg',0,'mock');
    raise exception 'cross-account prediction insert should have been denied';
  exception when insufficient_privilege then null;
  end;
  insert into public.predictions (id,user_id,model_id,image_path,predicted_class,confidence,inference_time_ms,mode)
    values ('0645fd2b-9089-4368-a6a7-d92c9b2b9e90',tomatocare_private.subject(),model,
    '0645fd2b-9089-4368-a6a7-d92c9b2b9e81/0645fd2b-9089-4368-a6a7-d92c9b2b9e90/original.jpg','early_blight',0.87,0,'mock');
  update public.predictions set status = 'completed' where id = '0645fd2b-9089-4368-a6a7-d92c9b2b9e90';
  insert into public.feedbacks (prediction_id,user_id,is_correct)
    values ('0645fd2b-9089-4368-a6a7-d92c9b2b9e90',tomatocare_private.subject(),true);
end $$;

select set_config('tomatocare.subject', '0645fd2b-9089-4368-a6a7-d92c9b2b9e82', true);
do $$
begin
  if exists (select 1 from public.predictions) or exists (select 1 from public.feedbacks) then
    raise exception 'user B sees user A records';
  end if;
  delete from public.predictions where id = '0645fd2b-9089-4368-a6a7-d92c9b2b9e90';
  if found then raise exception 'user B deleted user A prediction'; end if;
  begin
    insert into public.feedbacks (prediction_id,user_id,is_correct)
      values ('0645fd2b-9089-4368-a6a7-d92c9b2b9e90',tomatocare_private.subject(),false);
    raise exception 'user B wrote feedback for user A';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('tomatocare.subject', '0645fd2b-9089-4368-a6a7-d92c9b2b9e83', true);
do $$
begin
  if not tomatocare_private.is_admin() or (select count(*) from public.predictions) <> 1 then
    raise exception 'admin RLS did not allow legitimate statistics';
  end if;
  update public.diseases set is_published = false where class_name = 'early_blight';
end $$;

select set_config('tomatocare.subject', '', true);
do $$
begin
  if exists (select 1 from public.profiles) or exists (select 1 from public.predictions) or
     exists (select 1 from public.diseases where class_name = 'early_blight') then
    raise exception 'guest runtime read private or unpublished data';
  end if;
end $$;
reset role;
rollback;
