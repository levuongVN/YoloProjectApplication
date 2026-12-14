-- A single statement keeps the guard and cleanup atomic even for per-statement migration runners.
do $cleanup$
begin
  lock table public.profiles in access exclusive mode;
  if exists (select 1 from public.profiles
    where lifecycle_state <> 'active' or lifecycle_changed_at is not null) then
    raise exception 'MVP cleanup requires review of legacy account lifecycle data before proceeding';
  end if;

  create or replace function tomatocare_private.has_active_account_session(actor uuid, session_key uuid) returns boolean
  language sql stable security definer set search_path = '' as $session$
    select exists (
      select 1 from public.profiles p
      join auth.users u on u.id = p.id
      join auth.sessions s on s.user_id = p.id and s.id = session_key
      where p.id = actor and u.deleted_at is null
        and (u.banned_until is null or u.banned_until <= statement_timestamp())
        and (s.not_after is null or s.not_after > statement_timestamp())
    )
  $session$;

  create or replace function tomatocare_private.is_admin() returns boolean
  language sql stable security definer set search_path = '' as $admin$
    select exists (select 1 from public.profiles p
      where p.id = tomatocare_private.subject() and p.role = 'admin')
  $admin$;

  drop policy profiles_require_active_account on public.profiles;
  drop policy predictions_require_active_account on public.predictions;
  drop policy feedbacks_require_active_account on public.feedbacks;
  drop policy receipts_require_active_account on tomatocare_private.prediction_receipts;
  drop function tomatocare_private.runtime_account_is_active();

  alter table public.profiles drop column lifecycle_state, drop column lifecycle_changed_at;
end $cleanup$;
