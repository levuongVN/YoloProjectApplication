\set ON_ERROR_STOP on

-- Run only on a disposable Supabase database with the three migrations through Phase 5.
-- Both scenarios use the release migrations and roll back every change.
begin;
\ir ../supabase/migrations/20261214003044_phase722_private_avatars.sql
\ir ../supabase/migrations/20261214003630_phase722_history_metadata.sql
do $$
begin
  if not exists (
    select 1 from storage.buckets where id = 'profile-avatars' and not public
      and file_size_limit = 524288 and allowed_mime_types = array['image/jpeg']
  ) or not has_column_privilege('tomatocare_runtime', 'public.predictions', 'personal_note', 'UPDATE')
    or has_column_privilege('authenticated', 'public.predictions', 'personal_note', 'UPDATE') then
    raise exception 'Unexpected schema or privileges on clean install';
  end if;
end $$;
rollback;

begin;
insert into auth.users (id, email)
values ('72200000-0000-4000-8000-000000000003', 'phase722-upgrade@example.test');
insert into public.predictions (id, user_id, model_id, mode, status, inference_time_ms,
  predicted_class, confidence, detections, image_path)
select '72200000-0000-4000-8000-000000000004', '72200000-0000-4000-8000-000000000003',
  id, 'model', 'completed', 123, 'healthy', .87,
  '[{"ClassName":"healthy","Confidence":0.87,"Box":[0.1,0.1,0.8,0.8]}]'::jsonb,
  '72200000-0000-4000-8000-000000000003/72200000-0000-4000-8000-000000000004/original.jpg'
from public.ai_models where version = 'fp32-500087cc5768' and task_type = 'detection';
create temporary table before_phase722 as
select * from public.predictions where id = '72200000-0000-4000-8000-000000000004';

\ir ../supabase/migrations/20261214003044_phase722_private_avatars.sql
\ir ../supabase/migrations/20261214003630_phase722_history_metadata.sql
do $$
begin
  if not exists (
    select 1 from public.predictions new
    join before_phase722 old using (id)
    where new.title is null and new.personal_note is null
      and to_jsonb(new) - array['title','personal_note'] = to_jsonb(old)
  ) then
    raise exception 'Historical prediction changed during upgrade';
  end if;
end $$;
rollback;
