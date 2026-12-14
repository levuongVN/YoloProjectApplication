alter table public.profiles
  add column lifecycle_state text not null default 'active'
    check (lifecycle_state in ('active', 'deletion_requested', 'deleting')),
  add column lifecycle_changed_at timestamptz,
  add constraint profiles_lifecycle_timestamp_check
    check (lifecycle_state = 'active' or lifecycle_changed_at is not null);

-- Internal lookup. Neither the application role nor browser roles can supply another user's ID.
create function tomatocare_private.has_active_account_session(actor uuid, session_key uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    join auth.users u on u.id = p.id
    join auth.sessions s on s.user_id = p.id and s.id = session_key
    where p.id = actor and p.lifecycle_state = 'active' and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= statement_timestamp())
      and (s.not_after is null or s.not_after > statement_timestamp())
  )
$$;

create function tomatocare_private.account_session_is_active(session_key uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select tomatocare_private.has_active_account_session(tomatocare_private.subject(), session_key)
$$;

create function tomatocare_private.avatar_session_is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select tomatocare_private.has_active_account_session(auth.uid(),
    case when auth.jwt()->>'session_id' ~ '^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}$'
      then (auth.jwt()->>'session_id')::uuid end)
$$;

create function tomatocare_private.runtime_account_is_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = tomatocare_private.subject() and p.lifecycle_state = 'active'
  )
$$;

revoke all on function tomatocare_private.has_active_account_session(uuid, uuid),
  tomatocare_private.account_session_is_active(uuid), tomatocare_private.avatar_session_is_active(),
  tomatocare_private.runtime_account_is_active() from public, anon, authenticated, service_role, tomatocare_runtime;
grant execute on function tomatocare_private.account_session_is_active(uuid),
  tomatocare_private.runtime_account_is_active() to tomatocare_runtime;
grant execute on function tomatocare_private.avatar_session_is_active() to authenticated;

create or replace function tomatocare_private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p
    where p.id = tomatocare_private.subject() and p.role = 'admin' and p.lifecycle_state = 'active')
$$;

create policy profiles_require_active_account on public.profiles
  as restrictive for all to tomatocare_runtime
  using ((select tomatocare_private.runtime_account_is_active()))
  with check ((select tomatocare_private.runtime_account_is_active()));
create policy predictions_require_active_account on public.predictions
  as restrictive for all to tomatocare_runtime
  using ((select tomatocare_private.runtime_account_is_active()))
  with check ((select tomatocare_private.runtime_account_is_active()));
create policy feedbacks_require_active_account on public.feedbacks
  as restrictive for all to tomatocare_runtime
  using ((select tomatocare_private.runtime_account_is_active()))
  with check ((select tomatocare_private.runtime_account_is_active()));
create policy receipts_require_active_account on tomatocare_private.prediction_receipts
  as restrictive for all to tomatocare_runtime
  using ((select tomatocare_private.runtime_account_is_active()))
  with check ((select tomatocare_private.runtime_account_is_active()));

create policy profile_avatars_require_active_session on storage.objects
  as restrictive for all to authenticated
  using (bucket_id <> 'profile-avatars' or (select tomatocare_private.avatar_session_is_active()))
  with check (bucket_id <> 'profile-avatars' or (select tomatocare_private.avatar_session_is_active()));
