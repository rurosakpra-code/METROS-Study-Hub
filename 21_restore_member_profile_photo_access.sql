drop policy if exists "Users read own profile photos" on storage.objects;
create policy "Users read own profile photos" on storage.objects for select to authenticated
using (
  bucket_id='profile-photos'
  and (
    public.is_current_user_admin()
    or public.current_profile_role() in ('member','admin')
  )
);
