create role tomatocare_runtime nologin nobypassrls;
create schema tomatocare_private;
revoke all on schema tomatocare_private from public, anon, authenticated;
grant usage on schema tomatocare_private, public to tomatocare_runtime;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (length(full_name) <= 150),
  avatar_url text check (length(avatar_url) <= 2048),
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.diseases (
  id uuid primary key default gen_random_uuid(),
  class_name text not null unique check (class_name ~ '^[a-z0-9_-]{1,100}$'),
  display_name_vi text not null check (length(display_name_vi) between 1 and 150),
  display_name_en text not null check (length(display_name_en) between 1 and 150),
  category text not null default 'other' check (category in ('fungal','oomycete','bacterial','viral','healthy','pest','other')),
  description text not null check (length(description) between 1 and 5000),
  symptoms text[] not null default '{}',
  causes text[] not null default '{}',
  conditions text[] not null default '{}',
  treatment text[] not null default '{}',
  prevention text[] not null default '{}',
  image_url text check (length(image_url) <= 2048),
  reference_sources jsonb not null default '[]' check (
    case when jsonb_typeof(reference_sources) = 'array'
      then not is_published or jsonb_array_length(reference_sources) > 0
      else false end),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index diseases_public_name_idx on public.diseases (display_name_vi, id) where is_published;

create table public.ai_models (
  id uuid primary key default gen_random_uuid(),
  model_name text not null,
  version text not null,
  task_type text not null check (task_type in ('classification','detection')),
  metrics jsonb not null default '{}' check (jsonb_typeof(metrics) = 'object'),
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique (model_name, version)
);
create unique index ai_models_one_active_idx on public.ai_models (is_active) where is_active;

create table public.predictions (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete restrict,
  disease_id uuid references public.diseases(id) on delete set null,
  model_id uuid not null references public.ai_models(id) on delete restrict,
  image_path text not null unique,
  predicted_class text,
  confidence numeric check (confidence between 0 and 1),
  top_predictions jsonb not null default '[]' check (
    case when jsonb_typeof(top_predictions) = 'array' then jsonb_array_length(top_predictions) <= 3 else false end),
  detections jsonb not null default '[]' check (jsonb_typeof(detections) = 'array'),
  inference_time_ms integer not null check (inference_time_ms >= 0),
  mode text not null check (mode in ('mock','model')),
  is_low_confidence boolean not null default false,
  status text not null default 'pending' check (status in ('pending','completed','deleting')),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  check ((predicted_class is null) = (confidence is null)),
  check (not is_low_confidence or confidence is not null),
  check (image_path in (
    user_id::text || '/' || id::text || '/original.jpg',
    user_id::text || '/' || id::text || '/original.png',
    user_id::text || '/' || id::text || '/original.webp'))
);
create index predictions_user_history_idx on public.predictions (user_id, created_at desc, id);
create index predictions_disease_idx on public.predictions (disease_id, created_at);
create index predictions_model_idx on public.predictions (model_id);
create index predictions_dashboard_idx on public.predictions (created_at, mode) where status = 'completed';

create table public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  prediction_id uuid not null unique,
  user_id uuid not null references public.profiles(id) on delete restrict,
  is_correct boolean not null,
  suggested_class text check (suggested_class ~ '^[a-zA-Z0-9_-]{1,100}$'),
  comment text check (length(comment) <= 1000),
  created_at timestamptz not null default now(),
  foreign key (prediction_id, user_id) references public.predictions(id, user_id) on delete cascade
);
create index feedbacks_user_idx on public.feedbacks (user_id, created_at);
create index feedbacks_created_idx on public.feedbacks (created_at desc, id);

create table tomatocare_private.prediction_receipts (
  id uuid primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  expires_at timestamptz not null
);
create index prediction_receipts_expiry_idx on tomatocare_private.prediction_receipts (expires_at);
create index prediction_receipts_user_idx on tomatocare_private.prediction_receipts (user_id);

create function tomatocare_private.sync_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, created_at)
  values (new.id, nullif(left(btrim(new.raw_user_meta_data->>'full_name'), 150), ''), coalesce(new.created_at, now()))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function tomatocare_private.sync_profile() from public, anon, authenticated, service_role;
