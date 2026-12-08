create or replace function public.admin_set_member_leaderboard_opt_in(
  p_user_id uuid,
  p_enabled boolean
)
returns boolean
language plpgsql
security definer
set search_path=public
as $$
begin
  if not public.is_current_user_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_user_id is null or p_enabled is null then
    raise exception 'A member id and leaderboard setting are required';
  end if;
  if exists(select 1 from public.admin_users where user_id=p_user_id)
     or exists(select 1 from public.profiles where id=p_user_id and role='admin') then
    raise exception 'Administrator accounts are protected';
  end if;

  update public.profiles
  set leaderboard_opt_in=p_enabled
  where id=p_user_id and role='member';
  if not found then
    if exists(select 1 from public.profiles where id=p_user_id) then
      raise exception 'Leaderboard participation can only be set for member accounts';
    end if;
    raise exception 'User profile not found';
  end if;
  return p_enabled;
end;
$$;

revoke all on function public.admin_set_member_leaderboard_opt_in(uuid,boolean) from public, anon;
grant execute on function public.admin_set_member_leaderboard_opt_in(uuid,boolean) to authenticated;
