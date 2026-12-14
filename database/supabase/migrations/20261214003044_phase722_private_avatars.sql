-- One private object per account. No profile pointer, cross-service write, or stale previous key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-avatars', 'profile-avatars', false, 524288, array['image/jpeg']);

create policy profile_avatars_owner_only on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'profile-avatars' or name = ((select auth.uid())::text || '/avatar.jpg'))
  with check (bucket_id <> 'profile-avatars' or name = ((select auth.uid())::text || '/avatar.jpg'));

create policy profile_avatars_owner_access on storage.objects
  for all to authenticated
  using (bucket_id = 'profile-avatars' and name = ((select auth.uid())::text || '/avatar.jpg'))
  with check (bucket_id = 'profile-avatars' and name = ((select auth.uid())::text || '/avatar.jpg'));