create trigger tomatocare_create_profile after insert on auth.users
for each row execute function tomatocare_private.sync_profile();
insert into public.profiles (id, full_name, created_at)
select id, nullif(left(btrim(raw_user_meta_data->>'full_name'), 150), ''), coalesce(created_at, now())
from auth.users on conflict (id) do nothing;

create function tomatocare_private.subject() returns uuid
language sql stable set search_path = '' as $$
  select nullif(current_setting('tomatocare.subject', true), '')::uuid
$$;

create function tomatocare_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = tomatocare_private.subject() and p.role = 'admin')
$$;

revoke all on function tomatocare_private.subject(), tomatocare_private.is_admin()
from public, anon, authenticated, service_role;
grant execute on function tomatocare_private.subject(), tomatocare_private.is_admin() to tomatocare_runtime;

revoke all on public.profiles, public.diseases, public.ai_models, public.predictions, public.feedbacks
  from public, anon, authenticated, service_role;
revoke all on tomatocare_private.prediction_receipts from public, anon, authenticated, service_role;
grant select on public.profiles, public.diseases, public.ai_models, public.predictions, public.feedbacks,
  tomatocare_private.prediction_receipts to tomatocare_runtime;
grant update (full_name, avatar_url, updated_at) on public.profiles to tomatocare_runtime;
grant insert, update on public.diseases to tomatocare_runtime;
grant insert, delete on public.predictions, public.feedbacks to tomatocare_runtime;
grant update (status) on public.predictions to tomatocare_runtime;
grant update (is_correct, suggested_class, comment) on public.feedbacks to tomatocare_runtime;
grant insert on tomatocare_private.prediction_receipts to tomatocare_runtime;

alter table public.profiles enable row level security;
alter table public.diseases enable row level security;
alter table public.ai_models enable row level security;
alter table public.predictions enable row level security;
alter table public.feedbacks enable row level security;
alter table tomatocare_private.prediction_receipts enable row level security;

create policy profiles_read on public.profiles for select to tomatocare_runtime
  using (id = (select tomatocare_private.subject()) or (select tomatocare_private.is_admin()));
create policy profiles_update on public.profiles for update to tomatocare_runtime
  using (id = (select tomatocare_private.subject())) with check (id = (select tomatocare_private.subject()));
create policy diseases_read on public.diseases for select to tomatocare_runtime
  using (is_published or (select tomatocare_private.is_admin()));
create policy diseases_create on public.diseases for insert to tomatocare_runtime
  with check ((select tomatocare_private.is_admin()));
create policy diseases_update on public.diseases for update to tomatocare_runtime
  using ((select tomatocare_private.is_admin())) with check ((select tomatocare_private.is_admin()));
create policy models_read on public.ai_models for select to tomatocare_runtime
  using (is_active or (select tomatocare_private.subject()) is not null);
create policy predictions_read on public.predictions for select to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()) or (select tomatocare_private.is_admin()));
create policy predictions_create on public.predictions for insert to tomatocare_runtime
  with check (user_id = (select tomatocare_private.subject()) and status = 'pending');
create policy predictions_update on public.predictions for update to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()))
  with check (user_id = (select tomatocare_private.subject()));
create policy predictions_delete on public.predictions for delete to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()) and status = 'deleting');
create policy feedbacks_read on public.feedbacks for select to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()) or (select tomatocare_private.is_admin()));
create policy feedbacks_create on public.feedbacks for insert to tomatocare_runtime
  with check (
    user_id = (select tomatocare_private.subject()) and exists (
      select 1 from public.predictions p where p.id = prediction_id and p.user_id = feedbacks.user_id and p.status = 'completed'));
create policy feedbacks_delete on public.feedbacks for delete to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()));
create policy feedbacks_update on public.feedbacks for update to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()))
  with check (
    user_id = (select tomatocare_private.subject()) and exists (
      select 1 from public.predictions p where p.id = prediction_id and p.user_id = feedbacks.user_id and p.status = 'completed'));
create policy receipts_read on tomatocare_private.prediction_receipts for select to tomatocare_runtime
  using (user_id = (select tomatocare_private.subject()));
create policy receipts_create on tomatocare_private.prediction_receipts for insert to tomatocare_runtime
  with check (user_id = (select tomatocare_private.subject()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prediction-images', 'prediction-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create policy prediction_images_api_only on storage.objects as restrictive for all to anon, authenticated
  using (bucket_id <> 'prediction-images') with check (bucket_id <> 'prediction-images');
